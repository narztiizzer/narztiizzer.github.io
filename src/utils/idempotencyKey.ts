import { v4 as uuidv4 } from 'uuid';

interface StoredKey {
  key: string;
  ts: number;
}

/**
 * Returns an idempotency key for a single create action, shared via
 * localStorage so it also dedupes across tabs of the same origin.
 *
 * - If a key was stored within `ttlMs` ago, it is reused (this is a retry of
 *   the SAME action — e.g. a fast double-submit that slipped past the
 *   in-page ref guard, or two tabs firing at once). The database's UNIQUE
 *   constraint on the key then rejects the second insert.
 * - Otherwise a fresh key is generated and stored with the current timestamp.
 *
 * The short TTL (1s) is deliberate: it only collapses submissions that are
 * clearly the same intent. A deliberate repeat typed later (>1s) gets a new
 * key and inserts a new row, which is the correct behaviour.
 */
export function getOrCreateIdempotencyKey(storageKey: string, ttlMs = 1000): string {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (
        typeof parsed === 'object' &&
        parsed !== null &&
        typeof (parsed as StoredKey).key === 'string' &&
        typeof (parsed as StoredKey).ts === 'number' &&
        Date.now() - (parsed as StoredKey).ts < ttlMs
      ) {
        return (parsed as StoredKey).key;
      }
    }
  } catch {
    // corrupt/unavailable storage — fall through to a fresh key
  }

  const key = uuidv4();
  try {
    localStorage.setItem(storageKey, JSON.stringify({ key, ts: Date.now() }));
  } catch {
    // storage blocked — the key still works for this one request
  }
  return key;
}

/** True when a Supabase error is a unique-constraint violation (23505). */
export function isUniqueViolation(error: { code?: string } | null | undefined): boolean {
  return error?.code === '23505';
}
