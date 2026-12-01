import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema.ts';

declare global {
  var _postgresClient: ReturnType<typeof postgres> | undefined;
}

function buildClientConfig() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error('Missing DATABASE_URL environment variable.');
  }

  let parsed: URL;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    throw new Error('Invalid DATABASE_URL format.');
  }

  if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') {
    throw new Error(`Unsupported DATABASE_URL protocol "${parsed.protocol}".`);
  }

  const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';

  return {
    prepare: false,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: process.env.VERCEL ? 1 : 5,
    idle_timeout: 10,
    connect_timeout: 15,
    keep_alive: true,
  } as const;
}

function createNewClient() {
  const client = postgres(process.env.DATABASE_URL!, buildClientConfig());

  client.on('error', (err) => {
    console.error('[DB] Client error:', err.message);
    global._postgresClient = undefined;
  });

  return client;
}

export function getClient() {
  if (!global._postgresClient) {
    global._postgresClient = createNewClient();
  }
  return global._postgresClient;
}

function makeLiveDb() {
  return new Proxy({} as PostgresJsDatabase<typeof schema>, {
    get(_target, prop) {
      const freshDb = drizzle(getClient(), { schema });
      return (freshDb as unknown as Record<string | symbol, unknown>)[prop];
    },
  });
}

export const db: PostgresJsDatabase<typeof schema> = makeLiveDb();

const TRANSIENT_PATTERNS = [
  'Connection terminated',
  'connection timeout',
  'ECONNRESET',
  'ECONNREFUSED',
  'ETIMEDOUT',
  'endpoint is disabled',
  'Control plane request failed',
  'SSL connection has been closed unexpectedly',
  'read ECONNRESET',
];

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return TRANSIENT_PATTERNS.some((p) => msg.includes(p));
}

async function destroyClient(): Promise<void> {
  const client = global._postgresClient;
  global._postgresClient = undefined;
  if (client) {
    try {
      await client.end();
    } catch {
      // ignore
    }
  }
}

export async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (!isTransientError(err) || attempt === maxAttempts) break;

      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[DB] Transient error on attempt ${attempt}/${maxAttempts}: ${msg} – retrying…`);

      await destroyClient();
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
  throw lastError;
}