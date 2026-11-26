import { json, failure } from '../../../lib/server';
import { runHealthCheck } from '../../../lib/services/health';

export async function GET() {
  try {
    const report = await runHealthCheck();
    const status = report.status === 'unhealthy' ? 503 : 200;
    return json(report, status);
  } catch (err: any) {
    return failure(err);
  }
}
