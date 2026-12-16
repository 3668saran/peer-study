// =============================================================================
// Peer Study — 'Getting Started' Onboarding Modal
// =============================================================================
// Interactive 3-step onboarding walkthrough that teaches new students how the
// reciprocal peer-matching system works:
// Step 1: Set Strong Subjects & Learning Needs (How the 2-way overlap works)
// Step 2: Understand the 0–100% Explainable Match Score
// Step 3: Send Requests, Schedule Study Sessions & Leave Verified Reviews
// =============================================================================

import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BookOpenCheck,
  CalendarPlus,
  Check,
  Compass,
  Scale,
  UserCircle,
  X,
} from 'lucide-react';
import { StudentProfile } from '../types';

interface OnboardingModalProps {
  isOpen: boolean;
  currentUser: StudentProfile | null;
  onClose: () => void;
  onGoToProfile: () => void;
  onGoToDiscover: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  currentUser,
  onClose,
  onGoToProfile,
  onGoToDiscover,
}) => {
  const [step, setStep] = useState<number>(0);

  // Reset to Step 1 whenever opened
  useEffect(() => {
    if (isOpen) {
      setStep(0);
    }
  }, [isOpen]);

  // Close on Escape key for accessibility
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalSteps = 3;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full overflow-hidden shadow-xl">
        {/* Top Modal Header */}
        <div className="bg-[#1E1B4B] text-white px-6 py-5 flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-[#C4B5FD] tracking-wide">
              Getting Started with Peer Study · Step {step + 1} of {totalSteps}
            </div>
            <h2
              id="onboarding-modal-title"
              className="font-display text-xl sm:text-2xl font-bold mt-1 tracking-wide"
            >
              {step === 0 && '1. Define Your Two-Way Subject Exchange'}
              {step === 1 && '2. How Your 0–100% Match Score Works'}
              {step === 2 && '3. Connect, Schedule & Review Sessions'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Getting Started modal"
            className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress Indicator Bar */}
        <div className="grid grid-cols-3 bg-slate-100 h-1.5">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className={`transition-colors ${
                idx <= step ? 'bg-[#6D5DF6]' : 'bg-transparent'
              }`}
            />
          ))}
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {step === 0 && (
            <div className="space-y-5">
              <p className="text-sm text-slate-600 leading-relaxed">
                Welcome{currentUser ? `, ${currentUser.full_name.split(' ')[0]}` : ''}!{' '}
                <strong className="text-slate-900">Peer Study</strong> matches
                you with students so both of you can teach what you know best
                and learn what you find challenging.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="border border-slate-200 rounded-xl p-4 bg-emerald-50/40">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#16A34A]">
                    <BookOpenCheck className="w-4 h-4 shrink-0" />
                    <span>Your Strong Subjects (Can Teach)</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    Pick subjects you can comfortably explain to a classmate
                    (e.g., Python, Discrete Math, or React).
                  </p>
                  {currentUser && currentUser.strong_subjects.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-emerald-200/60 text-[11px] text-slate-700">
                      <span className="font-semibold text-slate-900">
                        Currently set:
                      </span>{' '}
                      {currentUser.strong_subjects.join(' · ')}
                    </div>
                  )}
                </div>

                <div className="border border-slate-200 rounded-xl p-4 bg-[#F3F0FF]/50">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#4F46E5]">
                    <ArrowLeftRight className="w-4 h-4 shrink-0" />
                    <span>Subjects Needing Help (Want to Learn)</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    Pick subjects where you want a study partner’s guidance
                    (e.g., Data Structures, C Pointers, or Calculus).
                  </p>
                  {currentUser && currentUser.learning_needs.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-[#6D5DF6]/20 text-[11px] text-slate-700">
                      <span className="font-semibold text-slate-900">
                        Currently set:
                      </span>{' '}
                      {currentUser.learning_needs.join(' · ')}
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-slate-600">
                  <strong className="text-slate-900">Tip:</strong> A subject
                  cannot be in both lists at the same time—toggling a subject in
                  one list automatically removes it from the other.
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToProfile();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1E1B4B] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserCircle className="w-3.5 h-3.5 text-[#6D5DF6]" />
                  <span>Customize My Subjects</span>
                </button>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <p className="text-sm text-slate-600 leading-relaxed">
                Every student card displays a transparent{' '}
                <strong className="text-slate-900">0–100% Compatibility Score</strong>{' '}
                along with plain-English reasons explaining why that peer was
                recommended for you:
              </p>

              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                <div className="p-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      Outgoing Teaching Match (Your Strengths ∩ Their Needs)
                    </div>
                    <div className="text-xs text-slate-500">
                      Subjects you can teach them highlighted in indigo
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#1E1B4B] tabular-nums shrink-0">
                    Up to 35 pts
                  </span>
                </div>

                <div className="p-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      Incoming Learning Match (Their Strengths ∩ Your Needs)
                    </div>
                    <div className="text-xs text-slate-500">
                      Subjects they can teach you highlighted in green
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#1E1B4B] tabular-nums shrink-0">
                    Up to 35 pts
                  </span>
                </div>

                <div className="p-3.5 flex items-center justify-between gap-4 bg-emerald-50/40">
                  <div>
                    <div className="text-xs font-semibold text-[#16A34A]">
                      2-Way Reciprocal Exchange Bonus
                    </div>
                    <div className="text-xs text-slate-600">
                      Unlocked when BOTH of you can teach each other at least 1
                      subject
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#16A34A] tabular-nums shrink-0">
                    +15 pts
                  </span>
                </div>

                <div className="p-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      Study Time, Learning Mode & Department Alignment
                    </div>
                    <div className="text-xs text-slate-500">
                      Shared time window (+8), Online/In-Person/Hybrid (+5),
                      Department (+2)
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#1E1B4B] tabular-nums shrink-0">
                    Up to 15 pts
                  </span>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <p className="text-sm text-slate-600 leading-relaxed">
                Once you spot a high-scoring peer in{' '}
                <strong className="text-slate-900">Discover Partners</strong>,
                turning a match into an active study partnership takes three
                simple steps:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="border border-slate-200 rounded-xl p-4">
                  <div className="font-mono text-xs font-bold text-[#6D5DF6] tabular-nums">
                    STEP 01
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 mt-1">
                    Send Study Request
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Click “Send Study Request” on any partner card and include
                    an optional note about what topics to swap.
                  </p>
                </div>

                <div className="border border-slate-200 rounded-xl p-4">
                  <div className="font-mono text-xs font-bold text-[#6D5DF6] tabular-nums">
                    STEP 02
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 mt-1">
                    Propose a Session
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    With an accepted partner, schedule an Online or In-Person
                    session with date, duration, and meeting details.
                  </p>
                </div>

                <div className="border border-slate-200 rounded-xl p-4">
                  <div className="font-mono text-xs font-bold text-[#6D5DF6] tabular-nums">
                    STEP 03
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 mt-1">
                    Complete & Rate
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Mark the session completed after studying together to unlock
                    1–5 star ratings and peer feedback.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Navigation */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {[0, 1, 2].map((idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setStep(idx)}
                className={`px-2.5 py-1 text-xs font-mono font-semibold rounded transition-colors cursor-pointer ${
                  step === idx
                    ? 'bg-[#1E1B4B] text-white'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                0{idx + 1}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Skip Guide
              </button>
            )}

            {step < totalSteps - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Next Step</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToDiscover();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#16A34A] hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Explore Matched Partners</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
