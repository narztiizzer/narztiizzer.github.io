// A non-authoritative snapshot of the last known auth state, used to paint
// the correct screen instantly on load without waiting for a network
// round-trip (see initApp/reconcile in App.tsx).
//
// IMPORTANT: it stores NO tokens. The Supabase client keeps its own token
// storage and remains the source of truth for every network request. This
// cache only decides which screen renders first; a background reconcile
// corrects it if the real session differs (logged out, token dead, etc.).

export interface BootCache {
  userId: string;
  nickname: string | null;
}

const STORAGE_KEY = 'bootCache';

export function readBootCache(): BootCache | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      typeof (parsed as BootCache).userId !== 'string' ||
      ((parsed as BootCache).nickname !== null && typeof (parsed as BootCache).nickname !== 'string')
    ) {
      return null; // corrupt or wrong shape — treat as absent
    }
    return parsed as BootCache;
  } catch {
    return null; // parse failure or storage blocked — treat as absent
  }
}

export function writeBootCache(userId: string, nickname: string | null): void {
  try {
    const cache: BootCache = { userId, nickname };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // storage full/blocked — next boot just falls back to the slow path
  }
}

export function clearBootCache(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

// True when the URL carries a shared ?session= link. Used to decide whether
// a cache-less boot is (likely) a guest on a shared link.
export function hasSessionParam(): boolean {
  try {
    return new URLSearchParams(window.location.search).has('session');
  } catch {
    return false;
  }
}
