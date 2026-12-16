// =============================================================================
// Peer Study — Reusable Partner Card Component
// =============================================================================
// Displays a student's public academic profile (`student_profiles`),
// strong subjects, help subjects, compatibility score, explainable match reasons,
// and an inline form to send a persistent `study_requests` record with
// subject, proposed_datetime, study_mode, and message.
// =============================================================================

import React, { useState } from 'react';
import {
  ArrowLeftRight,
  CalendarPlus,
  Check,
  Clock,
  Globe,
  MessageSquare,
  Send,
  UserCheck,
} from 'lucide-react';
import { StudyRequestInput } from '../context/StudySyncContext';
import {
  LEARNING_MODES,
  LearningMode,
  MatchBreakdown,
  MatchRequest,
  StudentProfile,
} from '../types';

interface PartnerCardProps {
  partner: StudentProfile;
  match: MatchBreakdown;
  existingRequest?: MatchRequest;
  currentUserId: string;
  onSendRequest: (
    receiverId: string,
    requestDetails?: string | StudyRequestInput
  ) => Promise<void>;
  onScheduleSession?: (partner: StudentProfile) => void;
  onOpenChat?: (partner: StudentProfile) => void;
}

export const PartnerCard: React.FC<PartnerCardProps> = ({
  partner,
  match,
  existingRequest,
  currentUserId,
  onSendRequest,
  onScheduleSession,
  onOpenChat,
}) => {
  const defaultSubject =
    match.theyCanTeachYou[0] ||
    match.youCanTeachThem[0] ||
    partner.strong_subjects[0] ||
    'General Peer Study Exchange';

  const [showRequestForm, setShowRequestForm] = useState(false);
  const [subject, setSubject] = useState(defaultSubject);
  const [studyMode, setStudyMode] = useState<LearningMode>(
    partner.preferred_study_mode || partner.preferred_mode || 'Online'
  );
  const [proposedDateTime, setProposedDateTime] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleConfirmSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSendRequest(partner.id, {
        subject: subject.trim() || defaultSubject,
        study_mode: studyMode,
        proposed_datetime: proposedDateTime ? proposedDateTime : null,
        message: note,
      });
      setShowRequestForm(false);
      setNote('');
    } finally {
      setSubmitting(false);
    }
  };

  const isAccepted = existingRequest?.status === 'accepted';
  const isPending = existingRequest?.status === 'pending';
  const isSentByMe = existingRequest?.sender_id === currentUserId;

  const subjectOptions = Array.from(
    new Set([
      ...match.theyCanTeachYou,
      ...match.youCanTeachThem,
      ...partner.strong_subjects,
      ...partner.learning_needs,
      'General Peer Study Exchange',
    ])
  );

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between transition-colors hover:border-[#6D5DF6]/40">
      <div>
        {/* Header: Name, metadata, and tabular Compatibility Score */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-slate-900 truncate">
              {partner.full_name}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mt-1">
              <span>{partner.department}</span>
              <span aria-hidden="true">·</span>
              <span>{partner.year_of_study || partner.academic_year}</span>
              {partner.college && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{partner.college}</span>
                </>
              )}
              {partner.is_demo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#4F46E5] font-medium">
                    Demo Seed Data
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Compatibility Score */}
          <div className="text-right shrink-0">
            <div
              className={`font-mono text-2xl font-bold tabular-nums ${
                match.score >= 80
                  ? 'text-[#16A34A]'
                  : match.score >= 55
                  ? 'text-[#4F46E5]'
                  : 'text-slate-700'
              }`}
            >
              {match.score}%
            </div>
            <div className="text-[11px] text-slate-500">
              {match.isReciprocal ? '2-Way Match' : 'Compatibility'}
            </div>
          </div>
        </div>

        {/* Bio */}
        {partner.bio && (
          <p className="mt-3 text-sm text-slate-600 leading-relaxed line-clamp-2">
            {partner.bio}
          </p>
        )}

        {/* Hairline Divider */}
        <hr className="my-4 border-slate-100" />

        {/* Subjects Breakdown */}
        <div className="space-y-3 text-sm">
          <div>
            <div className="text-xs font-medium text-slate-500 mb-1">
              Strong Subjects (Can Teach)
            </div>
            {partner.strong_subjects.length > 0 ? (
              <p className="text-slate-800 font-medium leading-snug">
                {partner.strong_subjects.map((subj, idx) => {
                  const isHelpfulToMe = match.theyCanTeachYou.includes(subj);
                  return (
                    <React.Fragment key={subj}>
                      {idx > 0 && (
                        <span
                          className="text-slate-300 mx-1.5"
                          aria-hidden="true"
                        >
                          ·
                        </span>
                      )}
                      <span
                        className={
                          isHelpfulToMe
                            ? 'text-[#16A34A] underline decoration-[#16A34A]/40 underline-offset-4'
                            : 'text-slate-800'
                        }
                      >
                        {subj}
                      </span>
                    </React.Fragment>
                  );
                })}
              </p>
            ) : (
              <p className="text-slate-400 italic text-xs">
                No strong subjects listed yet
              </p>
            )}
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500 mb-1">
              Needs Help With (Wants to Learn)
            </div>
            {partner.learning_needs.length > 0 ? (
              <p className="text-slate-800 font-medium leading-snug">
                {partner.learning_needs.map((subj, idx) => {
                  const canITeach = match.youCanTeachThem.includes(subj);
                  return (
                    <React.Fragment key={subj}>
                      {idx > 0 && (
                        <span
                          className="text-slate-300 mx-1.5"
                          aria-hidden="true"
                        >
                          ·
                        </span>
                      )}
                      <span
                        className={
                          canITeach
                            ? 'text-[#4F46E5] underline decoration-[#4F46E5]/40 underline-offset-4'
                            : 'text-slate-700'
                        }
                      >
                        {subj}
                      </span>
                    </React.Fragment>
                  );
                })}
              </p>
            ) : (
              <p className="text-slate-400 italic text-xs">
                No learning needs listed yet
              </p>
            )}
          </div>
        </div>

        {/* Schedule, Mode & Language Metadata */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>{partner.preferred_study_time}</span>
          <span aria-hidden="true">·</span>
          <span>
            {partner.preferred_study_mode || partner.preferred_mode} Mode
          </span>
          {partner.preferred_language && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Globe className="w-3 h-3 text-slate-400" />
                {partner.preferred_language}
              </span>
            </>
          )}
        </div>

        {/* Explainable Match Reasons */}
        <div className="mt-4 bg-[#F3F0FF]/60 rounded-lg p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1E1B4B] mb-1.5">
            <ArrowLeftRight className="w-3.5 h-3.5 text-[#6D5DF6] shrink-0" />
            <span>Why this partner matches you</span>
          </div>
          <ul className="space-y-1 text-xs text-slate-700">
            {match.reasons.map((reason, idx) => (
              <li key={idx} className="leading-relaxed">
                • {reason}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="mt-5 pt-4 border-t border-slate-100">
        {isAccepted ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16A34A]">
              <UserCheck className="w-4 h-4" />
              Connected Partner
            </span>
            <div className="flex items-center gap-2">
              {onOpenChat && (
                <button
                  type="button"
                  onClick={() => onOpenChat(partner)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Message
                </button>
              )}
              {onScheduleSession && (
                <button
                  type="button"
                  onClick={() => onScheduleSession(partner)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1E1B4B] hover:bg-[#312E81] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  Schedule Session
                </button>
              )}
            </div>
          </div>
        ) : isPending ? (
          <div className="flex items-center justify-between text-xs text-[#D97706] font-medium py-1.5">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              {isSentByMe
                ? 'Study Request Sent (Pending response)'
                : 'Sent you a Study Request (Check Requests tab)'}
            </span>
          </div>
        ) : showRequestForm ? (
          <form onSubmit={handleConfirmSend} className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Focus Subject *
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
              >
                {subjectOptions.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Study Mode
                </label>
                <select
                  value={studyMode}
                  onChange={(e) => setStudyMode(e.target.value as LearningMode)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
                >
                  {LEARNING_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Proposed Time (Optional)
                </label>
                <input
                  type="datetime-local"
                  value={proposedDateTime}
                  onChange={(e) => setProposedDateTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Message (Optional)
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={`Hi ${partner.full_name.split(' ')[0]}, want to swap study sessions on ${subject}?`}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowRequestForm(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                {submitting ? 'Sending...' : 'Confirm & Send'}
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setShowRequestForm(true)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            Send Study Request
          </button>
        )}
      </div>
    </article>
  );
};
