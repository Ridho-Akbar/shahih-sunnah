import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool, type PoolConfig } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

function buildPoolConfig(): PoolConfig {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error(
      'Missing DATABASE_URL environment variable. Please set it in .env.local or .env'
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    throw new Error('Invalid DATABASE_URL format. Expected a valid PostgreSQL connection URI.');
  }

  if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') {
    throw new Error(
      `Unsupported DATABASE_URL protocol "${parsed.protocol}". Expected "postgres:" or "postgresql:".`
    );
  }

  const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';

  return {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 5432,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.replace(/^\//, '') || 'postgres',
    ...(isLocal ? {} : { ssl: { rejectUnauthorized: false } }),
    // Pool size: keep low to avoid overwhelming hosted DB (Neon/Supabase free tier)
    max: 5,
    min: 1,
    // How long an idle client can sit before being closed (10s for hosted DBs that auto-pause)
    idleTimeoutMillis: 10000,
    // How long to wait for a connection before erroring
    connectionTimeoutMillis: 10000,
    // TCP keepalive to prevent idle connections from being dropped by network
    keepAlive: true,
    keepAliveInitialDelayMillis: 5000,
  };
}

function createNewPool(): Pool {
  const pool = new Pool(buildPoolConfig());

  pool.on('error', (err) => {
    // Log but don't crash — pool will re-connect on next acquire
    console.error('[DB] Idle client error (will reconnect):', err.message);
    // Reset the global pool so the next request gets a fresh one
    global._postgresPool = undefined;
  });

  pool.on('connect', () => {
    // Silence; uncomment for debugging: console.log('[DB] New client connected');
  });

  return pool;
}

export const createPool = (): Pool => {
  if (!global._postgresPool) {
    global._postgresPool = createNewPool();
  }
  return global._postgresPool;
};

/** Returns the active pool, creating a new one if the previous one errored out. */
export function getPool(): Pool {
  if (!global._postgresPool) {
    global._postgresPool = createNewPool();
  }
  return global._postgresPool;
}

/**
 * Retry helper: runs `fn` up to `maxAttempts` times.
 * On "Connection terminated" errors it destroys the stale pool so a fresh
 * one is created on the next attempt.
 */
export async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('Connection terminated') ||
        msg.includes('connection timeout') ||
        msg.includes('ECONNRESET') ||
        msg.includes('ECONNREFUSED') ||
        msg.includes('ETIMEDOUT') ||
        msg.includes('endpoint is disabled') || // Neon auto-pause
        msg.includes('Control plane request failed');

      if (!isTransient || attempt === maxAttempts) break;

      console.warn(`[DB] Transient error on attempt ${attempt}/${maxAttempts}: ${msg} — retrying…`);
      // Destroy stale pool so the next attempt gets fresh connections
      if (global._postgresPool) {
        try {
          await global._postgresPool.end();
        } catch {
          // ignore
        }
        global._postgresPool = undefined;
      }
      // Exponential back-off: 300ms, 600ms
      await new Promise((r) => setTimeout(r, 300 * attempt));
    }
  }
  throw lastError;
}

const pool = createPool();
export const db = drizzle(pool, { schema });
