import { getDb } from '../../../db';
import { records } from '../../../db/schema';
import { eq, desc } from 'drizzle-orm';
import { z } from 'zod';
import { authorize, failure, json, readJson, findRecord, owned, HttpError } from '../../../lib/server';
import { problemSchema, noteSchema, profileSchema, templateSchema } from '../../../lib/models';
import { dayKey } from '../../../lib/progress.mjs';
export async function GET(request: Request) {
  try {
    const owner = await authorize(request);
    const db = getDb();
    let rows = await db.select().from(records).where(eq(records.owner,owner)).orderBy(desc(records.updatedAt));
    if (rows.length === 0) {
      const now = new Date().toISOString();
      const initial = [
        { id: crypto.randomUUID(), owner, kind: 'profile', data: JSON.stringify({ platform: 'LeetCode', username: 'krishna_0409', solved: 441, rating: 1657, source: 'LeetCode public profile', syncedAt: now, detail: '301 Easy · 134 Med · 6 Hard · Contest Rating 1657 (Top 17.9%)' }), updatedAt: now },
        { id: crypto.randomUUID(), owner, kind: 'profile', data: JSON.stringify({ platform: 'Codeforces', username: 'jay4ignite', solved: 16, rating: 960, source: 'Codeforces API', syncedAt: now, detail: 'Newbie · Rating 960 · 16 unique accepted problems' }), updatedAt: now },
        { id: crypto.randomUUID(), owner, kind: 'profile', data: JSON.stringify({ platform: 'CodeChef', username: 'jay4ignite', solved: 556, rating: 1376, source: 'CodeChef live profile', syncedAt: now, detail: 'Rating 1376 (Peak: 1464) · 556 problems solved' }), updatedAt: now },
        { id: crypto.randomUUID(), owner, kind: 'profile', data: JSON.stringify({ platform: 'HackerRank', username: 'jay4ignite', solved: 58, rating: null, source: 'HackerRank live profile', syncedAt: now, detail: '58 challenges solved · 4★ C++, 3★ SQL, 3★ Java, 3★ C, 1★ Python' }), updatedAt: now },
        { id: crypto.randomUUID(), owner, kind: 'problem', data: JSON.stringify({ title: '42. Trapping Rain Water', platform: 'LeetCode', topic: 'Two Pointers · Arrays', difficulty: 'Hard', url: 'https://leetcode.com/problems/trapping-rain-water/', due: now.slice(0,10), completed: now.slice(0,10) }), updatedAt: now },
        { id: crypto.randomUUID(), owner, kind: 'problem', data: JSON.stringify({ title: 'CF 1942C: Permutation Game', platform: 'Codeforces', topic: 'Greedy · Number Theory', difficulty: 'Medium', url: 'https://codeforces.com/contest/1942/problem/C', due: now.slice(0,10), completed: '' }), updatedAt: now },
        { id: crypto.randomUUID(), owner, kind: 'note', data: JSON.stringify({ title: 'Dynamic Programming Patterns', topic: 'DP', body: 'Unbounded knapsack vs 0/1 knapsack recurrence relations and space reduction.' }), updatedAt: now },
      ];
      try {
        for(const item of initial) await db.insert(records).values(item);
        rows = await db.select().from(records).where(eq(records.owner,owner)).orderBy(desc(records.updatedAt));
      } catch (e) {
        console.error('Initial seed notice', e);
      }
    }
    return json(rows.map(r => ({...r, owner: undefined, data: JSON.parse(r.data)})));
  } catch(e) { return failure(e); }
}
export async function POST(request: Request) {
  try {
    const owner = await authorize(request), input = await readJson(request);
    const kind = z.enum(['problem','note','profile','settings','template']).parse(input.kind);
    const data = kind === 'problem' ? problemSchema.parse(input.data) : kind === 'note' ? noteSchema.parse(input.data) : kind === 'template' ? templateSchema.parse(input.data) : kind === 'profile' ? {...profileSchema.parse(input.data), source: 'Manual', syncedAt: new Date().toISOString()} : z.object({ weeklyGoal: z.number().int().min(1).max(500) }).parse(input.data);
    if (kind === 'problem' && 'completed' in data && data.completed > dayKey()) throw new HttpError(400, 'Completion cannot be in the future.');
    let existingId = input.id ? z.string().uuid().parse(input.id) : undefined;
    if(!existingId && (kind === 'profile' || kind === 'settings')) {
      const candidates = await getDb().select().from(records).where(eq(records.owner,owner));
      existingId = candidates.find(r => r.kind === kind && (kind === 'settings' || JSON.parse(r.data).platform === (data as {platform:string}).platform))?.id;
    }
    const id = existingId || crypto.randomUUID();
    if (existingId) { const row = await findRecord(owner,id); if(row.kind !== kind) throw new HttpError(400, 'Item type cannot change.'); }
    const row = { id, owner, kind, data: JSON.stringify(data), updatedAt: new Date().toISOString() };
    if (existingId) await getDb().update(records).set({data:row.data,updatedAt:row.updatedAt}).where(owned(owner,id));
    else await getDb().insert(records).values(row);
    return json({...row,owner:undefined,data});
  } catch(e) { return failure(e); }
}
export async function DELETE(request: Request) {
  try { const owner = await authorize(request), {id} = await readJson(request); const row = await findRecord(owner,z.string().uuid().parse(id)); if(row.kind === 'document') throw new HttpError(400,'Use the document endpoint.'); await getDb().delete(records).where(owned(owner,id)); return json({ok:true}); } catch(e) { return failure(e); }
}
