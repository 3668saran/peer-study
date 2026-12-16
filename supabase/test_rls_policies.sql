-- =============================================================================
-- Peer Study — Automated RLS & Schema Verification Script
-- =============================================================================
-- Run this script in the Supabase SQL Editor after executing `supabase/schema.sql`.
-- It verifies that `student_profiles` and `study_requests` exist with all
-- required columns, that `student_profiles` does not expose private emails,
-- and that Row Level Security (RLS) is enabled on every table.
-- =============================================================================

BEGIN;

-- 1. Verify required columns exist on `public.student_profiles`
DO $$
DECLARE
  col TEXT;
BEGIN
  FOREACH col IN ARRAY ARRAY[
    'id',
    'full_name',
    'department',
    'year_of_study',
    'strong_subjects',
    'help_subjects',
    'preferred_study_mode',
    'preferred_language',
    'bio',
    'is_discoverable',
    'created_at',
    'updated_at'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'student_profiles'
        AND column_name = col
    ) THEN
      RAISE EXCEPTION 'SCHEMA CHECK FAILED: Missing column public.student_profiles.%', col;
    END IF;
  END LOOP;
END $$;

-- 2. Verify required columns exist on `public.study_requests`
DO $$
DECLARE
  col TEXT;
BEGIN
  FOREACH col IN ARRAY ARRAY[
    'id',
    'requester_id',
    'recipient_id',
    'subject',
    'proposed_datetime',
    'study_mode',
    'message',
    'status',
    'created_at',
    'updated_at'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'study_requests'
        AND column_name = col
    ) THEN
      RAISE EXCEPTION 'SCHEMA CHECK FAILED: Missing column public.study_requests.%', col;
    END IF;
  END LOOP;
END $$;

-- 3. Verify `public.student_profiles` does NOT expose an `email` column
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'student_profiles'
      AND column_name = 'email'
  ) THEN
    RAISE EXCEPTION 'SECURITY FAILURE: public.student_profiles exposes private email addresses!';
  END IF;
END $$;

-- 4. Verify RLS is enabled on all tables
DO $$
DECLARE
  tbl TEXT;
  rls_enabled BOOLEAN;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'student_profiles',
    'study_requests',
    'private_user_settings',
    'study_sessions',
    'reviews',
    'messages'
  ]
  LOOP
    SELECT relrowsecurity INTO rls_enabled
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = tbl;

    IF NOT COALESCE(rls_enabled, false) THEN
      RAISE EXCEPTION 'SECURITY FAILURE: RLS is not enabled on table public.%', tbl;
    END IF;
  END LOOP;
END $$;

SELECT 'PASS: student_profiles and study_requests schemas and Row Level Security (RLS) policies are verified.' AS audit_status;

ROLLBACK;
