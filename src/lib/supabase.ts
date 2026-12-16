// =============================================================================
// Peer Study — Supabase Client Configuration & Secure Session Options
// =============================================================================
// Security Note:
// - Reads ONLY `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the public
//   anonymous key designed for browser clients).
// - NEVER put a `service_role` key or database password in frontend code.
// - Configures PKCE auth flow (`flowType: 'pkce'`), automatic token refresh,
//   and URL session detection for email verification & password recovery links.
// =============================================================================

import { createClient, SupabaseClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/**
 * Validates that the Supabase URL uses HTTPS (or localhost for local Supabase CLI)
 * and that the anon key is a non-placeholder string.
 */
export const isSupabaseConfigured = Boolean(
  rawUrl &&
    rawAnonKey &&
    (rawUrl.startsWith('https://') || rawUrl.startsWith('http://localhost')) &&
    !rawUrl.includes('your-project-id') &&
    rawAnonKey !== 'your-public-anon-key-here'
);

/**
 * Singleton Supabase client configured with secure PKCE session handling.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl!, rawAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
  : null;
