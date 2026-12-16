// =============================================================================
// Peer Study — Peer Study Group Finder
// Modern Split-Screen Login, Sign Up, Email Verification & Password Recovery
// =============================================================================

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
  LogIn,
  MailCheck,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useStudySync } from '../context/StudySyncContext';
import {
  ACADEMIC_YEARS,
  AcademicYear,
  DEPARTMENTS,
  STANDARD_SUBJECTS,
} from '../types';
import {
  validateEmailFormat,
  validatePasswordStrength,
} from '../utils/security';

interface AuthViewProps {
  onBackToLanding: () => void;
  onOpenSetupGuide: () => void;
  initialMode?: 'login' | 'signup';
}

export const AuthView: React.FC<AuthViewProps> = ({
  onBackToLanding,
  onOpenSetupGuide,
  initialMode = 'login',
}) => {
  const {
    isSupabaseConnected,
    isPasswordRecoveryMode,
    pendingVerificationEmail,
    signInWithSupabase,
    signUpWithSupabase,
    resendVerificationEmail,
    resetPasswordForEmail,
    updateRecoveredPassword,
    enterDemoMode,
  } = useStudySync();

  const [mode, setMode] = useState<
    'login' | 'signup' | 'forgot' | 'verify_email' | 'update_password'
  >(initialMode);

  // Switch automatically if Supabase triggers PASSWORD_RECOVERY or email confirmation pending
  useEffect(() => {
    if (isPasswordRecoveryMode) {
      setMode('update_password');
    } else if (pendingVerificationEmail) {
      setEmail(pendingVerificationEmail);
      setMode('verify_email');
    }
  }, [isPasswordRecoveryMode, pendingVerificationEmail]);

  // Shared & Login fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Sign Up & Password Update specific fields
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [college, setCollege] = useState('National Institute of Technology');
  const [department, setDepartment] = useState(
    'Computer Science & Engineering'
  );
  const [academicYear, setAcademicYear] = useState<AcademicYear>('1st Year');
  const [strongSubjects, setStrongSubjects] = useState<string[]>([
    'Python Programming',
    'Web Development (React/JS)',
  ]);
  const [learningNeeds, setLearningNeeds] = useState<string[]>([
    'Data Structures & Algorithms',
    'C Programming',
  ]);
  const [showSubjectCustomize, setShowSubjectCustomize] = useState(false);

  // Status & Validation messages
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (
    nextMode:
      | 'login'
      | 'signup'
      | 'forgot'
      | 'verify_email'
      | 'update_password'
  ) => {
    setMode(nextMode);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const toggleStrong = (subj: string) => {
    if (strongSubjects.includes(subj)) {
      setStrongSubjects(strongSubjects.filter((s) => s !== subj));
    } else {
      setLearningNeeds(learningNeeds.filter((s) => s !== subj));
      setStrongSubjects([...strongSubjects, subj]);
    }
  };

  const toggleNeed = (subj: string) => {
    if (learningNeeds.includes(subj)) {
      setLearningNeeds(learningNeeds.filter((s) => s !== subj));
    } else {
      setStrongSubjects(strongSubjects.filter((s) => s !== subj));
      setLearningNeeds([...learningNeeds, subj]);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const emailCheck = validateEmailFormat(email);
    if (!emailCheck.valid) {
      setErrorMsg(emailCheck.error || 'Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMsg('Please enter your password (at least 6 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const result = await signInWithSupabase(email, password, rememberMe);
      if (!result.ok && result.error) {
        setErrorMsg(result.error);
      } else {
        setPassword('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!fullName.trim() || fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    const emailCheck = validateEmailFormat(email);
    if (!emailCheck.valid) {
      setErrorMsg(emailCheck.error || 'Please enter a valid email address.');
      return;
    }
    const pwCheck = validatePasswordStrength(password);
    if (!pwCheck.valid) {
      setErrorMsg(
        pwCheck.error ||
          'Password must be at least 8 characters and include a letter and a number.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please check both password fields.');
      return;
    }
    if (!college.trim()) {
      setErrorMsg('Please enter your college or university name.');
      return;
    }
    if (!department.trim()) {
      setErrorMsg('Please select your academic department.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await signUpWithSupabase(
        email,
        password,
        fullName,
        college,
        {
          department,
          academic_year: academicYear,
          strong_subjects: strongSubjects,
          learning_needs: learningNeeds,
        },
        rememberMe
      );

      if (!result.ok && result.error) {
        setErrorMsg(result.error);
      } else if (result.requiresEmailVerification) {
        setPassword('');
        setConfirmPassword('');
        setMode('verify_email');
      } else {
        setPassword('');
        setConfirmPassword('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const emailCheck = validateEmailFormat(email);
    if (!emailCheck.valid) {
      setErrorMsg(
        emailCheck.error ||
          'Please enter the valid email address associated with your account.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await resetPasswordForEmail(email);
      if (res.ok) {
        setSuccessMsg(res.message);
      } else {
        setErrorMsg(res.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const res = await resendVerificationEmail(email);
      if (res.ok) {
        setSuccessMsg(res.message);
      } else {
        setErrorMsg(res.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateRecoveredPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const pwCheck = validatePasswordStrength(password);
    if (!pwCheck.valid) {
      setErrorMsg(pwCheck.error || 'Weak password.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await updateRecoveredPassword(password);
      if (res.ok) {
        setPassword('');
        setConfirmPassword('');
        setSuccessMsg(res.message);
        setMode('login');
      } else {
        setErrorMsg(res.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between">
      {/* Top Bar Navigation */}
      <header className="w-full bg-white/90 backdrop-blur border-b border-slate-200 px-6 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-[#1E1B4B] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Overview</span>
            </button>
            <span className="text-slate-300" aria-hidden="true">
              |
            </span>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white shadow-2xs">
                <GraduationCap className="w-4 h-4" />
              </div>
              <span className="font-display text-base font-bold text-[#1E1B4B] tracking-tight">
                Peer Study
              </span>
              <span className="hidden sm:inline text-xs text-slate-400">
                · Learn Together. Grow Together.
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenSetupGuide}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
              <span>Security & RLS Audit</span>
            </button>
            <button
              type="button"
              onClick={enterDemoMode}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#4F46E5] bg-[#F3F0FF] hover:bg-[#E5DEFF] rounded-lg transition-colors cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Quick Demo Login (Aarav)</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split-Screen Container */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 bg-white rounded-3xl shadow-xl border border-slate-200/90 overflow-hidden">
          {/* =============================================================== */}
          {/* LEFT SIDE: Visual Branding, Tagline & Feature Highlights        */}
          {/* =============================================================== */}
          <div className="lg:col-span-5 bg-gradient-to-br from-[#1E3A8A] via-[#312E81] to-[#581C87] text-white p-8 sm:p-10 lg:p-12 flex flex-col justify-between">
            <div>
              {/* Brand Logo + Tagline */}
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/25 flex items-center justify-center text-white shadow-sm">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <div className="font-display text-xl font-bold tracking-tight text-white">
                    Peer Study
                  </div>
                  <div className="text-xs font-medium text-blue-200">
                    Learn Together. Grow Together.
                  </div>
                </div>
              </div>

              {/* Main Visual Heading & Description */}
              <h1
                className="font-display text-3xl sm:text-4xl font-bold mt-10 leading-tight tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                Your learning journey starts here.
              </h1>
              <p className="mt-4 text-sm sm:text-base text-blue-100/90 leading-relaxed">
                Connect with students, exchange knowledge, and find the perfect
                study partners for your academic goals.
              </p>

              {/* Three Feature Highlights */}
              <ul className="mt-8 space-y-4">
                <li className="flex items-start gap-3.5">
                  <div className="w-6 h-6 rounded-lg bg-blue-500/25 border border-blue-300/30 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5 text-blue-200" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Find compatible study partners.
                    </div>
                    <p className="text-xs text-blue-200/80 mt-0.5">
                      Matched using an explainable 0–100% compatibility score.
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3.5">
                  <div className="w-6 h-6 rounded-lg bg-purple-500/25 border border-purple-300/30 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5 text-purple-200" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Share your academic strengths.
                    </div>
                    <p className="text-xs text-blue-200/80 mt-0.5">
                      Teach subjects you excel in while getting help where you
                      need it.
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3.5">
                  <div className="w-6 h-6 rounded-lg bg-indigo-500/25 border border-indigo-300/30 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5 text-indigo-200" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Learn together and grow together.
                    </div>
                    <p className="text-xs text-blue-200/80 mt-0.5">
                      Schedule online or in-person study sessions and track peer
                      reviews.
                    </p>
                  </div>
                </li>
              </ul>
            </div>

            {/* Bottom Auth Mode Transparency Box */}
            <div className="mt-10 pt-6 border-t border-white/15">
              <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">
                    {isSupabaseConnected
                      ? 'Supabase Auth & RLS Active'
                      : 'Local Hackathon Demo Mode'}
                  </span>
                  <button
                    type="button"
                    onClick={onOpenSetupGuide}
                    className="text-[11px] font-medium text-blue-200 underline hover:text-white cursor-pointer"
                  >
                    Security & RLS Checklist
                  </button>
                </div>
                <p className="text-[11px] text-blue-100/85 mt-1 leading-relaxed">
                  {isSupabaseConnected
                    ? 'Authenticated via PKCE flow with PostgreSQL Row Level Security and private email protection.'
                    : 'Supabase credentials are not configured in .env yet. Demo Mode allows testing UI flows locally, but real server-side authentication and RLS require connecting Supabase.'}
                </p>
              </div>
            </div>
          </div>

          {/* =============================================================== */}
          {/* RIGHT SIDE: Login / Sign Up / Verify / Password Recovery Card   */}
          {/* =============================================================== */}
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center bg-white">
            {/* Top Segmented Mode Switcher (Login vs Sign Up) */}
            {(mode === 'login' || mode === 'signup') && (
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl mb-6 max-w-xs">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sign Up
                </button>
              </div>
            )}

            {/* Error Alert Banner */}
            {errorMsg && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-800"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div className="leading-relaxed font-medium">{errorMsg}</div>
              </div>
            )}

            {/* Success / Info Alert Banner */}
            {successMsg && (
              <div
                role="status"
                className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-900"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="leading-relaxed font-medium">{successMsg}</div>
              </div>
            )}

            {/* ============================================================= */}
            {/* 1. LOGIN VIEW                                                 */}
            {/* ============================================================= */}
            {mode === 'login' && (
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                  Welcome back!
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Sign in to continue your learning journey.
                </p>

                <form
                  onSubmit={handleLoginSubmit}
                  noValidate
                  className="mt-6 space-y-4"
                >
                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="aarav.sharma@college.edu"
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full rounded-xl border border-slate-300 pl-4 pr-11 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? 'Hide password' : 'Show password'
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>Remember me</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-semibold text-blue-600 hover:text-purple-700 hover:underline transition-colors cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60 rounded-xl shadow-sm transition-all cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Signing in...</span>
                      </>
                    ) : (
                      <>
                        <LogIn className="w-4 h-4" />
                        <span>Login</span>
                      </>
                    )}
                  </button>
                </form>

                {/* Demo Preset Shortcut */}
                <div className="mt-6 pt-5 border-t border-slate-100">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
                    <div className="text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">
                        Hackathon Preview Mode:
                      </span>{' '}
                      Explore with sample CSE student profiles (not production
                      auth).
                    </div>
                    <button
                      type="button"
                      onClick={enterDemoMode}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Demo Login (Aarav)</span>
                    </button>
                  </div>
                </div>

                <p className="mt-6 text-center text-xs text-slate-600">
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="font-semibold text-blue-600 hover:text-purple-700 underline underline-offset-4 cursor-pointer"
                  >
                    Sign Up
                  </button>
                </p>
              </div>
            )}

            {/* ============================================================= */}
            {/* 2. SIGN UP VIEW                                               */}
            {/* ============================================================= */}
            {mode === 'signup' && (
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                  Create your student account
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Join Peer Study to match with classmates who complement your
                  academic skills. Your email address is kept private from other
                  students.
                </p>

                <form
                  onSubmit={handleSignUpSubmit}
                  noValidate
                  className="mt-5 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="signup-name"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Full Name *
                      </label>
                      <input
                        id="signup-name"
                        type="text"
                        required
                        maxLength={80}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g., Priya Patel"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="signup-email"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Email Address (Private) *
                      </label>
                      <input
                        id="signup-email"
                        type="email"
                        required
                        maxLength={254}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="priya.patel@college.edu"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="signup-password"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Password (8+ chars, letter & number) *
                      </label>
                      <div className="relative">
                        <input
                          id="signup-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={8}
                          maxLength={128}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Min. 8 characters"
                          className="w-full rounded-xl border border-slate-300 pl-3.5 pr-10 py-2 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={
                            showPassword ? 'Hide password' : 'Show password'
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="signup-confirm-password"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Confirm Password *
                      </label>
                      <div className="relative">
                        <input
                          id="signup-confirm-password"
                          type={showConfirmPassword ? 'text' : 'password'}
                          required
                          minLength={8}
                          maxLength={128}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          className="w-full rounded-xl border border-slate-300 pl-3.5 pr-10 py-2 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowConfirmPassword((prev) => !prev)
                          }
                          aria-label={
                            showConfirmPassword
                              ? 'Hide confirm password'
                              : 'Show confirm password'
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="signup-college"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        College Name *
                      </label>
                      <input
                        id="signup-college"
                        type="text"
                        required
                        maxLength={120}
                        value={college}
                        onChange={(e) => setCollege(e.target.value)}
                        placeholder="e.g., National Institute of Technology"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="signup-department"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Department *
                      </label>
                      <select
                        id="signup-department"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      >
                        {DEPARTMENTS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="signup-year"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Year of Study *
                      </label>
                      <select
                        id="signup-year"
                        value={academicYear}
                        onChange={(e) =>
                          setAcademicYear(e.target.value as AcademicYear)
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      >
                        {ACADEMIC_YEARS.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Optional Subject Customization Accordion */}
                  <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/60">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Academic Strengths & Learning Needs ({strongSubjects.length}{' '}
                        strong · {learningNeeds.length} learning)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setShowSubjectCustomize((prev) => !prev)
                        }
                        className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                      >
                        {showSubjectCustomize ? 'Hide Subjects' : 'Customize'}
                      </button>
                    </div>

                    {showSubjectCustomize && (
                      <div className="mt-3 pt-3 border-t border-slate-200 space-y-3">
                        <div>
                          <div className="text-[11px] font-semibold text-emerald-800 mb-1">
                            Strong Subjects (Can Teach):
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {STANDARD_SUBJECTS.slice(0, 8).map((subj) => {
                              const active = strongSubjects.includes(subj);
                              return (
                                <button
                                  key={subj}
                                  type="button"
                                  onClick={() => toggleStrong(subj)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-emerald-50 border-[#16A34A] text-[#16A34A] font-semibold'
                                      : 'bg-white border-slate-200 text-slate-600'
                                  }`}
                                >
                                  {active && <Check className="w-3 h-3" />}
                                  <span>{subj}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <div className="text-[11px] font-semibold text-purple-900 mb-1">
                            Subjects Needing Help (Want to Learn):
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {STANDARD_SUBJECTS.slice(0, 8).map((subj) => {
                              const active = learningNeeds.includes(subj);
                              return (
                                <button
                                  key={subj}
                                  type="button"
                                  onClick={() => toggleNeed(subj)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-purple-50 border-purple-600 text-purple-700 font-semibold'
                                      : 'bg-white border-slate-200 text-slate-600'
                                  }`}
                                >
                                  {active && <Check className="w-3 h-3" />}
                                  <span>{subj}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:opacity-60 rounded-xl shadow-sm transition-all cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Creating Account...</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        <span>Create Account</span>
                      </>
                    )}
                  </button>
                </form>

                <p className="mt-5 text-center text-xs text-slate-600">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-semibold text-blue-600 hover:text-purple-700 underline underline-offset-4 cursor-pointer"
                  >
                    Login
                  </button>
                </p>
              </div>
            )}

            {/* ============================================================= */}
            {/* 3. EMAIL VERIFICATION VIEW                                    */}
            {/* ============================================================= */}
            {mode === 'verify_email' && (
              <div className="space-y-4">
                <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <MailCheck className="w-6 h-6" />
                </div>
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  Verify your email address
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  We sent a confirmation link to{' '}
                  <strong className="text-slate-900">{email}</strong>. Click the
                  verification link in your inbox to activate your Peer Study
                  account and sign in.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleResendVerification}
                    className="px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl transition-colors cursor-pointer"
                  >
                    {submitting
                      ? 'Resending...'
                      : 'Resend Verification Email'}
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                  >
                    Return to Login
                  </button>
                </div>
              </div>
            )}

            {/* ============================================================= */}
            {/* 4. FORGOT PASSWORD VIEW                                       */}
            {/* ============================================================= */}
            {mode === 'forgot' && (
              <div>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-purple-700 mb-4 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Login</span>
                </button>

                <h2 className="font-display text-2xl font-bold text-slate-900">
                  Reset your password
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Enter your college email address and we&apos;ll send a secure
                  password recovery link.
                </p>

                <form
                  onSubmit={handleForgotSubmit}
                  noValidate
                  className="mt-6 space-y-4"
                >
                  <div>
                    <label
                      htmlFor="forgot-email"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="forgot-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@college.edu"
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60 rounded-xl shadow-sm transition-all cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Processing...</span>
                      </>
                    ) : (
                      <>
                        <KeyRound className="w-4 h-4" />
                        <span>Send Reset Instructions</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}

            {/* ============================================================= */}
            {/* 5. UPDATE RECOVERED PASSWORD VIEW                             */}
            {/* ============================================================= */}
            {mode === 'update_password' && (
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  Set your new password
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Choose a strong password (at least 8 characters with a letter
                  and a number).
                </p>

                <form
                  onSubmit={handleUpdateRecoveredPassword}
                  noValidate
                  className="mt-6 space-y-4"
                >
                  <div>
                    <label
                      htmlFor="new-password"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      New Password *
                    </label>
                    <input
                      id="new-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="New strong password"
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="confirm-new-password"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Confirm New Password *
                    </label>
                    <input
                      id="confirm-new-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60 rounded-xl shadow-sm transition-all cursor-pointer"
                  >
                    {submitting ? 'Updating...' : 'Save New Password'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="py-4 px-6 text-center text-xs text-slate-400">
        Peer Study — Peer Study Group Finder · Learn Together. Grow Together.
      </footer>
    </div>
  );
};
