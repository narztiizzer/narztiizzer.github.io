import { createClient } from '@supabase/supabase-js';
import { processLock } from '@supabase/auth-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Use the in-process lock instead of the default navigator.locks (Web Locks
// API) implementation. navigator.locks is shared ACROSS all tabs of the
// origin, so a stale/orphaned lock held by another tab (e.g. a hung tab,
// a preview tab, or a tab killed mid-operation) makes auth calls such as
// getSession() wait for that lock BEFORE any network request is even made —
// the visible symptom is a boot that hangs with no Supabase traffic in the
// Network tab. processLock only serializes calls within THIS page, so a
// stuck tab can no longer wedge a fresh one. Cross-tab token sync is
// handled by the storage-event listener instead, which is all the UI needs.
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    lock: processLock,
  },
});
