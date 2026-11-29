/**
 * Database connection pool and Drizzle ORM instance.
 *
 * Key design decisions:
 * - Pool is stored in a global so it survives Next.js hot-module-reload in dev.
 * - `db` is a Proxy that always routes queries through the **current** pool,
 *   so after `withRetry` replaces the pool the next query uses a fresh connection.
 * - `withRetry` detects transient errors, tears down the stale pool and waits
 *   before retrying with exponential back-off.
 */

import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool, type PoolConfig } from 'pg';
import * as schema from './schema.ts';

// ─── Global pool singleton (survives HMR) ────────────────────────────────────

declare global {
  var _postgresPool: Pool | undefined;
}

// ─── Pool config ─────────────────────────────────────────────────────────────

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
    // Conservative pool size for hosted free-tier DBs (Neon / Supabase)
    // In serverless (Vercel), keep max=1 per lambda so we don't exhaust Supabase Pooler (port 6543)
    max: process.env.VERCEL ? 1 : 5,
    min: 0, // allow full drain so idle DB can pause
    // Idle clients closed quickly so DB can auto-pause
    idleTimeoutMillis: 10_000,
    // Give the DB enough time to wake from auto-pause on first connect
    connectionTimeoutMillis: 15_000,
    // TCP keep-alive prevents silent drops on NAT/firewalls
    keepAlive: true,
    keepAliveInitialDelayMillis: 5_000,
  };
}

function createNewPool(): Pool {
  const pool = new Pool(buildPoolConfig());

  pool.on('error', (err) => {
    console.error('[DB] Idle client error (pool will be replaced on next request):', err.message);
    // Poison the global so getPool() rebuilds it on the next request.
    global._postgresPool = undefined;
  });

  return pool;
}

/** Returns the active pool, lazily creating a fresh one when needed. */
export function getPool(): Pool {
  if (!global._postgresPool) {
    global._postgresPool = createNewPool();
  }
  return global._postgresPool;
}

// ─── Live drizzle proxy ───────────────────────────────────────────────────────

/**
 * Instead of caching `drizzle(pool)` once at module load, we create a Proxy
 * that forwards every property access to a freshly created drizzle instance
 * bound to the **current** pool. This means that after `withRetry` replaces
 * the pool, the very next ORM call automatically uses the new pool.
 *
 * The overhead of `drizzle(getPool())` is negligible – it doesn't open any
 * connections; it just wraps the pool.
 */
function makeLiveDb() {
  return new Proxy({} as NodePgDatabase<typeof schema>, {
    get(_target, prop) {
      const freshDb = drizzle(getPool(), { schema });
      return (freshDb as unknown as Record<string | symbol, unknown>)[prop];
    },
  });
}

export const db: NodePgDatabase<typeof schema> = makeLiveDb();

// ─── withRetry ────────────────────────────────────────────────────────────────

const TRANSIENT_PATTERNS = [
  'Connection terminated',
  'connection timeout',
  'ECONNRESET',
  'ECONNREFUSED',
  'ETIMEDOUT',
  'endpoint is disabled', // Neon auto-pause
  'Control plane request failed',
  'SSL connection has been closed unexpectedly',
  'read ECONNRESET',
];

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return TRANSIENT_PATTERNS.some((p) => msg.includes(p));
}

async function destroyPool(): Promise<void> {
  const pool = global._postgresPool;
  global._postgresPool = undefined;
  if (pool) {
    try {
      await pool.end();
    } catch {
      // ignore – pool may already be broken
    }
  }
}

/**
 * Runs `fn` up to `maxAttempts` times.
 * On transient DB errors the stale pool is destroyed so the next attempt
 * gets a fresh pool from `getPool()`.
 */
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

      await destroyPool();
      // Exponential back-off: 500 ms, 1 000 ms, 2 000 ms …
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
  throw lastError;
}
