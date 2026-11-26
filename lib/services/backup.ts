import { z } from 'zod';
import { problemSchema, noteSchema, profileSchema } from '../models.ts';

export interface WorkspaceDossier {
  version: '1.1.0';
  exportedAt: string;
  checksum: string;
  counts: {
    profiles: number;
    problems: number;
    notes: number;
    settings: number;
    total: number;
  };
  records: Array<{
    id: string;
    kind: 'profile' | 'problem' | 'note' | 'settings';
    data: any;
    updatedAt: string;
  }>;
}

const dossierRecordSchema = z.object({
  id: z.string().uuid(),
  kind: z.enum(['profile', 'problem', 'note', 'settings']),
  data: z.any(),
  updatedAt: z.string(),
});

export const workspaceDossierSchema = z.object({
  version: z.literal('1.1.0'),
  exportedAt: z.string(),
  checksum: z.string().min(16),
  counts: z.object({
    profiles: z.number().int().min(0),
    problems: z.number().int().min(0),
    notes: z.number().int().min(0),
    settings: z.number().int().min(0),
    total: z.number().int().min(0),
  }),
  records: z.array(dossierRecordSchema),
});

/**
 * Computes a deterministic SHA-256 checksum for the records payload
 */
export async function computeChecksum(dataString: string): Promise<string> {
  const enc = new TextEncoder();
  const hashBuffer = await crypto.subtle.digest('SHA-256', enc.encode(dataString));
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Exports the entire owner workspace into a versioned, verified JSON dossier.
 */
export async function exportWorkspaceDossier(owner: string, dbInstance?: any): Promise<WorkspaceDossier> {
  const { getDb } = await import('../../db/index.ts');
  const { records } = await import('../../db/schema.ts');
  const { eq } = await import('drizzle-orm');

  const db = dbInstance || getDb();
  const rows = await db.select().from(records).where(eq(records.owner, owner));

  // Filter out raw document binary metadata from portable backup
  const exportable = rows
    .filter((r: any) => ['profile', 'problem', 'note', 'settings'].includes(r.kind))
    .map((r: any) => ({
      id: r.id,
      kind: r.kind as 'profile' | 'problem' | 'note' | 'settings',
      data: JSON.parse(r.data),
      updatedAt: r.updatedAt,
    }));

  const counts = {
    profiles: exportable.filter((r: any) => r.kind === 'profile').length,
    problems: exportable.filter((r: any) => r.kind === 'problem').length,
    notes: exportable.filter((r: any) => r.kind === 'note').length,
    settings: exportable.filter((r: any) => r.kind === 'settings').length,
    total: exportable.length,
  };

  const payloadString = JSON.stringify(exportable);
  const checksum = await computeChecksum(payloadString);

  return {
    version: '1.1.0',
    exportedAt: new Date().toISOString(),
    checksum,
    counts,
    records: exportable,
  };
}

export interface RestoreOutcome {
  restoredCount: number;
  skippedCount: number;
  errors: string[];
}

/**
 * Validates and restores an uploaded workspace dossier.
 */
export async function importWorkspaceDossier(
  owner: string,
  rawDossier: unknown,
  dbInstance?: any
): Promise<RestoreOutcome> {
  const dossier = workspaceDossierSchema.parse(rawDossier);

  // Verify Checksum Integrity
  const payloadString = JSON.stringify(dossier.records);
  const expectedChecksum = await computeChecksum(payloadString);

  if (dossier.checksum !== expectedChecksum) {
    throw new Error('Backup dossier checksum mismatch. File may be corrupted or modified.');
  }

  const { getDb } = await import('../../db/index.ts');
  const { records } = await import('../../db/schema.ts');
  const { eq } = await import('drizzle-orm');

  const db = dbInstance || getDb();
  let restoredCount = 0;
  let skippedCount = 0;
  const errors: string[] = [];

  for (const item of dossier.records) {
    try {
      // Validate item data against domain models
      if (item.kind === 'problem') problemSchema.parse(item.data);
      else if (item.kind === 'note') noteSchema.parse(item.data);
      else if (item.kind === 'profile') profileSchema.parse(item.data);

      const row = {
        id: item.id,
        owner,
        kind: item.kind,
        data: JSON.stringify(item.data),
        updatedAt: item.updatedAt || new Date().toISOString(),
      };

      // Upsert: Try insert, fallback to update
      try {
        await db.insert(records).values(row);
        restoredCount++;
      } catch {
        await db.update(records).set({ data: row.data, updatedAt: row.updatedAt }).where(eq(records.id, row.id));
        restoredCount++;
      }
    } catch (err: any) {
      skippedCount++;
      errors.push(`Record ${item.id} (${item.kind}): ${err.message}`);
    }
  }

  return { restoredCount, skippedCount, errors };
}
