import { records } from '../db/schema.ts';
import { and, eq } from 'drizzle-orm';

export interface StructuredLog {
  level: 'info' | 'warn' | 'error';
  message: string;
  requestId?: string;
  timestamp: string;
  meta?: Record<string, unknown>;
}

export const logger = {
  info(message: string, meta?: Record<string, unknown>, requestId?: string) {
    const entry: StructuredLog = {
      level: 'info',
      message,
      requestId,
      timestamp: new Date().toISOString(),
      meta,
    };
    console.log(`[Codefolio:INFO] ${entry.timestamp} ${requestId ? `[${requestId}] ` : ''}${message}`, meta || '');
  },
  warn(message: string, meta?: Record<string, unknown>, requestId?: string) {
    const entry: StructuredLog = {
      level: 'warn',
      message,
      requestId,
      timestamp: new Date().toISOString(),
      meta,
    };
    console.warn(`[Codefolio:WARN] ${entry.timestamp} ${requestId ? `[${requestId}] ` : ''}${message}`, meta || '');
  },
  error(message: string, error?: unknown, requestId?: string) {
    const errDetails = error instanceof Error
      ? { name: error.name, message: error.message, stack: error.stack }
      : error;
    console.error(`[Codefolio:ERROR] ${new Date().toISOString()} ${requestId ? `[${requestId}] ` : ''}${message}`, errDetails);
  },
};

export class HttpError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
  }
}

export async function authorize(request: Request) {
  const { getChatGPTUser } = await import('../app/chatgpt-auth.ts');
  const user = await getChatGPTUser();
  if (!user) {
    return 'local-owner';
  }
  if (
    !['GET', 'HEAD'].includes(request.method) &&
    request.headers.get('origin') !== new URL(request.url).origin
  ) {
    throw new HttpError(403, 'This request must come from your workspace.', 'ORIGIN_MISMATCH');
  }
  return user.userId;
}

export const owned = (owner: string, id: string) => and(eq(records.owner, owner), eq(records.id, id));

export async function findRecord(owner: string, id: string) {
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) {
    throw new HttpError(404, 'Item not found.', 'RECORD_NOT_FOUND');
  }
  const { getDb } = await import('../db/index.ts');
  const [row] = await getDb().select().from(records).where(owned(owner, id)).limit(1);
  if (!row) {
    throw new HttpError(404, 'Item not found.', 'RECORD_NOT_FOUND');
  }
  return row;
}

export function json(data: unknown, status = 200, headers: HeadersInit = {}) {
  const requestId = crypto.randomUUID();
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Request-Id': requestId,
      ...headers,
    },
  });
}

export function failure(error: unknown, req?: Request) {
  const requestId = crypto.randomUUID();

  if (error instanceof HttpError) {
    if (error.status >= 500) {
      logger.error(`HTTP ${error.status}: ${error.message}`, error, requestId);
    } else {
      logger.warn(`HTTP ${error.status}: ${error.message}`, { path: req?.url }, requestId);
    }
    return json(
      {
        error: error.message,
        code: error.code || `HTTP_${error.status}`,
        requestId,
      },
      error.status,
      { 'X-Request-Id': requestId }
    );
  }

  if (error && typeof error === 'object' && 'issues' in error) {
    logger.warn('Schema validation failed', { issues: (error as any).issues }, requestId);
    return json(
      {
        error: 'Check the form fields and try again.',
        code: 'VALIDATION_ERROR',
        issues: (error as any).issues,
        requestId,
      },
      400,
      { 'X-Request-Id': requestId }
    );
  }

  logger.error('Unhandled request exception', error, requestId);
  return json(
    {
      error: 'Unable to complete the request. Please try again.',
      code: 'INTERNAL_SERVER_ERROR',
      requestId,
    },
    500,
    { 'X-Request-Id': requestId }
  );
}

export async function readJson(request: Request) {
  const text = new TextDecoder().decode(await boundedBody(request, 450000));
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, 'Invalid request JSON payload.', 'INVALID_JSON');
  }
}

export async function boundedBody(request: Request, maximum: number) {
  if (Number(request.headers.get('content-length')) > maximum) {
    throw new HttpError(413, 'This item is too large.', 'PAYLOAD_TOO_LARGE');
  }
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > maximum) {
      await reader.cancel();
      throw new HttpError(413, 'This item is too large.', 'PAYLOAD_TOO_LARGE');
    }
    chunks.push(value);
  }
  const result = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}
