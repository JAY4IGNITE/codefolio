import { getDb } from '../../db';
import { records } from '../../db/schema';
import { sql } from 'drizzle-orm';
import { env } from 'cloudflare:workers';
import { providerRegistry } from './platform-providers';

export interface HealthCheckReport {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptimeSeconds: number;
  environment: string;
  checks: {
    database: {
      status: 'connected' | 'error' | 'unbound';
      latencyMs: number;
      message?: string;
    };
    storage: {
      status: 'available' | 'unavailable';
      binding: string;
    };
    platformConnectors: {
      available: string[];
      status: 'operational';
    };
    memory?: {
      heapUsedMb: number;
      rssMb: number;
    };
  };
}

const startTime = Date.now();

export async function runHealthCheck(): Promise<HealthCheckReport> {
  const timestamp = new Date().toISOString();
  const uptimeSeconds = Math.round((Date.now() - startTime) / 1000);

  // 1. Database Check
  let dbStatus: 'connected' | 'error' | 'unbound' = 'connected';
  let dbLatency = 0;
  let dbMessage: string | undefined;

  const dbStart = performance.now();
  try {
    const db = getDb();
    // Simple ping query
    await db.run(sql`SELECT 1`);
    dbLatency = Math.round(performance.now() - dbStart);
  } catch (err: any) {
    dbStatus = 'error';
    dbLatency = Math.round(performance.now() - dbStart);
    dbMessage = err?.message || 'Database query failed';
  }

  // 2. Storage Check
  const storageStatus: 'available' | 'unavailable' = env.BUCKET ? 'available' : 'unavailable';

  // 3. Connectors Check
  const availableConnectors = Object.keys(providerRegistry);

  // 4. Memory stats if available
  let memoryStats;
  if (typeof process !== 'undefined' && typeof process.memoryUsage === 'function') {
    const mem = process.memoryUsage();
    memoryStats = {
      heapUsedMb: Math.round((mem.heapUsed / 1024 / 1024) * 10) / 10,
      rssMb: Math.round((mem.rss / 1024 / 1024) * 10) / 10,
    };
  }

  const overallStatus =
    dbStatus === 'connected' ? (storageStatus === 'available' ? 'healthy' : 'degraded') : 'unhealthy';

  return {
    status: overallStatus,
    timestamp,
    uptimeSeconds,
    environment: process.env.NODE_ENV || 'development',
    checks: {
      database: {
        status: dbStatus,
        latencyMs: dbLatency,
        ...(dbMessage ? { message: dbMessage } : {}),
      },
      storage: {
        status: storageStatus,
        binding: 'env.BUCKET',
      },
      platformConnectors: {
        available: availableConnectors,
        status: 'operational',
      },
      ...(memoryStats ? { memory: memoryStats } : {}),
    },
  };
}
