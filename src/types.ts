// =============================================================================
// Peer Study — Core Data Types & Constants
// =============================================================================
// Maps directly to the Supabase PostgreSQL schema in `supabase/schema.sql`:
// - `public.student_profiles`
// - `public.study_requests`
// - `public.study_sessions`
// - `public.reviews`
// - `public.messages`
// =============================================================================

export type AcademicYear =
  | '1st Year'
  | '2nd Year'
  | '3rd Year'
  | '4th Year'
  | 'Postgraduate';

export type LearningMode = 'Online' | 'In-Person' | 'Hybrid';

export type StudyTimePreference =
  | 'Early Morning (6 AM – 9 AM)'
  | 'Daytime (10 AM – 4 PM)'
  | 'Evening (6 PM – 10 PM)'
  | 'Late Night (10 PM – 1 AM)'
  | 'Weekends Flexible';

export interface StudentProfile {
  id: string;
  email: string; // Stored only in private_user_settings; redacted ('') for peer profiles
  full_name: string;
  college: string;
  department: string;
  // Canonical Supabase column (`student_profiles.year_of_study`) + UI alias (`academic_year`)
  year_of_study?: AcademicYear;
  academic_year: AcademicYear;
  // Canonical Supabase column (`student_profiles.strong_subjects`)
  strong_subjects: string[];
  // Canonical Supabase column (`student_profiles.help_subjects`) + UI alias (`learning_needs`)
  help_subjects?: string[];
  learning_needs: string[];
  // Canonical Supabase column (`student_profiles.preferred_study_mode`) + UI alias (`preferred_mode`)
  preferred_study_mode?: LearningMode;
  preferred_mode: LearningMode;
  preferred_study_time: StudyTimePreference;
  preferred_language?: string;
  bio: string;
  is_discoverable?: boolean;
  is_demo?: boolean;
  created_at: string;
  updated_at: string;
}

export type MatchRequestStatus =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'cancelled'
  | 'completed';

export interface MatchRequest {
  id: string;
  // Canonical Supabase columns (`study_requests.requester_id` & `recipient_id`) + UI aliases
  requester_id?: string;
  recipient_id?: string;
  sender_id: string;
  receiver_id: string;
  subject?: string;
  proposed_datetime?: string | null;
  study_mode?: LearningMode;
  status: MatchRequestStatus;
  message: string;
  compatibility_score: number;
  created_at: string;
  updated_at: string;
}

export type StudySessionStatus =
  | 'proposed'
  | 'accepted'
  | 'declined'
  | 'completed'
  | 'cancelled';

export interface StudySession {
  id: string;
  proposer_id: string;
  partner_id: string;
  subject: string;
  scheduled_at: string;
  duration_minutes: number;
  mode: 'Online' | 'In-Person';
  meeting_details: string;
  notes: string;
  status: StudySessionStatus;
  created_at: string;
  updated_at: string;
}

export interface SessionReview {
  id: string;
  session_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface DirectMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  created_at: string;
}

export interface MatchBreakdown {
  score: number; // Normalized 0 to 100
  youCanTeachThem: string[]; // Overlap between your strong_subjects and their help_subjects / learning_needs
  theyCanTeachYou: string[]; // Overlap between their strong_subjects and your help_subjects / learning_needs
  sharedStudyTime: boolean;
  compatibleMode: boolean;
  sameDepartment: boolean;
  reasons: string[];
  isReciprocal: boolean; // True when both students can teach each other at least 1 subject
}

export const ACADEMIC_YEARS: AcademicYear[] = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Postgraduate',
];

export const DEPARTMENTS: string[] = [
  'Computer Science & Engineering',
  'Information Technology',
  'Electronics & Communication',
  'Electrical & Electronics',
  'Mechanical Engineering',
  'Mathematics & Computing',
  'Data Science & AI',
];

export const STUDY_TIME_OPTIONS: StudyTimePreference[] = [
  'Early Morning (6 AM – 9 AM)',
  'Daytime (10 AM – 4 PM)',
  'Evening (6 PM – 10 PM)',
  'Late Night (10 PM – 1 AM)',
  'Weekends Flexible',
];

export const LEARNING_MODES: LearningMode[] = ['Online', 'In-Person', 'Hybrid'];

export const PREFERRED_LANGUAGES: string[] = [
  'English',
  'Hindi & English',
  'Tamil & English',
  'Telugu & English',
  'Kannada & English',
  'Malayalam & English',
  'Bengali & English',
  'Marathi & English',
];

export const STANDARD_SUBJECTS: string[] = [
  'Data Structures & Algorithms',
  'Python Programming',
  'C Programming',
  'Object-Oriented Programming (Java/C++)',
  'Discrete Mathematics',
  'Linear Algebra & Calculus',
  'Probability & Statistics',
  'Database Management Systems (SQL)',
  'Operating Systems',
  'Computer Networks',
  'Web Development (React/JS)',
  'Digital Logic & Computer Architecture',
  'Machine Learning Fundamentals',
  'Technical Communication & Writing',
];
