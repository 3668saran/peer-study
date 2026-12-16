-- =============================================================================
-- Peer Study — Persistent Supabase PostgreSQL Schema & Row Level Security (RLS)
-- =============================================================================
-- HOW TO RUN THIS MIGRATION:
-- 1. Open your Supabase Dashboard (https://supabase.com/dashboard)
-- 2. Open "SQL Editor" in the left sidebar and click "New query"
-- 3. Paste this entire file and click "Run"
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================================
-- A. TABLE: public.student_profiles
-- Stores each authenticated student's academic profile linked to auth.users(id).
-- Does NOT store email addresses or passwords so peer discovery never leaks
-- private contact information.
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.student_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (
    char_length(trim(full_name)) >= 2 AND char_length(trim(full_name)) <= 80
  ),
  department TEXT NOT NULL DEFAULT 'Computer Science & Engineering' CHECK (
    char_length(trim(department)) >= 2 AND char_length(trim(department)) <= 100
  ),
  year_of_study TEXT NOT NULL DEFAULT '1st Year' CHECK (
    year_of_study IN ('1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate')
  ),
  strong_subjects TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(strong_subjects) <= 20),
  help_subjects TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(help_subjects) <= 20),
  preferred_study_mode TEXT NOT NULL DEFAULT 'Hybrid' CHECK (
    preferred_study_mode IN ('Online', 'In-Person', 'Hybrid')
  ),
  preferred_language TEXT NOT NULL DEFAULT 'English' CHECK (
    char_length(trim(preferred_language)) >= 2 AND char_length(trim(preferred_language)) <= 60
  ),
  bio TEXT NOT NULL DEFAULT '' CHECK (char_length(bio) <= 500),
  is_discoverable BOOLEAN NOT NULL DEFAULT TRUE,
  -- Optional display metadata preserved for UI compatibility:
  college TEXT NOT NULL DEFAULT 'National Institute of Technology' CHECK (char_length(college) <= 120),
  preferred_study_time TEXT NOT NULL DEFAULT 'Evening (6 PM – 10 PM)' CHECK (char_length(preferred_study_time) <= 60),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_profiles_discoverable
  ON public.student_profiles (is_discoverable, department, year_of_study);

-- =============================================================================
-- B. TABLE: public.study_requests
-- Stores study partner requests and proposed study session details between
-- requester_id and recipient_id.
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.study_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id UUID NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL DEFAULT 'General Peer Study Exchange' CHECK (
    char_length(trim(subject)) >= 2 AND char_length(trim(subject)) <= 140
  ),
  proposed_datetime TIMESTAMPTZ,
  study_mode TEXT NOT NULL DEFAULT 'Online' CHECK (
    study_mode IN ('Online', 'In-Person', 'Hybrid')
  ),
  message TEXT NOT NULL DEFAULT '' CHECK (char_length(message) <= 500),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'accepted', 'declined', 'cancelled', 'completed')
  ),
  compatibility_score INTEGER NOT NULL DEFAULT 0 CHECK (
    compatibility_score >= 0 AND compatibility_score <= 100
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT no_self_study_request CHECK (requester_id <> recipient_id)
);

CREATE INDEX IF NOT EXISTS idx_study_requests_requester
  ON public.study_requests (requester_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_study_requests_recipient
  ON public.study_requests (recipient_id, status, created_at DESC);

-- Prevent duplicate active pending requests between the same pair of students
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_pending_study_request_pair
  ON public.study_requests (
    LEAST(requester_id, recipient_id),
    GREATEST(requester_id, recipient_id),
    lower(trim(subject))
  )
  WHERE status = 'pending';

-- =============================================================================
-- C. TABLE: public.private_user_settings (Strictly Owner-Only Private Data)
-- Stores the student's private email address so only the owner can read it.
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.private_user_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL CHECK (char_length(trim(email)) <= 254),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- D. TABLE: public.study_sessions (Dedicated Scheduled Sessions Table)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.study_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposer_id UUID NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  partner_id UUID NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL CHECK (
    char_length(trim(subject)) >= 2 AND char_length(trim(subject)) <= 140
  ),
  scheduled_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60 CHECK (
    duration_minutes >= 15 AND duration_minutes <= 300
  ),
  mode TEXT NOT NULL DEFAULT 'Online' CHECK (
    mode IN ('Online', 'In-Person')
  ),
  meeting_details TEXT NOT NULL DEFAULT '' CHECK (char_length(meeting_details) <= 300),
  notes TEXT NOT NULL DEFAULT '' CHECK (char_length(notes) <= 600),
  status TEXT NOT NULL DEFAULT 'proposed' CHECK (
    status IN ('proposed', 'accepted', 'declined', 'completed', 'cancelled')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT no_self_session CHECK (proposer_id <> partner_id)
);

-- =============================================================================
-- E. TABLE: public.reviews (Verified Completed-Session Ratings)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.study_sessions(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  reviewee_id UUID NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL CHECK (
    char_length(trim(comment)) >= 5 AND char_length(trim(comment)) <= 1000
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT no_self_review CHECK (reviewer_id <> reviewee_id),
  CONSTRAINT unique_session_reviewer UNIQUE (session_id, reviewer_id)
);

-- =============================================================================
-- F. TABLE: public.messages (Direct Messages Between Accepted Partners)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (
    char_length(trim(content)) >= 1 AND char_length(trim(content)) <= 2000
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT no_self_message CHECK (sender_id <> receiver_id)
);

-- =============================================================================
-- 2. AUTOMATIC TIMESTAMPS & SECURITY TRIGGERS
-- =============================================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_student_profiles_updated_at ON public.student_profiles;
CREATE TRIGGER set_student_profiles_updated_at
  BEFORE UPDATE ON public.student_profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_study_requests_updated_at ON public.study_requests;
CREATE TRIGGER set_study_requests_updated_at
  BEFORE UPDATE ON public.study_requests
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_private_settings_updated_at ON public.private_user_settings;
CREATE TRIGGER set_private_settings_updated_at
  BEFORE UPDATE ON public.private_user_settings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_study_sessions_updated_at ON public.study_sessions;
CREATE TRIGGER set_study_sessions_updated_at
  BEFORE UPDATE ON public.study_sessions
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Auto-create `student_profiles` and `private_user_settings` when a new user
-- registers in `auth.users` (so even if email verification is enabled, their
-- initial profile row is created safely on the server!)
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.student_profiles (
    id,
    full_name,
    department,
    year_of_study,
    strong_subjects,
    help_subjects,
    preferred_study_mode,
    preferred_language,
    bio,
    is_discoverable,
    college,
    preferred_study_time
  )
  VALUES (
    NEW.id,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''), split_part(NEW.email, '@', 1), 'Student'),
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'department'), ''), 'Computer Science & Engineering'),
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'year_of_study'), ''), '1st Year'),
    COALESCE(
      ARRAY(SELECT jsonb_array_elements_text(NEW.raw_user_meta_data->'strong_subjects')),
      '{}'::TEXT[]
    ),
    COALESCE(
      ARRAY(SELECT jsonb_array_elements_text(NEW.raw_user_meta_data->'help_subjects')),
      '{}'::TEXT[]
    ),
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'preferred_study_mode'), ''), 'Hybrid'),
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'preferred_language'), ''), 'English'),
    COALESCE(NEW.raw_user_meta_data->>'bio', ''),
    COALESCE((NEW.raw_user_meta_data->>'is_discoverable')::BOOLEAN, TRUE),
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'college'), ''), 'National Institute of Technology'),
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'preferred_study_time'), ''), 'Evening (6 PM – 10 PM)')
  )
  ON CONFLICT (id) DO NOTHING;

  IF NEW.email IS NOT NULL THEN
    INSERT INTO public.private_user_settings (user_id, email)
    VALUES (NEW.id, NEW.email)
    ON CONFLICT (user_id) DO UPDATE SET email = EXCLUDED.email;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Enforce participant role rules and rate limiting on `public.study_requests`
CREATE OR REPLACE FUNCTION public.enforce_study_request_rules()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recent_count INTEGER;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.requester_id <> auth.uid() THEN
      RAISE EXCEPTION 'Impersonation blocked: requester_id must match auth.uid().';
    END IF;
    IF NEW.status <> 'pending' THEN
      RAISE EXCEPTION 'New study requests must start with status = pending.';
    END IF;

    SELECT COUNT(*) INTO recent_count
    FROM public.study_requests
    WHERE requester_id = auth.uid()
      AND created_at > NOW() - INTERVAL '24 hours';

    IF recent_count >= 20 THEN
      RAISE EXCEPTION 'Rate limit exceeded: Maximum 20 study requests per 24 hours.';
    END IF;

  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.requester_id <> OLD.requester_id OR NEW.recipient_id <> OLD.recipient_id THEN
      RAISE EXCEPTION 'Cannot change requester_id or recipient_id of an existing study request.';
    END IF;

    -- Requester can only cancel their own pending request (or mark an accepted one completed)
    IF auth.uid() = OLD.requester_id AND auth.uid() <> OLD.recipient_id THEN
      IF OLD.status = 'pending' AND NEW.status <> 'cancelled' THEN
        RAISE EXCEPTION 'Requesters may only cancel a pending study request.';
      END IF;
      IF OLD.status = 'accepted' AND NEW.status NOT IN ('completed', 'cancelled') THEN
        RAISE EXCEPTION 'Invalid status transition for requester.';
      END IF;
    END IF;

    -- Recipient can only accept or decline a pending request (or mark an accepted one completed)
    IF auth.uid() = OLD.recipient_id AND auth.uid() <> OLD.requester_id THEN
      IF OLD.status = 'pending' AND NEW.status NOT IN ('accepted', 'declined') THEN
        RAISE EXCEPTION 'Recipients may only accept or decline a pending study request.';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_study_request_rules ON public.study_requests;
CREATE TRIGGER trg_enforce_study_request_rules
  BEFORE INSERT OR UPDATE ON public.study_requests
  FOR EACH ROW EXECUTE FUNCTION public.enforce_study_request_rules();

-- =============================================================================
-- 3. ENABLE & FORCE ROW LEVEL SECURITY ON EVERY TABLE
-- =============================================================================
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_profiles FORCE ROW LEVEL SECURITY;

ALTER TABLE public.study_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_requests FORCE ROW LEVEL SECURITY;

ALTER TABLE public.private_user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_user_settings FORCE ROW LEVEL SECURITY;

ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions FORCE ROW LEVEL SECURITY;

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews FORCE ROW LEVEL SECURITY;

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages FORCE ROW LEVEL SECURITY;

-- Revoke anonymous access to student data
REVOKE ALL ON public.student_profiles FROM anon;
REVOKE ALL ON public.study_requests FROM anon;
REVOKE ALL ON public.private_user_settings FROM anon;
REVOKE ALL ON public.study_sessions FROM anon;
REVOKE ALL ON public.reviews FROM anon;
REVOKE ALL ON public.messages FROM anon;

-- =============================================================================
-- 4. RESTRICTIVE RLS POLICIES
-- =============================================================================

-- A. student_profiles policies:
-- 1. Students can always read their own profile, OR read other profiles that have `is_discoverable = true`
DROP POLICY IF EXISTS "Students can read own or discoverable profiles" ON public.student_profiles;
CREATE POLICY "Students can read own or discoverable profiles"
  ON public.student_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR is_discoverable = TRUE);

-- 2. Students can insert ONLY their own profile (`auth.uid() = id`)
DROP POLICY IF EXISTS "Students can insert their own profile" ON public.student_profiles;
CREATE POLICY "Students can insert their own profile"
  ON public.student_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- 3. Students can update ONLY their own profile (`auth.uid() = id`)
DROP POLICY IF EXISTS "Students can update their own profile" ON public.student_profiles;
CREATE POLICY "Students can update their own profile"
  ON public.student_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 4. Students can delete ONLY their own profile (`auth.uid() = id`)
DROP POLICY IF EXISTS "Students can delete their own profile" ON public.student_profiles;
CREATE POLICY "Students can delete their own profile"
  ON public.student_profiles FOR DELETE
  TO authenticated
  USING (auth.uid() = id);

-- B. study_requests policies:
-- 1. Only the requester or recipient can read the study request
DROP POLICY IF EXISTS "Participants can view their study requests" ON public.study_requests;
CREATE POLICY "Participants can view their study requests"
  ON public.study_requests FOR SELECT
  TO authenticated
  USING (auth.uid() = requester_id OR auth.uid() = recipient_id);

-- 2. Only the authenticated requester can create a study request (no impersonation)
DROP POLICY IF EXISTS "Requesters can create study requests" ON public.study_requests;
CREATE POLICY "Requesters can create study requests"
  ON public.study_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = requester_id
    AND requester_id <> recipient_id
    AND status = 'pending'
  );

-- 3. Only the requester or recipient can update a study request
DROP POLICY IF EXISTS "Participants can update their study requests" ON public.study_requests;
CREATE POLICY "Participants can update their study requests"
  ON public.study_requests FOR UPDATE
  TO authenticated
  USING (auth.uid() = requester_id OR auth.uid() = recipient_id)
  WITH CHECK (auth.uid() = requester_id OR auth.uid() = recipient_id);

-- C. private_user_settings policies (Strictly owner-only):
DROP POLICY IF EXISTS "Owner can view private settings" ON public.private_user_settings;
CREATE POLICY "Owner can view private settings"
  ON public.private_user_settings FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Owner can insert private settings" ON public.private_user_settings;
CREATE POLICY "Owner can insert private settings"
  ON public.private_user_settings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Owner can update private settings" ON public.private_user_settings;
CREATE POLICY "Owner can update private settings"
  ON public.private_user_settings FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- D. study_sessions policies:
DROP POLICY IF EXISTS "Participants can view their study sessions" ON public.study_sessions;
CREATE POLICY "Participants can view their study sessions"
  ON public.study_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = proposer_id OR auth.uid() = partner_id);

DROP POLICY IF EXISTS "Proposer can create a study session" ON public.study_sessions;
CREATE POLICY "Proposer can create a study session"
  ON public.study_sessions FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = proposer_id
    AND proposer_id <> partner_id
    AND status = 'proposed'
  );

DROP POLICY IF EXISTS "Participants can update their study sessions" ON public.study_sessions;
CREATE POLICY "Participants can update their study sessions"
  ON public.study_sessions FOR UPDATE
  TO authenticated
  USING (auth.uid() = proposer_id OR auth.uid() = partner_id)
  WITH CHECK (auth.uid() = proposer_id OR auth.uid() = partner_id);

-- E. reviews policies:
DROP POLICY IF EXISTS "Authenticated users can view reviews" ON public.reviews;
CREATE POLICY "Authenticated users can view reviews"
  ON public.reviews FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Participants can review completed sessions only" ON public.reviews;
CREATE POLICY "Participants can review completed sessions only"
  ON public.reviews FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = reviewer_id
    AND reviewer_id <> reviewee_id
    AND EXISTS (
      SELECT 1 FROM public.study_sessions ss
      WHERE ss.id = session_id
        AND ss.status = 'completed'
        AND (
          (ss.proposer_id = reviewer_id AND ss.partner_id = reviewee_id)
          OR (ss.partner_id = reviewer_id AND ss.proposer_id = reviewee_id)
        )
    )
  );

-- F. messages policies:
DROP POLICY IF EXISTS "Participants can view their messages" ON public.messages;
CREATE POLICY "Participants can view their messages"
  ON public.messages FOR SELECT
  TO authenticated
  USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

DROP POLICY IF EXISTS "Accepted partners can send messages" ON public.messages;
CREATE POLICY "Accepted partners can send messages"
  ON public.messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND sender_id <> receiver_id
    AND EXISTS (
      SELECT 1 FROM public.study_requests sr
      WHERE sr.status = 'accepted'
        AND (
          (sr.requester_id = sender_id AND sr.recipient_id = receiver_id)
          OR (sr.requester_id = receiver_id AND sr.recipient_id = sender_id)
        )
    )
  );
