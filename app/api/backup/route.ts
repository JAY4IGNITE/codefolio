import { authorize, failure, json, readJson } from '../../../lib/server';
import { exportWorkspaceDossier, importWorkspaceDossier } from '../../../lib/services/backup';

export async function GET(request: Request) {
  try {
    const owner = await authorize(request);
    const dossier = await exportWorkspaceDossier(owner);
    const dateStr = new Date().toISOString().slice(0, 10);
    return new Response(JSON.stringify(dossier, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="codefolio-dossier-${dateStr}.json"`,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err: any) {
    return failure(err);
  }
}

export async function POST(request: Request) {
  try {
    const owner = await authorize(request);
    const body = await readJson(request);
    const outcome = await importWorkspaceDossier(owner, body);
    return json({
      ok: true,
      message: `Restored ${outcome.restoredCount} records successfully.`,
      ...outcome,
    });
  } catch (err: any) {
    return failure(err);
  }
}
