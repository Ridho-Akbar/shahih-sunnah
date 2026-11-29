/**
 * @deprecated – use `src/db/queries/index.ts` instead.
 *
 * This file is kept as a backward-compatible re-export shim so that existing
 * imports from `'../db/queries.ts'` continue to work without touching every
 * API route and server action.  All logic now lives in `src/db/queries/`.
 */

export * from './queries/index.ts';

// Named types that were previously declared inline in this file:
export type { StoredAdminCredential, StoredUserRecord } from './types.ts';
