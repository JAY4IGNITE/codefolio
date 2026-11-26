import { env } from 'cloudflare:workers';
import { getDb } from '../../../db';
import { records } from '../../../db/schema';
import { authorize, failure, json, HttpError, findRecord, owned, readJson, boundedBody } from '../../../lib/server';
const MAX = 10 * 1024 * 1024;
export async function POST(request: Request) {
  try {
    const owner = await authorize(request);
    if(Number(request.headers.get('content-length')) > MAX + 16384) throw new HttpError(413,'Choose a file smaller than 10 MB.');
    const bytes=await boundedBody(request,MAX+16384);
    const form = await new Response(bytes, {headers:{'Content-Type':request.headers.get('content-type')||''}}).formData(), file = form.get('file');
    if (!(file instanceof File) || file.size === 0 || file.size > MAX) throw new HttpError(400,'Choose a non-empty file up to 10 MB.');
    if(!env.BUCKET) throw new HttpError(503,'Document storage is unavailable.');
    const id = crypto.randomUUID(), key = `${owner}/${id}`;
    const data = {key,name:file.name.slice(0,200),size:file.size,type:file.type || 'application/octet-stream'};
    await env.BUCKET.put(key, file.stream(), {httpMetadata:{contentType:'application/octet-stream'}});
    const row = {id,owner,kind:'document',data:JSON.stringify(data),updatedAt:new Date().toISOString()};
    try { await getDb().insert(records).values(row); } catch(e) { await env.BUCKET.delete(key); throw e; }
    return json({...row,owner:undefined,data});
  } catch(e) { return failure(e); }
}
export async function GET(request: Request) {
  try {
    const owner = await authorize(request), id = new URL(request.url).searchParams.get('id') || '';
    const row = await findRecord(owner,id); if(row.kind !== 'document') throw new HttpError(404,'Document not found.');
    const data = JSON.parse(row.data), file = await env.BUCKET?.get(data.key);
    if(!file) throw new HttpError(404,'Document not found.');
    return new Response(file.body, {headers:{'Content-Type':'application/octet-stream','Content-Disposition':`attachment; filename*=UTF-8''${encodeURIComponent(data.name).replace(/'/g,'%27')}`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
  } catch(e) { return failure(e); }
}
export async function DELETE(request: Request) {
  try {
    const owner = await authorize(request), {id} = await readJson(request), row = await findRecord(owner,id);
    if(row.kind !== 'document') throw new HttpError(404,'Document not found.');
    if(!env.BUCKET) throw new HttpError(503,'Document storage is unavailable.');
    await env.BUCKET.delete(JSON.parse(row.data).key); await getDb().delete(records).where(owned(owner,id)); return json({ok:true});
  } catch(e) { return failure(e); }
}
