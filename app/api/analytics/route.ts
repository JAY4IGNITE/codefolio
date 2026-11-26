import { getDb } from '../../../db';
import { records } from '../../../db/schema';
import { eq } from 'drizzle-orm';
import { authorize, failure, json } from '../../../lib/server';
import { computeAnalytics } from '../../../lib/services/analytics';

export async function GET(request: Request) {
  try {
    const owner = await authorize(request);
    const db = getDb();
    const rows = await db.select().from(records).where(eq(records.owner, owner));
    const summary = computeAnalytics(rows);
    return json(summary);
  } catch (err: any) {
    return failure(err);
  }
}
