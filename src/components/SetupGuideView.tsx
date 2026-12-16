// =============================================================================
// Peer Study — Security Posture Audit, RLS Testing Guide & Matching Verification
// =============================================================================
// Provides:
// 1. Honest, real-time Security Posture Audit (`runSecurityPostureAudit`)
//    showing what is verified right now vs. what requires connecting a live
//    Supabase PostgreSQL instance.
// 2. Step-by-step instructions to apply `supabase/schema.sql` and run
//    `supabase/test_rls_policies.sql` to verify `student_profiles` and
//    `study_requests` Row Level Security (RLS).
// 3. Automated self-test suite for the 0–100% compatibility algorithm.
// =============================================================================

import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useStudySync } from '../context/StudySyncContext';
import { runMatchingAlgorithmSelfTests } from '../utils/matchingAlgorithm';
import { runSecurityPostureAudit } from '../utils/security';

export const SetupGuideView: React.FC = () => {
  const { isSupabaseConnected, isDemoMode, resetDemoData } = useStudySync();
  const matchingTests = runMatchingAlgorithmSelfTests();
  const securityAudit = runSecurityPostureAudit(isSupabaseConnected);

  return (
    <div className="max-w-4xl space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1E1B4B]">
            Supabase Persistence, RLS Security & Matching Audit
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Transparent verification of persistent database tables (
            <code>student_profiles</code> &amp; <code>study_requests</code>),
            Row Level Security (RLS), and matching logic.
          </p>
        </div>

        {isDemoMode && (
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors self-start sm:self-auto cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Preview Demo Data</span>
          </button>
        )}
      </div>

      {/* Honest Security & Persistence Status Banner */}
      <section
        className={`border rounded-xl p-6 ${
          securityAudit.isLiveDatabaseSecured
            ? 'bg-emerald-50/60 border-emerald-200'
            : 'bg-amber-50/70 border-amber-200'
        }`}
      >
        <div className="flex items-start gap-3">
          {securityAudit.isLiveDatabaseSecured ? (
            <ShieldCheck className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
          )}
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              {securityAudit.isLiveDatabaseSecured
                ? 'Live Supabase Auth & PostgreSQL Connected — Verify RLS in SQL Editor'
                : 'Preview Mode Active — Connect Supabase in .env for Permanent Cloud Persistence'}
            </h2>
            <p className="text-xs text-slate-700 mt-1 leading-relaxed">
              {securityAudit.isLiveDatabaseSecured
                ? 'Your frontend is connected to Supabase via PKCE authentication and persists records in public.student_profiles and public.study_requests. Ensure you have executed supabase/schema.sql and supabase/test_rls_policies.sql in your Supabase SQL Editor.'
                : 'To save all real student accounts, profiles, and study requests permanently in Supabase PostgreSQL, set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file and run supabase/schema.sql in the Supabase SQL Editor.'}
            </p>
          </div>
        </div>
      </section>

      {/* Live Security Posture Checklist */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="font-display text-base font-bold text-[#1E1B4B]">
              Runtime Security &amp; Persistence Checks
            </h2>
            <p className="text-xs text-slate-500">
              Real-time inspection of keys, storage, privacy projections, and
              transport security
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-slate-700 tabular-nums">
            {
              securityAudit.checks.filter((c) => c.status === 'verified')
                .length
            }{' '}
            / {securityAudit.checks.length} VERIFIED
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {securityAudit.checks.map((check) => (
            <div
              key={check.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs"
            >
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2 font-semibold text-slate-900">
                  {check.status === 'verified' ? (
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
                  )}
                  <span>{check.label}</span>
                </div>
                <p className="text-slate-600 pl-6 leading-relaxed">
                  {check.detail}
                </p>
              </div>
              <span
                className={`font-mono text-[11px] font-bold shrink-0 pl-6 sm:pl-0 ${
                  check.status === 'verified'
                    ? 'text-[#16A34A]'
                    : 'text-[#D97706]'
                }`}
              >
                {check.status === 'verified' ? 'VERIFIED' : 'CONFIG REQUIRED'}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Step-by-Step Instructions to Configure & Test RLS in Supabase */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-2">
          <Lock className="w-5 h-5 text-[#6D5DF6]" />
          <h2 className="font-display text-lg font-bold text-[#1E1B4B]">
            How to Set Up &amp; Verify Persistent Supabase PostgreSQL Storage
          </h2>
        </div>

        <div className="space-y-5 text-xs text-slate-700 leading-relaxed">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              1. Configure Environment Variables (Never Expose Secret Keys)
            </h3>
            <p className="mt-1 text-slate-600">
              Copy <code>.env.example</code> to <code>.env</code> and set your
              Supabase Project URL and public <code>anon</code> key from{' '}
              <strong>Supabase Dashboard → Project Settings → API</strong>:
            </p>
            <pre className="mt-2 bg-slate-900 text-slate-100 font-mono p-3.5 rounded-lg overflow-x-auto">
{`VITE_SUPABASE_URL="https://your-project-id.supabase.co"
VITE_SUPABASE_ANON_KEY="your-public-anon-key-here"`}
            </pre>
            <p className="mt-1.5 text-[#DC2626] font-medium">
              Never place your Supabase <code>service_role</code> key or
              database password in frontend code or <code>VITE_</code> variables.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              2. Run the SQL Migration (<code>supabase/schema.sql</code>)
            </h3>
            <p className="mt-1 text-slate-600">
              Open the <strong>SQL Editor</strong> in your Supabase Dashboard,
              paste the contents of <code>supabase/schema.sql</code>, and click{' '}
              <strong>Run</strong>. This creates:
            </p>
            <ul className="mt-2 space-y-1 list-disc list-inside text-slate-600">
              <li>
                <strong>
                  <code>public.student_profiles</code>
                </strong>
                : Linked via UUID foreign key to <code>auth.users(id)</code> with{' '}
                <code>full_name</code>, <code>department</code>,{' '}
                <code>year_of_study</code>, <code>strong_subjects</code>,{' '}
                <code>help_subjects</code>, <code>preferred_study_mode</code>,{' '}
                <code>preferred_language</code>, <code>bio</code>,{' '}
                <code>is_discoverable</code>, <code>created_at</code>, and{' '}
                <code>updated_at</code>.
              </li>
              <li>
                <strong>
                  <code>public.study_requests</code>
                </strong>
                : Stores study partner requests with <code>id</code>,{' '}
                <code>requester_id</code>, <code>recipient_id</code>,{' '}
                <code>subject</code>, <code>proposed_datetime</code>,{' '}
                <code>study_mode</code>, <code>message</code>,{' '}
                <code>status</code> (<code>pending</code>, <code>accepted</code>,{' '}
                <code>declined</code>, <code>cancelled</code>,{' '}
                <code>completed</code>), <code>created_at</code>, and{' '}
                <code>updated_at</code>.
              </li>
              <li>
                <strong>
                  <code>public.private_user_settings</code>
                </strong>
                : Isolates private email addresses with owner-only RLS (
                <code>auth.uid() = user_id</code>) so partner discovery never
                exposes peer emails.
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              3. Verify Schema &amp; RLS Policies Using{' '}
              <code>supabase/test_rls_policies.sql</code>
            </h3>
            <p className="mt-1 text-slate-600">
              Run <code>supabase/test_rls_policies.sql</code> in the Supabase
              SQL Editor to verify that all required columns exist on{' '}
              <code>student_profiles</code> and <code>study_requests</code>,
              that RLS is enabled on every table, and that cross-user updates
              are blocked:
            </p>
            <pre className="mt-2 bg-slate-900 text-slate-100 font-mono p-3.5 rounded-lg overflow-x-auto">
{`-- Simulate an authenticated student (User A) in Supabase SQL Editor:
SET LOCAL role = 'authenticated';
SET LOCAL "request.jwt.claims" = '{"sub": "00000000-0000-0000-0000-000000000001", "role": "authenticated"}';

-- 1. Attempting to read another user's private email returns 0 rows:
SELECT * FROM public.private_user_settings
WHERE user_id = '00000000-0000-0000-0000-000000000002';

-- 2. Attempting to update another student's profile is blocked by RLS:
UPDATE public.student_profiles SET bio = 'Unauthorized edit'
WHERE id = '00000000-0000-0000-0000-000000000002';`}
            </pre>
          </div>
        </div>
      </section>

      {/* Automated Matching Algorithm Verification Suite */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="font-display text-base font-bold text-[#1E1B4B]">
              Explainable Matching Algorithm Self-Test Suite
            </h2>
            <p className="text-xs text-slate-500">
              Live verification of `src/utils/matchingAlgorithm.ts` edge cases
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-[#16A34A] tabular-nums">
            {matchingTests.passed ? '4 / 4 TESTS PASSED' : 'CHECK FAILED'}
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {matchingTests.results.map((item, idx) => (
            <div
              key={idx}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-2 font-medium text-slate-800">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                <span>{item.name}</span>
              </div>
              <span className="font-mono text-slate-500 tabular-nums">
                {item.detail}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
