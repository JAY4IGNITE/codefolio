import { getDb } from '../../../db';
import { records } from '../../../db/schema';
import { and, eq } from 'drizzle-orm';
import { profileSchema, defaults, type Profile } from '../../../lib/models';
import { authorize, failure, json, readJson, HttpError, owned } from '../../../lib/server';
import {
  getPlatformProvider,
  syncBatchProfiles,
  type PlatformSyncResult,
} from '../../../lib/services/platform-providers';

export async function POST(request: Request) {
  try {
    const owner = await authorize(request);
    const body = await readJson(request);
    const db = getDb();
    const rows = await db
      .select()
      .from(records)
      .where(and(eq(records.owner, owner), eq(records.kind, 'profile')));

    // Check if this is a Batch Sync request
    if (body.batch === true || body.all === true) {
      const existingProfiles: Profile[] = rows.map((r) => JSON.parse(r.data));

      // Build target list from DB rows or defaults if unseeded
      const targetPlatforms = Array.isArray(body.platforms) && body.platforms.length > 0
        ? body.platforms
        : ['LeetCode', 'Codeforces', 'CodeChef', 'HackerRank'];

      const profilesToSync = targetPlatforms.map((plat: any) => {
        const found = existingProfiles.find((p) => p.platform === plat);
        if (found) return { platform: found.platform, username: found.username };
        const def = defaults.find((d) => d.platform === plat);
        return { platform: plat, username: def?.username || 'user' };
      });

      const outcome = await syncBatchProfiles(profilesToSync, existingProfiles);
      const syncedRows = [];
      const now = new Date().toISOString();

      for (const res of outcome.results) {
        const existing = rows.find((r) => JSON.parse(r.data).platform === res.platform);
        const id = existing?.id || crypto.randomUUID();
        const profileData: Profile = {
          platform: res.platform,
          username: res.username,
          solved: res.solved,
          rating: res.rating,
          detail: res.detail,
          source: res.source,
          syncedAt: res.syncedAt,
          lastAttempt: res.lastAttempt,
        };

        const row = { id, kind: 'profile', data: profileData, updatedAt: now };
        if (existing) {
          await db
            .update(records)
            .set({ data: JSON.stringify(profileData), updatedAt: now })
            .where(owned(owner, id));
        } else {
          await db
            .insert(records)
            .values({ id, owner, kind: 'profile', data: JSON.stringify(profileData), updatedAt: now });
        }
        syncedRows.push(row);
      }

      return json({
        batch: true,
        count: syncedRows.length,
        synced: syncedRows,
        errors: outcome.errors,
        durationMs: outcome.durationMs,
      });
    }

    // Single Profile Sync (Maintains 100% backward compatibility)
    const input = profileSchema.pick({ platform: true, username: true }).parse(body);

    const existing = rows.find((r) => JSON.parse(r.data).platform === input.platform);
    const before: Profile | null = existing ? JSON.parse(existing.data) : null;

    if (before?.lastAttempt && Date.now() - Date.parse(before.lastAttempt) < 10000) {
      throw new HttpError(429, 'Please wait 10 seconds before syncing this profile again.');
    }

    const now = new Date().toISOString();
    const id = existing?.id || crypto.randomUUID();
    const attempt = { ...(before || { ...input, solved: null, rating: null }), lastAttempt: now };

    if (existing) {
      await db.update(records).set({ data: JSON.stringify(attempt) }).where(owned(owner, id));
    } else {
      await db.insert(records).values({
        id,
        owner,
        kind: 'profile',
        data: JSON.stringify(attempt),
        updatedAt: now,
      });
    }

    const provider = getPlatformProvider(input.platform);
    const syncResult: PlatformSyncResult = await provider.sync(input.username, before);

    const data: Profile = {
      platform: syncResult.platform,
      username: syncResult.username,
      solved: syncResult.solved,
      rating: syncResult.rating,
      detail: syncResult.detail,
      source: syncResult.source,
      syncedAt: syncResult.syncedAt,
      lastAttempt: syncResult.lastAttempt,
    };

    const row = { id, kind: 'profile', data, updatedAt: now };
    await db
      .update(records)
      .set({ data: JSON.stringify(data), updatedAt: now })
      .where(owned(owner, id));

    return json(row);
  } catch (e: any) {
    return failure(e);
  }
}
