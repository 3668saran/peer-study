// =============================================================================
// Peer Study — Landing Page Component
// =============================================================================
// Introduces the problem, how the reciprocal matching algorithm works, key
// student benefits, and clear CTAs to Get Started or explore the Setup Guide.
// =============================================================================

import React from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Database,
  Scale,
  ShieldCheck,
  Users,
} from 'lucide-react';

interface LandingPageProps {
  onGetStarted: () => void;
  onEnterDemo: () => void;
  onOpenSetupGuide: () => void;
  isSupabaseConnected: boolean;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onGetStarted,
  onEnterDemo,
  onOpenSetupGuide,
  isSupabaseConnected,
}) => {
  return (
    <div className="min-h-screen bg-[#F9FAFC] text-[#0F172A] flex flex-col">
      {/* Top Bar Contract: Zone 1 Brand | Zone 2 Nav Links | Zone 3 Primary Action */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-8 px-6 py-4">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-[#1E1B4B] whitespace-nowrap shrink-0"
          >
            Peer Study
          </a>

          {/* Zone 2: 4 concise single-line text links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a
              href="#how-it-works"
              className="hover:text-[#1E1B4B] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#matching-formula"
              className="hover:text-[#1E1B4B] transition-colors whitespace-nowrap shrink-0"
            >
              Matching Formula
            </a>
            <a
              href="#benefits"
              className="hover:text-[#1E1B4B] transition-colors whitespace-nowrap shrink-0"
            >
              Benefits
            </a>
            <button
              type="button"
              onClick={onOpenSetupGuide}
              className="hover:text-[#1E1B4B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Supabase Guide
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onGetStarted}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main id="top" className="flex-1">
        <section className="max-w-7xl mx-auto px-6 pt-16 pb-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            {/* Left Column: Headline, Tagline, Value Prop, Actions */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#4F46E5] tracking-wide mb-3">
                Peer Study · Learn together. Grow together.
              </p>
              <h1
                className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-bold text-[#1E1B4B] tracking-tight leading-[1.12] max-w-2xl"
                style={{ textWrap: 'balance' }}
              >
                Peer Study — Find Your Study Partner
              </h1>
              <p className="mt-6 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Every student has different academic strengths and blind spots.
                Peer Study connects college peers whose strong subjects directly
                match your learning needs—and vice versa—so every study session
                is a two-way exchange.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] rounded-xl shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onEnterDemo}
                  className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold text-[#1E1B4B] bg-[#F3F0FF] hover:bg-[#E8E2FF] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Try Interactive Demo Workspace</span>
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span>Explainable 0–100 Compatibility Score</span>
                <span aria-hidden="true">·</span>
                <span>Reciprocal Skill Matching</span>
                <span aria-hidden="true">·</span>
                <span>
                  {isSupabaseConnected
                    ? 'Supabase PostgreSQL Connected'
                    : 'Supabase Auth & RLS Ready'}
                </span>
              </div>
            </div>

            {/* Right Column: Live Visual Preview of a Reciprocal Match Card */}
            <div className="lg:col-span-5 flex flex-col justify-center">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div>
                    <div className="text-xs text-slate-500">
                      Example Reciprocal Partnership
                    </div>
                    <h2 className="font-display text-lg font-bold text-[#1E1B4B] mt-0.5">
                      Aarav Sharma ↔ Diya Nair
                    </h2>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-2xl font-bold text-[#16A34A] tabular-nums">
                      100%
                    </div>
                    <div className="text-[11px] text-slate-500">
                      2-Way Match
                    </div>
                  </div>
                </div>

                <div className="py-5 space-y-4 text-sm">
                  <div className="bg-[#F3F0FF]/70 rounded-xl p-4">
                    <div className="text-xs font-semibold text-[#1E1B4B] mb-1">
                      Direction 1 · Aarav teaches Diya
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      Aarav is strong in{' '}
                      <strong className="text-[#4F46E5]">
                        Python Programming
                      </strong>{' '}
                      &{' '}
                      <strong className="text-[#4F46E5]">
                        Web Development (React/JS)
                      </strong>
                      , which are on Diya’s learning needs list.
                    </p>
                  </div>

                  <div className="bg-emerald-50/70 rounded-xl p-4">
                    <div className="text-xs font-semibold text-emerald-950 mb-1">
                      Direction 2 · Diya teaches Aarav
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      Diya is strong in{' '}
                      <strong className="text-[#16A34A]">
                        Data Structures & Algorithms
                      </strong>{' '}
                      &{' '}
                      <strong className="text-[#16A34A]">C Programming</strong>,
                      which are on Aarav’s learning needs list.
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Evening (6 PM – 10 PM) · Hybrid</span>
                  <span className="font-mono text-[#1E1B4B] font-semibold tabular-nums">
                    35 + 35 + 15 + 15 = 100 pts
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Metric / Mechanism Strip */}
          <div className="mt-16 pt-10 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="font-mono text-2xl font-bold text-[#1E1B4B] tabular-nums">
                0–100 pts
              </div>
              <div className="text-sm font-semibold text-slate-900 mt-1">
                Normalized Match Score
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Deterministic formula evaluating bidirectional subject overlap
                and schedule alignment.
              </p>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold text-[#1E1B4B] tabular-nums">
                2 Directions
              </div>
              <div className="text-sm font-semibold text-slate-900 mt-1">
                Reciprocal Peer Teaching
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Rewards matches where Student A teaches Student B and Student B
                teaches Student A.
              </p>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold text-[#1E1B4B] tabular-nums">
                6 Tables + RLS
              </div>
              <div className="text-sm font-semibold text-slate-900 mt-1">
                Supabase PostgreSQL Schema
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Row-Level Security ensures students only modify their own
                profiles, requests, and sessions.
              </p>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold text-[#1E1B4B] tabular-nums">
                100% Verified
              </div>
              <div className="text-sm font-semibold text-slate-900 mt-1">
                Completed-Session Reviews
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Ratings and feedback are unlocked strictly after a study session
                is marked completed.
              </p>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section
          id="how-it-works"
          className="bg-white border-y border-slate-200 py-20"
        >
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#4F46E5]">
                Step-by-Step Workflow
              </p>
              <h2
                className="font-display text-2xl sm:text-3xl font-bold text-[#1E1B4B] mt-2"
                style={{ textWrap: 'balance' }}
              >
                How Peer Study turns individual study struggles into collaborative
                momentum
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-4 gap-8">
              <div>
                <div className="font-mono text-sm font-bold text-[#6D5DF6] tabular-nums">
                  01. Profile & Subjects
                </div>
                <h3 className="text-base font-semibold text-slate-900 mt-2">
                  List your strengths & needs
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Select the subjects you feel confident explaining and the
                  subjects where you want peer support, plus your preferred
                  study hours and mode.
                </p>
              </div>

              <div>
                <div className="font-mono text-sm font-bold text-[#6D5DF6] tabular-nums">
                  02. Explainable Matching
                </div>
                <h3 className="text-base font-semibold text-slate-900 mt-2">
                  See why every peer matches
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Our rule-based scoring engine compares your subjects against
                  eligible peers and explains the exact teaching and learning
                  overlap on every card.
                </p>
              </div>

              <div>
                <div className="font-mono text-sm font-bold text-[#6D5DF6] tabular-nums">
                  03. Connect & Schedule
                </div>
                <h3 className="text-base font-semibold text-slate-900 mt-2">
                  Send requests & plan sessions
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Send a study partner request. Once accepted, propose a study
                  session with a specific subject, date/time, mode, and meeting
                  location or link.
                </p>
              </div>

              <div>
                <div className="font-mono text-sm font-bold text-[#6D5DF6] tabular-nums">
                  04. Complete & Review
                </div>
                <h3 className="text-base font-semibold text-slate-900 mt-2">
                  Build peer accountability
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  After finishing a study session, mark it completed and leave a
                  1–5 star rating and constructive review for your study
                  partner.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Transparent Matching Formula Section */}
        <section id="matching-formula" className="max-w-7xl mx-auto px-6 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold text-[#4F46E5]">
                Rule-Based & Transparent (No Black-Box Hype)
              </p>
              <h2
                className="font-display text-2xl sm:text-3xl font-bold text-[#1E1B4B] mt-2"
                style={{ textWrap: 'balance' }}
              >
                An explainable 100-point compatibility formula
              </h2>
              <p className="mt-4 text-sm text-slate-600 leading-relaxed">
                We don’t hide behind vague buzzwords. Peer Study uses a clear,
                deterministic mathematical formula that safely handles empty
                subject lists, prevents self-matching, and prioritizes
                reciprocal learning partnerships.
              </p>
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      1. Outgoing Teaching Overlap (Student A Strengths ∩ Student B Needs)
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Rewards how well you can help the other student with their
                      requested subjects.
                    </p>
                  </div>
                  <span className="font-mono text-sm font-bold text-[#1E1B4B] tabular-nums shrink-0">
                    Up to 35 pts
                  </span>
                </div>

                <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      2. Incoming Learning Overlap (Student B Strengths ∩ Student A Needs)
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Rewards how well the other student can teach the subjects
                      you want to learn.
                    </p>
                  </div>
                  <span className="font-mono text-sm font-bold text-[#1E1B4B] tabular-nums shrink-0">
                    Up to 35 pts
                  </span>
                </div>

                <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      3. Reciprocal Exchange Synergy Bonus
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Awarded when BOTH directions have at least 1 matching
                      subject, creating a true two-way trade.
                    </p>
                  </div>
                  <span className="font-mono text-sm font-bold text-[#16A34A] tabular-nums shrink-0">
                    +15 pts
                  </span>
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      4. Schedule, Mode & Department Alignment
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      +8 pts for matching study time window, +5 pts for
                      compatible mode (Online/In-Person/Hybrid), +2 pts for
                      shared department.
                    </p>
                  </div>
                  <span className="font-mono text-sm font-bold text-[#1E1B4B] tabular-nums shrink-0">
                    Up to 15 pts
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section
          id="benefits"
          className="bg-[#1E1B4B] text-white py-20"
        >
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#C4B5FD] tracking-wide">
                Built for College Students
              </p>
              <h2
                className="font-display text-2xl sm:text-3xl font-bold mt-2 tracking-wide"
                style={{ textWrap: 'balance' }}
              >
                Why peer study partnerships outperform studying alone
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                <Scale className="w-6 h-6 text-[#C4B5FD] mb-4" />
                <h3 className="text-lg font-semibold tracking-wide">
                  Balanced Give-and-Take
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  Nobody feels like a burden when you’re trading help in Python
                  or React for help in Calculus or C pointers.
                </p>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                <BookOpenCheck className="w-6 h-6 text-[#C4B5FD] mb-4" />
                <h3 className="text-lg font-semibold tracking-wide">
                  Active Recall by Teaching
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  Explaining a concept to a peer is the fastest way to lock in
                  your own understanding before midterms and finals.
                </p>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                <ShieldCheck className="w-6 h-6 text-[#C4B5FD] mb-4" />
                <h3 className="text-lg font-semibold tracking-wide">
                  Structured Sessions & Feedback
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  Clear session proposals, duplicate-request protection, and
                  post-session feedback keep study groups focused and reliable.
                </p>
              </div>
            </div>

            <div className="mt-12 pt-10 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div>
                <h3 className="font-display text-xl font-bold tracking-wide">
                  Ready to find your ideal study partner?
                </h3>
                <p className="text-sm text-slate-300 mt-1">
                  Sign in with Supabase Auth or explore the interactive demo
                  workspace right away.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="px-5 py-3 text-xs font-semibold text-[#1E1B4B] bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Create Student Profile
                </button>
                <button
                  type="button"
                  onClick={onEnterDemo}
                  className="px-5 py-3 text-xs font-semibold text-white border border-white/25 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Launch Interactive Demo
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <span className="font-semibold text-slate-800">Peer Study</span> ·
            Learn together. Grow together.
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={onOpenSetupGuide}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Matching Formula & Overview
            </button>
            <button
              type="button"
              onClick={onEnterDemo}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Student Dashboard
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
