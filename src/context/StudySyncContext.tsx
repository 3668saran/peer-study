// =============================================================================
// Peer Study — Persistent Supabase PostgreSQL, Auth & RLS Context
// =============================================================================
// Database Tables Integrated (`supabase/schema.sql`):
// A. `public.student_profiles`:
//    - id (UUID linked to auth.users), full_name, department, year_of_study,
//      strong_subjects, help_subjects, preferred_study_mode, preferred_language,
//      bio, is_discoverable, college, preferred_study_time, created_at, updated_at
// B. `public.study_requests`:
//    - id (UUID PK), requester_id, recipient_id, subject, proposed_datetime,
//      study_mode, message, status, compatibility_score, created_at, updated_at
// C. `public.private_user_settings`:
//    - user_id, email (strictly owner-only so peer discovery never leaks emails)
// D. `public.study_sessions`, `public.reviews`, `public.messages`
// =============================================================================

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  DEMO_CURRENT_USER,
  DEMO_MATCH_REQUESTS,
  DEMO_MESSAGES,
  DEMO_PROFILES,
  DEMO_REVIEWS,
  DEMO_STUDY_SESSIONS,
} from '../data/demoSeedData';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  AcademicYear,
  DirectMessage,
  LearningMode,
  MatchRequest,
  MatchRequestStatus,
  SessionReview,
  StudentProfile,
  StudySession,
  StudySessionStatus,
  StudyTimePreference,
} from '../types';
import { calculateCompatibility } from '../utils/matchingAlgorithm';
import {
  APPROVED_PUBLIC_PROFILE_COLUMNS,
  checkRateLimit,
  mapDatabaseStudyRequest,
  mapSafeAuthOrDbError,
  sanitizeSubjectArray,
  sanitizeText,
  toPublicPeerProfile,
  validateEmailFormat,
  validatePasswordStrength,
} from '../utils/security';

export interface NotificationBanner {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface WorkspaceState {
  currentUserId: string | null;
  profiles: StudentProfile[];
  requests: MatchRequest[];
  sessions: StudySession[];
  reviews: SessionReview[];
  messages: DirectMessage[];
}

export interface StudyRequestInput {
  subject?: string;
  proposed_datetime?: string | null;
  study_mode?: LearningMode;
  message?: string;
}

interface StudySyncContextValue {
  // Mode & Auth State
  isSupabaseConnected: boolean;
  isDemoMode: boolean;
  isPasswordRecoveryMode: boolean;
  pendingVerificationEmail: string | null;
  loading: boolean;
  currentUser: StudentProfile | null;
  profiles: StudentProfile[];
  matchRequests: MatchRequest[];
  studySessions: StudySession[];
  reviews: SessionReview[];
  messages: DirectMessage[];
  notification: NotificationBanner | null;

  // Notifications
  showNotification: (
    type: 'success' | 'error' | 'info',
    message: string
  ) => void;
  clearNotification: () => void;

  // Authentication Actions
  signUpWithSupabase: (
    email: string,
    password: string,
    fullName: string,
    college: string,
    extraProfile?: {
      department?: string;
      academic_year?: AcademicYear;
      year_of_study?: AcademicYear;
      strong_subjects?: string[];
      learning_needs?: string[];
      help_subjects?: string[];
      preferred_study_time?: StudyTimePreference;
      preferred_mode?: LearningMode;
      preferred_study_mode?: LearningMode;
      preferred_language?: string;
      is_discoverable?: boolean;
      bio?: string;
    },
    rememberMe?: boolean
  ) => Promise<{
    ok: boolean;
    requiresEmailVerification?: boolean;
    error?: string;
  }>;
  signInWithSupabase: (
    email: string,
    password: string,
    rememberMe?: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
  resendVerificationEmail: (
    email: string
  ) => Promise<{ ok: boolean; message: string }>;
  resetPasswordForEmail: (
    email: string
  ) => Promise<{ ok: boolean; message: string }>;
  updateRecoveredPassword: (
    newPassword: string
  ) => Promise<{ ok: boolean; message: string }>;
  enterDemoMode: () => void;
  signOut: () => Promise<void>;
  resetDemoData: () => void;
  refreshDatabaseData: () => Promise<void>;

  // Profile Actions
  updateProfile: (
    updatedFields: Partial<StudentProfile>
  ) => Promise<{ ok: boolean; error?: string }>;
  seedDemoProfilesIntoWorkspace: () => void;

  // Study Request Actions (`public.study_requests`)
  sendStudyRequest: (
    receiverId: string,
    customMessageOrDetails?: string | StudyRequestInput
  ) => Promise<{ ok: boolean; error?: string }>;
  updateRequestStatus: (
    requestId: string,
    newStatus: MatchRequestStatus
  ) => Promise<{ ok: boolean; error?: string }>;

  // Study Session Actions (`public.study_sessions`)
  proposeStudySession: (sessionInput: {
    partner_id: string;
    subject: string;
    scheduled_at: string;
    duration_minutes: number;
    mode: 'Online' | 'In-Person';
    meeting_details: string;
    notes: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateSessionStatus: (
    sessionId: string,
    newStatus: StudySessionStatus
  ) => Promise<{ ok: boolean; error?: string }>;

  // Review Actions (`public.reviews`)
  submitSessionReview: (reviewInput: {
    session_id: string;
    reviewee_id: string;
    rating: number;
    comment: string;
  }) => Promise<{ ok: boolean; error?: string }>;

  // Direct Messaging Actions (`public.messages`)
  sendMessage: (
    receiverId: string,
    content: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

const StudySyncContext = createContext<StudySyncContextValue | undefined>(
  undefined
);

function createEmptyWorkspace(): WorkspaceState {
  return {
    currentUserId: null,
    profiles: [],
    requests: [],
    sessions: [],
    reviews: [],
    messages: [],
  };
}

function createDemoWorkspace(
  loggedInUserId: string | null = null
): WorkspaceState {
  const normalizedSelf: StudentProfile = {
    ...toPublicPeerProfile(DEMO_CURRENT_USER),
    email: DEMO_CURRENT_USER.email,
    is_demo: true,
  };
  return {
    currentUserId: loggedInUserId,
    profiles: [
      normalizedSelf,
      ...DEMO_PROFILES.map((p) => ({
        ...toPublicPeerProfile(p),
        is_demo: true,
      })),
    ],
    requests: DEMO_MATCH_REQUESTS.map((r) => mapDatabaseStudyRequest(r)),
    sessions: DEMO_STUDY_SESSIONS,
    reviews: DEMO_REVIEWS,
    messages: DEMO_MESSAGES,
  };
}

export const StudySyncProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  // When Supabase is configured, start with a clean cloud-backed state;
  // when not configured, allow immediate preview in labeled Demo Mode.
  const [store, setStore] = useState<WorkspaceState>(() =>
    isSupabaseConfigured ? createEmptyWorkspace() : createDemoWorkspace(null)
  );
  const [isDemoMode, setIsDemoMode] = useState<boolean>(!isSupabaseConfigured);
  const [isPasswordRecoveryMode, setIsPasswordRecoveryMode] =
    useState<boolean>(false);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<
    string | null
  >(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [notification, setNotification] = useState<NotificationBanner | null>(
    null
  );

  // Clean up any legacy browser storage keys so real user data is never
  // confused with stale localStorage / sessionStorage items.
  useEffect(() => {
    try {
      localStorage.removeItem('studysync_local_store_v2');
      localStorage.removeItem('peerstudy_demo_store_v3');
      localStorage.removeItem('peerstudy_demo_store_v4');
      sessionStorage.removeItem('peerstudy_demo_store_v4');
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const showNotification = (
    type: 'success' | 'error' | 'info',
    message: string
  ) => {
    const id = String(Date.now());
    setNotification({ id, type, message });
  };

  const clearNotification = () => setNotification(null);

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => {
      setNotification((prev) => (prev?.id === notification.id ? null : prev));
    }, 5500);
    return () => clearTimeout(timer);
  }, [notification]);

  // ---------------------------------------------------------------------------
  // Live Supabase Session & Auth Event Listener
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    setLoading(true);

    supabase.auth
      .getSession()
      .then(async ({ data: { session } }) => {
        if (session?.user && mounted) {
          setIsDemoMode(false);
          await fetchAllSupabaseData(
            session.user.id,
            session.user.email || '',
            session.user.user_metadata
          );
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;

        if (event === 'PASSWORD_RECOVERY') {
          setIsPasswordRecoveryMode(true);
          showNotification(
            'info',
            'Password recovery link verified. Please enter your new password below.'
          );
        }

        if (session?.user) {
          setIsDemoMode(false);
          setPendingVerificationEmail(null);
          await fetchAllSupabaseData(
            session.user.id,
            session.user.email || '',
            session.user.user_metadata
          );
        } else if (event === 'SIGNED_OUT') {
          setStore(createEmptyWorkspace());
        }
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  /**
   * Loads the authenticated student's profile, discoverable peer profiles,
   * incoming/outgoing study requests, sessions, reviews, and messages from
   * Supabase PostgreSQL (`student_profiles` & `study_requests`).
   */
  async function fetchAllSupabaseData(
    userId: string,
    authEmail: string,
    userMeta?: Record<string, any>
  ) {
    if (!supabase) return;
    try {
      const [
        profilesRes,
        privateSettingsRes,
        requestsRes,
        sessionsRes,
        reviewsRes,
        messagesRes,
      ] = await Promise.all([
        supabase
          .from('student_profiles')
          .select(APPROVED_PUBLIC_PROFILE_COLUMNS)
          .or(`id.eq.${userId},is_discoverable.eq.true`)
          .order('created_at', { ascending: false }),
        supabase
          .from('private_user_settings')
          .select('email')
          .eq('user_id', userId)
          .maybeSingle(),
        supabase
          .from('study_requests')
          .select('*')
          .or(`requester_id.eq.${userId},recipient_id.eq.${userId}`)
          .order('created_at', { ascending: false }),
        supabase
          .from('study_sessions')
          .select('*')
          .or(`proposer_id.eq.${userId},partner_id.eq.${userId}`)
          .order('scheduled_at', { ascending: true }),
        supabase
          .from('reviews')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('messages')
          .select('*')
          .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
          .order('created_at', { ascending: true }),
      ]);

      if (profilesRes.error) {
        throw profilesRes.error;
      }
      if (requestsRes.error) {
        throw requestsRes.error;
      }

      const rawProfiles = profilesRes.data || [];
      let myPublicRow = rawProfiles.find((p: any) => p.id === userId);

      // Ensure the authenticated user has a profile row in `student_profiles`
      // (in case they signed up before running the trigger or via OAuth)
      if (!myPublicRow) {
        const defaultName =
          sanitizeText(
            userMeta?.full_name || authEmail.split('@')[0],
            80
          ) || 'Student';
        const defaultDept =
          sanitizeText(userMeta?.department, 100) ||
          'Computer Science & Engineering';
        const defaultYear: AcademicYear =
          userMeta?.year_of_study || userMeta?.academic_year || '1st Year';
        const defaultCollege =
          sanitizeText(userMeta?.college, 120) ||
          'National Institute of Technology';

        const { data: insertedProfile, error: upsertError } = await supabase
          .from('student_profiles')
          .upsert({
            id: userId,
            full_name: defaultName,
            college: defaultCollege,
            department: defaultDept,
            year_of_study: defaultYear,
            strong_subjects: sanitizeSubjectArray(userMeta?.strong_subjects, 20),
            help_subjects: sanitizeSubjectArray(
              userMeta?.help_subjects || userMeta?.learning_needs,
              20
            ),
            preferred_study_mode:
              userMeta?.preferred_study_mode ||
              userMeta?.preferred_mode ||
              'Hybrid',
            preferred_language:
              sanitizeText(userMeta?.preferred_language, 60) || 'English',
            preferred_study_time:
              userMeta?.preferred_study_time || 'Evening (6 PM – 10 PM)',
            bio: sanitizeText(userMeta?.bio, 500),
            is_discoverable:
              typeof userMeta?.is_discoverable === 'boolean'
                ? userMeta.is_discoverable
                : true,
          })
          .select(APPROVED_PUBLIC_PROFILE_COLUMNS)
          .single();

        if (!upsertError && insertedProfile) {
          myPublicRow = insertedProfile;
        }
      }

      if (!privateSettingsRes.data && authEmail) {
        await supabase.from('private_user_settings').upsert({
          user_id: userId,
          email: authEmail,
        });
      }

      const myOwnEmail = privateSettingsRes.data?.email || authEmail || '';

      // Project all rows through `toPublicPeerProfile` so peer emails are never exposed
      const sanitizedProfiles: StudentProfile[] = rawProfiles.map(
        (row: any) => {
          const projected = toPublicPeerProfile(row);
          if (projected.id === userId) {
            return { ...projected, email: myOwnEmail, is_demo: false };
          }
          return { ...projected, is_demo: false };
        }
      );

      if (
        myPublicRow &&
        !sanitizedProfiles.some((p) => p.id === myPublicRow.id)
      ) {
        sanitizedProfiles.unshift({
          ...toPublicPeerProfile(myPublicRow),
          email: myOwnEmail,
          is_demo: false,
        });
      }

      const mappedRequests: MatchRequest[] = (requestsRes.data || []).map(
        (row: any) => mapDatabaseStudyRequest(row)
      );

      setStore({
        currentUserId: userId,
        profiles: sanitizedProfiles,
        requests: mappedRequests,
        sessions: (sessionsRes.data as StudySession[]) || [],
        reviews: (reviewsRes.data as SessionReview[]) || [],
        messages: (messagesRes.data as DirectMessage[]) || [],
      });
    } catch (err) {
      showNotification(
        'error',
        mapSafeAuthOrDbError(
          err,
          'Could not load records from Supabase. Verify that supabase/schema.sql has been executed in your Supabase SQL Editor.'
        )
      );
    }
  }

  const refreshDatabaseData = async () => {
    if (!isSupabaseConfigured || !supabase || isDemoMode) return;
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.user) {
      await fetchAllSupabaseData(
        session.user.id,
        session.user.email || '',
        session.user.user_metadata
      );
    }
  };

  const currentUser =
    store.profiles.find((p) => p.id === store.currentUserId) || null;

  // Exclude the logged-in user and any non-discoverable profiles from peer search,
  // and guarantee peer profiles never expose email addresses.
  const peerProfiles = store.profiles
    .filter(
      (p) => p.id !== store.currentUserId && p.is_discoverable !== false
    )
    .map((p) => toPublicPeerProfile(p));

  // ---------------------------------------------------------------------------
  // 1. Student Registration (Saves to Supabase Auth + `student_profiles`)
  // ---------------------------------------------------------------------------
  const signUpWithSupabase = async (
    email: string,
    password: string,
    fullName: string,
    college: string,
    extraProfile?: {
      department?: string;
      academic_year?: AcademicYear;
      year_of_study?: AcademicYear;
      strong_subjects?: string[];
      learning_needs?: string[];
      help_subjects?: string[];
      preferred_study_time?: StudyTimePreference;
      preferred_mode?: LearningMode;
      preferred_study_mode?: LearningMode;
      preferred_language?: string;
      is_discoverable?: boolean;
      bio?: string;
    }
  ): Promise<{
    ok: boolean;
    requiresEmailVerification?: boolean;
    error?: string;
  }> => {
    const rateCheck = checkRateLimit('auth_signup', 5, 60 * 1000);
    if (!rateCheck.allowed) {
      return {
        ok: false,
        error: `Too many registration attempts. Please wait ${rateCheck.retryAfterSeconds} seconds before trying again.`,
      };
    }

    const emailCheck = validateEmailFormat(email);
    if (!emailCheck.valid) {
      return { ok: false, error: emailCheck.error };
    }

    const passwordCheck = validatePasswordStrength(password);
    if (!passwordCheck.valid) {
      return { ok: false, error: passwordCheck.error };
    }

    const cleanName = sanitizeText(fullName, 80);
    const cleanCollege = sanitizeText(college, 120);
    const cleanDept =
      sanitizeText(extraProfile?.department, 100) ||
      'Computer Science & Engineering';
    const yearOfStudy: AcademicYear =
      extraProfile?.year_of_study || extraProfile?.academic_year || '1st Year';
    const preferredMode: LearningMode =
      extraProfile?.preferred_study_mode ||
      extraProfile?.preferred_mode ||
      'Hybrid';
    const preferredLanguage =
      sanitizeText(extraProfile?.preferred_language, 60) || 'English';
    const isDiscoverable =
      typeof extraProfile?.is_discoverable === 'boolean'
        ? extraProfile.is_discoverable
        : true;
    const cleanBio = sanitizeText(extraProfile?.bio, 500);
    const cleanStrong = sanitizeSubjectArray(extraProfile?.strong_subjects, 20);
    const cleanHelp = sanitizeSubjectArray(
      extraProfile?.help_subjects !== undefined
        ? extraProfile.help_subjects
        : extraProfile?.learning_needs,
      20
    );

    if (cleanName.length < 2) {
      return {
        ok: false,
        error: 'Full name must be between 2 and 80 characters.',
      };
    }
    if (!cleanCollege) {
      return {
        ok: false,
        error: 'College or institution name is required.',
      };
    }

    const normalizedEmail = email.trim().toLowerCase();

    // A. Live Supabase Auth Registration + `public.student_profiles` Persistence
    if (isSupabaseConfigured && supabase && !isDemoMode) {
      try {
        const strongList =
          cleanStrong.length > 0
            ? cleanStrong
            : ['Python Programming', 'Web Development (React/JS)'];
        const helpList =
          cleanHelp.length > 0
            ? cleanHelp
            : ['Data Structures & Algorithms', 'C Programming'];
        const defaultBio =
          cleanBio ||
          `Hi! I'm ${cleanName}, a ${yearOfStudy} student in ${cleanDept} looking for study partners.`;

        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            // Passed to `handle_new_auth_user()` trigger so even if email confirmation
            // is required before session creation, PostgreSQL creates the profile row!
            data: {
              full_name: cleanName,
              college: cleanCollege,
              department: cleanDept,
              year_of_study: yearOfStudy,
              strong_subjects: strongList,
              help_subjects: helpList,
              preferred_study_mode: preferredMode,
              preferred_language: preferredLanguage,
              preferred_study_time:
                extraProfile?.preferred_study_time || 'Evening (6 PM – 10 PM)',
              bio: defaultBio,
              is_discoverable: isDiscoverable,
            },
          },
        });

        if (error) {
          return {
            ok: false,
            error: mapSafeAuthOrDbError(error, 'Registration failed.'),
          };
        }

        // If Supabase requires email confirmation before issuing a session:
        if (data.user && !data.session) {
          setPendingVerificationEmail(normalizedEmail);
          showNotification(
            'info',
            `Verification email sent to ${normalizedEmail}. Your student profile has been initialized and will activate once you confirm your email.`
          );
          return { ok: true, requiresEmailVerification: true };
        }

        if (data.user && data.session) {
          const userId = data.user.id;
          // Explicitly save the student profile in `public.student_profiles`
          const { error: profileError } = await supabase
            .from('student_profiles')
            .upsert({
              id: userId,
              full_name: cleanName,
              college: cleanCollege,
              department: cleanDept,
              year_of_study: yearOfStudy,
              strong_subjects: strongList,
              help_subjects: helpList,
              preferred_study_mode: preferredMode,
              preferred_language: preferredLanguage,
              preferred_study_time:
                extraProfile?.preferred_study_time || 'Evening (6 PM – 10 PM)',
              bio: defaultBio,
              is_discoverable: isDiscoverable,
              updated_at: new Date().toISOString(),
            });

          if (profileError) {
            return {
              ok: false,
              error: mapSafeAuthOrDbError(
                profileError,
                'Account created, but saving your student profile failed. Please ensure supabase/schema.sql has been executed.'
              ),
            };
          }

          // Save private email in owner-only `private_user_settings`
          await supabase.from('private_user_settings').upsert({
            user_id: userId,
            email: normalizedEmail,
          });

          await fetchAllSupabaseData(
            userId,
            normalizedEmail,
            data.user.user_metadata
          );
          showNotification(
            'success',
            `Welcome to Peer Study, ${cleanName}! Your profile is saved in Supabase PostgreSQL.`
          );
          return { ok: true };
        }

        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: mapSafeAuthOrDbError(err, 'Registration failed.'),
        };
      }
    }

    // B. Local Hackathon Demo Mode Registration (Never stores plaintext passwords)
    const existingProfile = store.profiles.find(
      (p) => p.email && p.email.toLowerCase() === normalizedEmail
    );
    if (existingProfile) {
      return {
        ok: false,
        error:
          'A student profile with this email already exists in the demo workspace. Please switch to Login.',
      };
    }

    const newProfileId = `student-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const strongList =
      cleanStrong.length > 0
        ? cleanStrong
        : ['Python Programming', 'Web Development (React/JS)'];
    const helpList =
      cleanHelp.length > 0
        ? cleanHelp
        : ['Data Structures & Algorithms', 'C Programming'];

    const newProfile: StudentProfile = {
      id: newProfileId,
      email: normalizedEmail,
      full_name: cleanName,
      college: cleanCollege,
      department: cleanDept,
      year_of_study: yearOfStudy,
      academic_year: yearOfStudy,
      strong_subjects: strongList,
      help_subjects: helpList,
      learning_needs: helpList,
      preferred_study_time:
        extraProfile?.preferred_study_time || 'Evening (6 PM – 10 PM)',
      preferred_study_mode: preferredMode,
      preferred_mode: preferredMode,
      preferred_language: preferredLanguage,
      bio:
        cleanBio ||
        `Hi! I'm ${cleanName} (${yearOfStudy}, ${cleanDept}), excited to collaborate on Peer Study!`,
      is_discoverable: isDiscoverable,
      is_demo: true,
      created_at: nowIso,
      updated_at: nowIso,
    };

    setStore((prev) => ({
      ...prev,
      currentUserId: newProfileId,
      profiles: [
        newProfile,
        ...prev.profiles.map((p) => toPublicPeerProfile(p)),
      ],
    }));

    showNotification(
      'success',
      `Welcome to Peer Study, ${newProfile.full_name}! (Registered in Preview Demo Mode)`
    );
    return { ok: true };
  };

  // ---------------------------------------------------------------------------
  // 2. Sign In (Retrieves Latest Saved Profile & Requests from Supabase)
  // ---------------------------------------------------------------------------
  const signInWithSupabase = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const rateCheck = checkRateLimit('auth_login', 6, 60 * 1000);
    if (!rateCheck.allowed) {
      return {
        ok: false,
        error: `Too many login attempts. Please wait ${rateCheck.retryAfterSeconds} seconds before trying again.`,
      };
    }

    const emailCheck = validateEmailFormat(email);
    if (!emailCheck.valid) {
      return { ok: false, error: emailCheck.error };
    }
    if (!password || password.length < 6) {
      return {
        ok: false,
        error: 'Invalid email or password. Please check your credentials.',
      };
    }

    const normalizedEmail = email.trim().toLowerCase();

    // A. Live Supabase Auth Sign-In
    if (isSupabaseConfigured && supabase && !isDemoMode) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

        if (error) {
          return {
            ok: false,
            error: mapSafeAuthOrDbError(
              error,
              'Invalid email or password. Please try again.'
            ),
          };
        }

        if (data.user) {
          await fetchAllSupabaseData(
            data.user.id,
            data.user.email || normalizedEmail,
            data.user.user_metadata
          );
          showNotification(
            'success',
            'Welcome back! Your profile and study requests have been loaded from Supabase.'
          );
        }
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: mapSafeAuthOrDbError(err, 'Sign-in failed.'),
        };
      }
    }

    // B. Preview Demo Mode Sign-In
    if (normalizedEmail === DEMO_CURRENT_USER.email.toLowerCase()) {
      setStore((prev) => ({
        ...prev,
        currentUserId: DEMO_CURRENT_USER.id,
      }));
      showNotification(
        'success',
        `Welcome back, ${DEMO_CURRENT_USER.full_name}! (Preview Demo Mode)`
      );
      return { ok: true };
    }

    const matchingProfile = store.profiles.find(
      (p) => p.email && p.email.toLowerCase() === normalizedEmail
    );

    if (matchingProfile) {
      setStore((prev) => ({
        ...prev,
        currentUserId: matchingProfile.id,
      }));
      showNotification(
        'success',
        `Welcome back, ${matchingProfile.full_name}! (Preview Demo Mode)`
      );
      return { ok: true };
    }

    return {
      ok: false,
      error:
        'No account found with that email in the demo workspace. Click "Sign Up" to register or use "Demo Login (Aarav)".',
    };
  };

  // ---------------------------------------------------------------------------
  // 3. Email Verification Resend & Password Recovery
  // ---------------------------------------------------------------------------
  const resendVerificationEmail = async (
    email: string
  ): Promise<{ ok: boolean; message: string }> => {
    const rateCheck = checkRateLimit('auth_resend_verify', 3, 60 * 1000);
    if (!rateCheck.allowed) {
      return {
        ok: false,
        message: `Please wait ${rateCheck.retryAfterSeconds} seconds before requesting another verification email.`,
      };
    }

    const emailCheck = validateEmailFormat(email);
    if (!emailCheck.valid) {
      return { ok: false, message: emailCheck.error || 'Invalid email.' };
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.auth.resend({
          type: 'signup',
          email: email.trim().toLowerCase(),
          options: {
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) {
          return {
            ok: false,
            message: mapSafeAuthOrDbError(
              error,
              'Could not resend verification email.'
            ),
          };
        }
        return {
          ok: true,
          message: `A fresh verification link has been sent to ${email.trim().toLowerCase()}.`,
        };
      } catch (err) {
        return {
          ok: false,
          message: mapSafeAuthOrDbError(
            err,
            'Could not resend verification email.'
          ),
        };
      }
    }

    return {
      ok: true,
      message:
        'Demo Mode Notice: Email verification is active when connected to live Supabase Auth.',
    };
  };

  const resetPasswordForEmail = async (
    email: string
  ): Promise<{ ok: boolean; message: string }> => {
    const rateCheck = checkRateLimit('auth_reset_pw', 3, 60 * 1000);
    if (!rateCheck.allowed) {
      return {
        ok: false,
        message: `Too many password reset requests. Please wait ${rateCheck.retryAfterSeconds} seconds.`,
      };
    }

    const emailCheck = validateEmailFormat(email);
    if (!emailCheck.valid) {
      return {
        ok: false,
        message: emailCheck.error || 'Please enter a valid email address.',
      };
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(
          normalizedEmail,
          {
            redirectTo: window.location.origin,
          }
        );
        if (error) {
          return {
            ok: false,
            message: mapSafeAuthOrDbError(
              error,
              'Could not send password recovery email.'
            ),
          };
        }
        return {
          ok: true,
          message: `If an account exists for ${normalizedEmail}, a password recovery link has been sent via Supabase Auth.`,
        };
      } catch (err) {
        return {
          ok: false,
          message: mapSafeAuthOrDbError(
            err,
            'Failed to send password reset email.'
          ),
        };
      }
    }

    return {
      ok: true,
      message:
        'Demo Mode Notice: Live password recovery emails require VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.',
    };
  };

  const updateRecoveredPassword = async (
    newPassword: string
  ): Promise<{ ok: boolean; message: string }> => {
    const pwCheck = validatePasswordStrength(newPassword);
    if (!pwCheck.valid) {
      return { ok: false, message: pwCheck.error || 'Weak password.' };
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.auth.updateUser({
          password: newPassword,
        });
        if (error) {
          return {
            ok: false,
            message: mapSafeAuthOrDbError(
              error,
              'Failed to update password.'
            ),
          };
        }
        setIsPasswordRecoveryMode(false);
        showNotification(
          'success',
          'Your password has been securely updated via Supabase Auth!'
        );
        return { ok: true, message: 'Password updated!' };
      } catch (err) {
        return {
          ok: false,
          message: mapSafeAuthOrDbError(err, 'Failed to update password.'),
        };
      }
    }

    setIsPasswordRecoveryMode(false);
    return { ok: true, message: 'Password recovery closed.' };
  };

  const enterDemoMode = () => {
    setIsDemoMode(true);
    setStore(createDemoWorkspace(DEMO_CURRENT_USER.id));
    showNotification(
      'info',
      'Entered Preview Demo Mode as Aarav Sharma. Connect Supabase in .env to persist all accounts and requests in PostgreSQL.'
    );
  };

  const resetDemoData = () => {
    setStore(createDemoWorkspace(DEMO_CURRENT_USER.id));
    showNotification(
      'info',
      'Sample student profiles, study requests, and sessions have been reset.'
    );
  };

  const signOut = async () => {
    if (isSupabaseConfigured && supabase && !isDemoMode) {
      await supabase.auth.signOut();
      setStore(createEmptyWorkspace());
    } else {
      setStore((prev) => ({
        ...prev,
        currentUserId: null,
      }));
    }
    showNotification('info', 'You have securely logged out of Peer Study.');
  };

  // ---------------------------------------------------------------------------
  // 4. Profile Management (`public.student_profiles` Owner-Only Update)
  // ---------------------------------------------------------------------------
  const updateProfile = async (
    updatedFields: Partial<StudentProfile>
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!currentUser) {
      return {
        ok: false,
        error: 'You must be logged in to update your profile.',
      };
    }

    const rateCheck = checkRateLimit('profile_update', 10, 60 * 1000);
    if (!rateCheck.allowed) {
      return {
        ok: false,
        error: `Too many profile updates. Please wait ${rateCheck.retryAfterSeconds} seconds.`,
      };
    }

    const cleanName = sanitizeText(
      updatedFields.full_name !== undefined
        ? updatedFields.full_name
        : currentUser.full_name,
      80
    );
    const cleanCollege = sanitizeText(
      updatedFields.college !== undefined
        ? updatedFields.college
        : currentUser.college,
      120
    );
    const cleanDept = sanitizeText(
      updatedFields.department !== undefined
        ? updatedFields.department
        : currentUser.department,
      100
    );
    const cleanBio = sanitizeText(
      updatedFields.bio !== undefined ? updatedFields.bio : currentUser.bio,
      500
    );
    const cleanStrong = sanitizeSubjectArray(
      updatedFields.strong_subjects !== undefined
        ? updatedFields.strong_subjects
        : currentUser.strong_subjects,
      20
    );
    const rawHelpInput =
      updatedFields.help_subjects !== undefined
        ? updatedFields.help_subjects
        : updatedFields.learning_needs !== undefined
        ? updatedFields.learning_needs
        : currentUser.help_subjects || currentUser.learning_needs;
    const cleanHelp = sanitizeSubjectArray(rawHelpInput, 20);

    const yearOfStudy: AcademicYear =
      updatedFields.year_of_study ||
      updatedFields.academic_year ||
      currentUser.year_of_study ||
      currentUser.academic_year;

    const preferredMode: LearningMode =
      updatedFields.preferred_study_mode ||
      updatedFields.preferred_mode ||
      currentUser.preferred_study_mode ||
      currentUser.preferred_mode;

    const preferredLanguage =
      sanitizeText(
        updatedFields.preferred_language !== undefined
          ? updatedFields.preferred_language
          : currentUser.preferred_language || 'English',
        60
      ) || 'English';

    const isDiscoverable =
      typeof updatedFields.is_discoverable === 'boolean'
        ? updatedFields.is_discoverable
        : currentUser.is_discoverable !== false;

    const preferredStudyTime: StudyTimePreference =
      updatedFields.preferred_study_time || currentUser.preferred_study_time;

    if (cleanName.length < 2) {
      return {
        ok: false,
        error: 'Full name must be between 2 and 80 characters.',
      };
    }

    const nowIso = new Date().toISOString();

    // A. Save to Supabase PostgreSQL `public.student_profiles` first and confirm
    if (isSupabaseConfigured && supabase && !isDemoMode) {
      const { data: savedRow, error } = await supabase
        .from('student_profiles')
        .update({
          full_name: cleanName,
          college: cleanCollege,
          department: cleanDept,
          year_of_study: yearOfStudy,
          strong_subjects: cleanStrong,
          help_subjects: cleanHelp,
          preferred_study_mode: preferredMode,
          preferred_language: preferredLanguage,
          preferred_study_time: preferredStudyTime,
          bio: cleanBio,
          is_discoverable: isDiscoverable,
          updated_at: nowIso,
        })
        .eq('id', currentUser.id) // Enforced on DB via RLS `auth.uid() = id`
        .select(APPROVED_PUBLIC_PROFILE_COLUMNS)
        .single();

      if (error || !savedRow) {
        const errMsg = mapSafeAuthOrDbError(
          error,
          'Failed to save profile changes to Supabase.'
        );
        showNotification('error', errMsg);
        return {
          ok: false,
          error: errMsg,
        };
      }

      const confirmedProfile: StudentProfile = {
        ...toPublicPeerProfile(savedRow),
        email: currentUser.email,
        is_demo: false,
      };

      setStore((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === currentUser.id ? confirmedProfile : p
        ),
      }));

      showNotification(
        'success',
        'Profile changes saved to Supabase PostgreSQL!'
      );
      return { ok: true };
    }

    // B. Preview Demo Mode Update
    const updatedProfile: StudentProfile = {
      ...currentUser,
      full_name: cleanName,
      college: cleanCollege,
      department: cleanDept,
      year_of_study: yearOfStudy,
      academic_year: yearOfStudy,
      strong_subjects: cleanStrong,
      help_subjects: cleanHelp,
      learning_needs: cleanHelp,
      preferred_study_time: preferredStudyTime,
      preferred_study_mode: preferredMode,
      preferred_mode: preferredMode,
      preferred_language: preferredLanguage,
      bio: cleanBio,
      is_discoverable: isDiscoverable,
      updated_at: nowIso,
    };

    setStore((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) =>
        p.id === currentUser.id ? updatedProfile : p
      ),
    }));

    showNotification(
      'success',
      'Your academic profile and match preferences have been updated!'
    );
    return { ok: true };
  };

  const seedDemoProfilesIntoWorkspace = () => {
    setStore((prev) => {
      const existingIds = new Set(prev.profiles.map((p) => p.id));
      const missingDemos = DEMO_PROFILES.map((p) => ({
        ...toPublicPeerProfile(p),
        is_demo: true,
      })).filter((dp) => !existingIds.has(dp.id));
      return {
        ...prev,
        profiles: [...prev.profiles, ...missingDemos],
      };
    });
    showNotification(
      'info',
      'Labeled [Demo Seed Data] peer profiles loaded into the current view for testing.'
    );
  };

  // ---------------------------------------------------------------------------
  // 5. Study Requests (`public.study_requests` Participant-Only Access)
  // ---------------------------------------------------------------------------
  const sendStudyRequest = async (
    receiverId: string,
    customMessageOrDetails?: string | StudyRequestInput
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!currentUser) {
      return { ok: false, error: 'Please sign in first.' };
    }
    if (receiverId === currentUser.id) {
      return {
        ok: false,
        error: 'You cannot send a study request to yourself.',
      };
    }

    const rateCheck = checkRateLimit('send_study_request', 10, 60 * 1000);
    if (!rateCheck.allowed) {
      return {
        ok: false,
        error: `Rate limit reached. Please wait ${rateCheck.retryAfterSeconds} seconds before sending another study request.`,
      };
    }

    const existing = store.requests.find(
      (r) =>
        ((r.sender_id === currentUser.id && r.receiver_id === receiverId) ||
          (r.sender_id === receiverId && r.receiver_id === currentUser.id)) &&
        (r.status === 'pending' || r.status === 'accepted')
    );

    if (existing) {
      return {
        ok: false,
        error:
          existing.status === 'accepted'
            ? 'You are already connected as study partners!'
            : 'A pending study request already exists between you and this student.',
      };
    }

    const receiverProfile = store.profiles.find((p) => p.id === receiverId);
    const compatibilityBreakdown = receiverProfile
      ? calculateCompatibility(currentUser, receiverProfile)
      : null;
    const compatibility = compatibilityBreakdown
      ? compatibilityBreakdown.score
      : 0;

    const inputObj: StudyRequestInput =
      typeof customMessageOrDetails === 'string'
        ? { message: customMessageOrDetails }
        : customMessageOrDetails || {};

    const defaultSubject =
      compatibilityBreakdown?.theyCanTeachYou[0] ||
      compatibilityBreakdown?.youCanTeachThem[0] ||
      currentUser.learning_needs[0] ||
      'General Peer Study Exchange';

    const cleanSubject =
      sanitizeText(inputObj.subject, 140) || defaultSubject;
    const studyMode: LearningMode =
      inputObj.study_mode || currentUser.preferred_mode || 'Online';
    const proposedDatetime = inputObj.proposed_datetime
      ? new Date(inputObj.proposed_datetime).toISOString()
      : null;

    const cleanNote = sanitizeText(inputObj.message, 500);
    const defaultMsg =
      cleanNote ||
      `Hi ${receiverProfile?.full_name || 'there'}! Our subject strengths and learning needs complement each other (${compatibility}% match). Would you like to partner up for ${cleanSubject}?`;

    // A. Save to Supabase PostgreSQL `public.study_requests`
    if (
      isSupabaseConfigured &&
      supabase &&
      !isDemoMode &&
      !receiverId.startsWith('demo-')
    ) {
      const { data, error } = await supabase
        .from('study_requests')
        .insert({
          requester_id: currentUser.id,
          recipient_id: receiverId,
          subject: cleanSubject,
          proposed_datetime: proposedDatetime,
          study_mode: studyMode,
          status: 'pending',
          message: defaultMsg,
          compatibility_score: compatibility,
        })
        .select('*')
        .single();

      if (error || !data) {
        const errMsg = mapSafeAuthOrDbError(
          error,
          'Failed to save study request to Supabase.'
        );
        showNotification('error', errMsg);
        return {
          ok: false,
          error: errMsg,
        };
      }

      const savedRequest = mapDatabaseStudyRequest(data);
      setStore((prev) => ({
        ...prev,
        requests: [savedRequest, ...prev.requests],
      }));
      showNotification(
        'success',
        'Study partner request saved to Supabase!'
      );
      return { ok: true };
    }

    // B. Preview Demo Mode Fallback
    const nowIso = new Date().toISOString();
    const newReq: MatchRequest = {
      id: `req-${Date.now()}`,
      requester_id: currentUser.id,
      recipient_id: receiverId,
      sender_id: currentUser.id,
      receiver_id: receiverId,
      subject: cleanSubject,
      proposed_datetime: proposedDatetime,
      study_mode: studyMode,
      status: 'pending',
      message: defaultMsg,
      compatibility_score: compatibility,
      created_at: nowIso,
      updated_at: nowIso,
    };

    setStore((prev) => ({
      ...prev,
      requests: [newReq, ...prev.requests],
    }));

    showNotification('success', 'Study partner request sent!');
    return { ok: true };
  };

  const updateRequestStatus = async (
    requestId: string,
    newStatus: MatchRequestStatus
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!currentUser) return { ok: false, error: 'Unauthorized' };

    const target = store.requests.find((r) => r.id === requestId);
    if (!target) return { ok: false, error: 'Request not found.' };

    if (
      (newStatus === 'accepted' || newStatus === 'declined') &&
      target.receiver_id !== currentUser.id
    ) {
      return {
        ok: false,
        error: 'Only the recipient can accept or decline this study request.',
      };
    }
    if (newStatus === 'cancelled' && target.sender_id !== currentUser.id) {
      return {
        ok: false,
        error: 'Only the requester can cancel a pending study request.',
      };
    }

    const nowIso = new Date().toISOString();

    if (
      isSupabaseConfigured &&
      supabase &&
      !isDemoMode &&
      !requestId.startsWith('demo-') &&
      !requestId.startsWith('req-')
    ) {
      const { data, error } = await supabase
        .from('study_requests')
        .update({ status: newStatus, updated_at: nowIso })
        .eq('id', requestId)
        .select('*')
        .single();

      if (error || !data) {
        const errMsg = mapSafeAuthOrDbError(
          error,
          'Could not update study request status in Supabase.'
        );
        showNotification('error', errMsg);
        return {
          ok: false,
          error: errMsg,
        };
      }

      const updatedRow = mapDatabaseStudyRequest(data);
      setStore((prev) => ({
        ...prev,
        requests: prev.requests.map((r) =>
          r.id === requestId ? updatedRow : r
        ),
      }));
    } else {
      setStore((prev) => ({
        ...prev,
        requests: prev.requests.map((r) =>
          r.id === requestId
            ? { ...r, status: newStatus, updated_at: nowIso }
            : r
        ),
      }));
    }

    const labelMap: Record<MatchRequestStatus, string> = {
      accepted:
        'Study request accepted! You can now schedule sessions and chat.',
      declined: 'Study request declined.',
      cancelled: 'Study request cancelled.',
      completed: 'Study request marked as completed!',
      pending: 'Request updated.',
    };
    showNotification('success', labelMap[newStatus]);
    return { ok: true };
  };

  // ---------------------------------------------------------------------------
  // 6. Study Sessions (`public.study_sessions`)
  // ---------------------------------------------------------------------------
  const proposeStudySession = async (sessionInput: {
    partner_id: string;
    subject: string;
    scheduled_at: string;
    duration_minutes: number;
    mode: 'Online' | 'In-Person';
    meeting_details: string;
    notes: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (!currentUser) return { ok: false, error: 'Please sign in first.' };

    const rateCheck = checkRateLimit('propose_session', 8, 60 * 1000);
    if (!rateCheck.allowed) {
      return {
        ok: false,
        error: `Please wait ${rateCheck.retryAfterSeconds} seconds before proposing another session.`,
      };
    }

    const cleanSubject = sanitizeText(sessionInput.subject, 140);
    const cleanMeeting = sanitizeText(sessionInput.meeting_details, 300);
    const cleanNotes = sanitizeText(sessionInput.notes, 600);

    if (cleanSubject.length < 2) {
      return {
        ok: false,
        error: 'Please enter a valid subject or topic (2–140 characters).',
      };
    }
    if (!sessionInput.scheduled_at) {
      return { ok: false, error: 'Please select a valid date and time.' };
    }

    const isAcceptedPartner = store.requests.some(
      (r) =>
        r.status === 'accepted' &&
        ((r.sender_id === currentUser.id &&
          r.receiver_id === sessionInput.partner_id) ||
          (r.sender_id === sessionInput.partner_id &&
            r.receiver_id === currentUser.id))
    );

    if (!isAcceptedPartner) {
      return {
        ok: false,
        error:
          'You can only propose study sessions with accepted study partners.',
      };
    }

    if (
      isSupabaseConfigured &&
      supabase &&
      !isDemoMode &&
      !sessionInput.partner_id.startsWith('demo-')
    ) {
      const { data, error } = await supabase
        .from('study_sessions')
        .insert({
          proposer_id: currentUser.id,
          partner_id: sessionInput.partner_id,
          subject: cleanSubject,
          scheduled_at: new Date(sessionInput.scheduled_at).toISOString(),
          duration_minutes: sessionInput.duration_minutes,
          mode: sessionInput.mode,
          meeting_details: cleanMeeting,
          notes: cleanNotes,
          status: 'proposed',
        })
        .select('*')
        .single();

      if (error || !data) {
        return {
          ok: false,
          error: mapSafeAuthOrDbError(
            error,
            'Failed to propose study session.'
          ),
        };
      }

      setStore((prev) => ({
        ...prev,
        sessions: [...prev.sessions, data as StudySession],
      }));
      showNotification('success', 'Study session saved to Supabase!');
      return { ok: true };
    }

    const newSession: StudySession = {
      id: `sess-${Date.now()}`,
      proposer_id: currentUser.id,
      partner_id: sessionInput.partner_id,
      subject: cleanSubject,
      scheduled_at: new Date(sessionInput.scheduled_at).toISOString(),
      duration_minutes: sessionInput.duration_minutes,
      mode: sessionInput.mode,
      meeting_details: cleanMeeting,
      notes: cleanNotes,
      status: 'proposed',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setStore((prev) => ({
      ...prev,
      sessions: [...prev.sessions, newSession],
    }));

    showNotification('success', 'Study session proposed to your partner!');
    return { ok: true };
  };

  const updateSessionStatus = async (
    sessionId: string,
    newStatus: StudySessionStatus
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!currentUser) return { ok: false, error: 'Unauthorized' };

    const target = store.sessions.find((s) => s.id === sessionId);
    if (!target) return { ok: false, error: 'Study session not found.' };

    if (
      (newStatus === 'accepted' || newStatus === 'declined') &&
      target.partner_id !== currentUser.id
    ) {
      return {
        ok: false,
        error:
          'Only the invited partner can accept or decline a proposed session.',
      };
    }

    if (
      isSupabaseConfigured &&
      supabase &&
      !isDemoMode &&
      !sessionId.startsWith('demo-') &&
      !sessionId.startsWith('sess-')
    ) {
      const { error } = await supabase
        .from('study_sessions')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', sessionId);

      if (error) {
        return {
          ok: false,
          error: mapSafeAuthOrDbError(
            error,
            'Could not update session status.'
          ),
        };
      }
    }

    setStore((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === sessionId
          ? { ...s, status: newStatus, updated_at: new Date().toISOString() }
          : s
      ),
    }));

    const statusMsg: Record<StudySessionStatus, string> = {
      accepted: 'Study session confirmed!',
      declined: 'Study session proposal declined.',
      completed:
        'Session marked as completed! You can now leave a rating & feedback.',
      cancelled: 'Study session cancelled.',
      proposed: 'Session updated.',
    };
    showNotification('success', statusMsg[newStatus]);
    return { ok: true };
  };

  // ---------------------------------------------------------------------------
  // 7. Verified Completed-Session Reviews (`public.reviews`)
  // ---------------------------------------------------------------------------
  const submitSessionReview = async (reviewInput: {
    session_id: string;
    reviewee_id: string;
    rating: number;
    comment: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (!currentUser) return { ok: false, error: 'Please sign in first.' };

    const session = store.sessions.find(
      (s) => s.id === reviewInput.session_id
    );
    if (!session) {
      return { ok: false, error: 'Session not found.' };
    }
    if (session.status !== 'completed') {
      return {
        ok: false,
        error:
          'Ratings and feedback can only be submitted for completed sessions.',
      };
    }
    if (
      session.proposer_id !== currentUser.id &&
      session.partner_id !== currentUser.id
    ) {
      return {
        ok: false,
        error: 'Only participants of this session can submit a review.',
      };
    }
    if (reviewInput.rating < 1 || reviewInput.rating > 5) {
      return { ok: false, error: 'Rating must be between 1 and 5 stars.' };
    }

    const cleanComment = sanitizeText(reviewInput.comment, 1000);
    if (cleanComment.length < 5) {
      return {
        ok: false,
        error: 'Please write at least 5 characters of constructive feedback.',
      };
    }

    const alreadyReviewed = store.reviews.some(
      (r) =>
        r.session_id === reviewInput.session_id &&
        r.reviewer_id === currentUser.id
    );
    if (alreadyReviewed) {
      return {
        ok: false,
        error: 'You have already submitted feedback for this study session.',
      };
    }

    if (
      isSupabaseConfigured &&
      supabase &&
      !isDemoMode &&
      !reviewInput.session_id.startsWith('demo-') &&
      !reviewInput.session_id.startsWith('sess-')
    ) {
      const { data, error } = await supabase
        .from('reviews')
        .insert({
          session_id: reviewInput.session_id,
          reviewer_id: currentUser.id,
          reviewee_id: reviewInput.reviewee_id,
          rating: reviewInput.rating,
          comment: cleanComment,
        })
        .select('*')
        .single();

      if (error || !data) {
        return {
          ok: false,
          error: mapSafeAuthOrDbError(error, 'Failed to submit review.'),
        };
      }

      setStore((prev) => ({
        ...prev,
        reviews: [data as SessionReview, ...prev.reviews],
      }));
      showNotification(
        'success',
        'Thank you! Your peer feedback has been saved to Supabase.'
      );
      return { ok: true };
    }

    const newReview: SessionReview = {
      id: `rev-${Date.now()}`,
      session_id: reviewInput.session_id,
      reviewer_id: currentUser.id,
      reviewee_id: reviewInput.reviewee_id,
      rating: reviewInput.rating,
      comment: cleanComment,
      created_at: new Date().toISOString(),
    };

    setStore((prev) => ({
      ...prev,
      reviews: [newReview, ...prev.reviews],
    }));

    showNotification(
      'success',
      'Thank you! Your peer feedback has been saved.'
    );
    return { ok: true };
  };

  // ---------------------------------------------------------------------------
  // 8. Direct Messaging (`public.messages`)
  // ---------------------------------------------------------------------------
  const sendMessage = async (
    receiverId: string,
    content: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!currentUser) return { ok: false, error: 'Please sign in first.' };

    const rateCheck = checkRateLimit('send_message', 20, 60 * 1000);
    if (!rateCheck.allowed) {
      return {
        ok: false,
        error: `Sending messages too quickly. Please wait ${rateCheck.retryAfterSeconds} seconds.`,
      };
    }

    const cleanContent = sanitizeText(content, 2000);
    if (!cleanContent) {
      return { ok: false, error: 'Message cannot be empty.' };
    }

    const isPartner = store.requests.some(
      (r) =>
        r.status === 'accepted' &&
        ((r.sender_id === currentUser.id && r.receiver_id === receiverId) ||
          (r.sender_id === receiverId && r.receiver_id === currentUser.id))
    );
    if (!isPartner) {
      return {
        ok: false,
        error:
          'You can only message students who have accepted your study request.',
      };
    }

    if (
      isSupabaseConfigured &&
      supabase &&
      !isDemoMode &&
      !receiverId.startsWith('demo-')
    ) {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          sender_id: currentUser.id,
          receiver_id: receiverId,
          content: cleanContent,
        })
        .select('*')
        .single();

      if (error || !data) {
        return {
          ok: false,
          error: mapSafeAuthOrDbError(error, 'Failed to send message.'),
        };
      }

      setStore((prev) => ({
        ...prev,
        messages: [...prev.messages, data as DirectMessage],
      }));
      return { ok: true };
    }

    const newMsg: DirectMessage = {
      id: `msg-${Date.now()}`,
      sender_id: currentUser.id,
      receiver_id: receiverId,
      content: cleanContent,
      created_at: new Date().toISOString(),
    };

    setStore((prev) => ({
      ...prev,
      messages: [...prev.messages, newMsg],
    }));
    return { ok: true };
  };

  const myRequests = currentUser
    ? store.requests.filter(
        (r) =>
          r.sender_id === currentUser.id || r.receiver_id === currentUser.id
      )
    : [];

  const mySessions = currentUser
    ? store.sessions.filter(
        (s) =>
          s.proposer_id === currentUser.id || s.partner_id === currentUser.id
      )
    : [];

  const myMessages = currentUser
    ? store.messages.filter(
        (m) =>
          m.sender_id === currentUser.id || m.receiver_id === currentUser.id
      )
    : [];

  return (
    <StudySyncContext.Provider
      value={{
        isSupabaseConnected: isSupabaseConfigured,
        isDemoMode,
        isPasswordRecoveryMode,
        pendingVerificationEmail,
        loading,
        currentUser,
        profiles: peerProfiles,
        matchRequests: myRequests,
        studySessions: mySessions,
        reviews: store.reviews,
        messages: myMessages,
        notification,
        showNotification,
        clearNotification,
        signUpWithSupabase,
        signInWithSupabase,
        resendVerificationEmail,
        resetPasswordForEmail,
        updateRecoveredPassword,
        enterDemoMode,
        signOut,
        resetDemoData,
        refreshDatabaseData,
        updateProfile,
        seedDemoProfilesIntoWorkspace,
        sendStudyRequest,
        updateRequestStatus,
        proposeStudySession,
        updateSessionStatus,
        submitSessionReview,
        sendMessage,
      }}
    >
      {children}
    </StudySyncContext.Provider>
  );
};

export function useStudySync(): StudySyncContextValue {
  const ctx = useContext(StudySyncContext);
  if (!ctx) {
    throw new Error('useStudySync must be used inside StudySyncProvider');
  }
  return ctx;
}
