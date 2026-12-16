// =============================================================================
// StudySync — Study Sessions & Completed-Session Ratings View
// =============================================================================
// Features:
// 1. Propose a new study session with any accepted partner (subject, date/time,
//    duration, mode, optional meeting link/room & notes)
// 2. Recipient can Accept or Decline a proposed session
// 3. Participants can mark an accepted session as Completed
// 4. Ratings (1–5 stars) and constructive feedback are strictly unlocked ONLY
//    for completed sessions, with input validation.
// =============================================================================

import React, { useState } from 'react';
import {
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  Star,
  Video,
  X,
} from 'lucide-react';
import { useStudySync } from '../context/StudySyncContext';
import { StudentProfile, StudySession } from '../types';

interface SessionsViewProps {
  preselectedPartner?: StudentProfile | null;
  onClearPreselectedPartner?: () => void;
}

export const SessionsView: React.FC<SessionsViewProps> = ({
  preselectedPartner,
  onClearPreselectedPartner,
}) => {
  const {
    currentUser,
    profiles,
    matchRequests,
    studySessions,
    reviews,
    proposeStudySession,
    updateSessionStatus,
    submitSessionReview,
  } = useStudySync();

  if (!currentUser) return null;

  // Accepted partners eligible for scheduling
  const acceptedPartnerIds = matchRequests
    .filter(
      (r) =>
        r.status === 'accepted' &&
        (r.sender_id === currentUser.id || r.receiver_id === currentUser.id)
    )
    .map((r) =>
      r.sender_id === currentUser.id ? r.receiver_id : r.sender_id
    );

  const acceptedPartners = profiles.filter((p) =>
    acceptedPartnerIds.includes(p.id)
  );

  // Proposal form state
  const [showProposeModal, setShowProposeModal] = useState<boolean>(
    Boolean(preselectedPartner)
  );
  const [partnerId, setPartnerId] = useState<string>(
    preselectedPartner?.id || acceptedPartners[0]?.id || ''
  );
  const [subject, setSubject] = useState<string>('');
  const [scheduledAt, setScheduledAt] = useState<string>(() => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    tomorrow.setMinutes(0, 0, 0);
    return tomorrow.toISOString().slice(0, 16);
  });
  const [durationMinutes, setDurationMinutes] = useState<number>(60);
  const [mode, setMode] = useState<'Online' | 'In-Person'>('Online');
  const [meetingDetails, setMeetingDetails] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // Active review form state (keyed by session ID)
  const [reviewingSessionId, setReviewingSessionId] = useState<string | null>(
    null
  );
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [reviewError, setReviewError] = useState<string | null>(null);

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetPartner = partnerId || acceptedPartners[0]?.id;
    if (!targetPartner) return;

    const res = await proposeStudySession({
      partner_id: targetPartner,
      subject,
      scheduled_at: scheduledAt,
      duration_minutes: durationMinutes,
      mode,
      meeting_details: meetingDetails,
      notes,
    });

    if (res.ok) {
      setSubject('');
      setMeetingDetails('');
      setNotes('');
      setShowProposeModal(false);
      onClearPreselectedPartner?.();
    }
  };

  const handleSubmitReview = async (
    e: React.FormEvent,
    session: StudySession
  ) => {
    e.preventDefault();
    setReviewError(null);

    if (comment.trim().length < 5) {
      setReviewError(
        'Please write at least 5 characters of constructive feedback.'
      );
      return;
    }

    const revieweeId =
      session.proposer_id === currentUser.id
        ? session.partner_id
        : session.proposer_id;

    const res = await submitSessionReview({
      session_id: session.id,
      reviewee_id: revieweeId,
      rating,
      comment,
    });

    if (!res.ok && res.error) {
      setReviewError(res.error);
    } else {
      setReviewingSessionId(null);
      setComment('');
      setRating(5);
    }
  };

  const upcomingAndActive = studySessions.filter(
    (s) => s.status === 'proposed' || s.status === 'accepted'
  );
  const pastAndCompleted = studySessions.filter(
    (s) =>
      s.status === 'completed' ||
      s.status === 'declined' ||
      s.status === 'cancelled'
  );

  const getPartner = (id: string) => profiles.find((p) => p.id === id);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1E1B4B]">
            Study Sessions & Peer Reviews
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Propose study times with accepted partners and leave verified
            feedback after sessions are completed.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowProposeModal((prev) => !prev)}
          disabled={acceptedPartners.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <CalendarPlus className="w-4 h-4" />
          <span>
            {showProposeModal ? 'Close Session Form' : 'Propose Study Session'}
          </span>
        </button>
      </div>

      {/* Proposal Form */}
      {showProposeModal && (
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <h2 className="font-display text-base font-bold text-[#1E1B4B]">
              Propose a New Peer Study Session
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowProposeModal(false);
                onClearPreselectedPartner?.();
              }}
              className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <form
            onSubmit={handleCreateSession}
            className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            <div>
              <label
                htmlFor="sessionPartner"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Connected Study Partner *
              </label>
              <select
                id="sessionPartner"
                required
                value={partnerId || acceptedPartners[0]?.id || ''}
                onChange={(e) => setPartnerId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
              >
                {acceptedPartners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name} ({p.department})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="sessionSubject"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Study Subject / Topic Exchange *
              </label>
              <input
                id="sessionSubject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Binary Trees in C + React State Hooks"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="sessionDate"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Date & Start Time *
              </label>
              <input
                id="sessionDate"
                type="datetime-local"
                required
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 font-mono tabular-nums focus:border-[#6D5DF6] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="sessionDuration"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Duration (Mins)
                </label>
                <select
                  id="sessionDuration"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 font-mono tabular-nums focus:border-[#6D5DF6] focus:outline-none"
                >
                  <option value={45}>45 mins</option>
                  <option value={60}>60 mins</option>
                  <option value={90}>90 mins</option>
                  <option value={120}>120 mins</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Mode
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['Online', 'In-Person'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      className={`py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        mode === m
                          ? 'bg-[#1E1B4B] text-white border-[#1E1B4B]'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="sessionMeeting"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Meeting Link or Campus Location (Optional)
              </label>
              <input
                id="sessionMeeting"
                type="text"
                value={meetingDetails}
                onChange={(e) => setMeetingDetails(e.target.value)}
                placeholder={
                  mode === 'Online'
                    ? 'e.g., Google Meet / Zoom link'
                    : 'e.g., Central Library Room 2B'
                }
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="sessionNotes"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Session Agenda / Notes (Optional)
              </label>
              <input
                id="sessionNotes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., First 30m on my doubts, next 30m on yours"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 flex justify-end pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] rounded-lg transition-colors cursor-pointer"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>Send Session Proposal</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* UPCOMING & PROPOSED SESSIONS */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-[#1E1B4B]">
          Upcoming & Proposed Sessions ({upcomingAndActive.length})
        </h2>

        {upcomingAndActive.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <Calendar className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-900">
              No upcoming sessions scheduled
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Click “Propose Study Session” above to schedule a peer learning
              exchange with an accepted partner.
            </p>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {upcomingAndActive.map((sess) => {
              const otherId =
                sess.proposer_id === currentUser.id
                  ? sess.partner_id
                  : sess.proposer_id;
              const partner = getPartner(otherId);
              const isRecipientOfProposal =
                sess.status === 'proposed' &&
                sess.partner_id === currentUser.id;

              return (
                <div
                  key={sess.id}
                  className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-xs font-semibold ${
                          sess.status === 'accepted'
                            ? 'text-[#16A34A]'
                            : 'text-[#D97706]'
                        }`}
                      >
                        {sess.status === 'accepted'
                          ? 'Confirmed Session'
                          : isRecipientOfProposal
                          ? 'Needs Your Confirmation'
                          : 'Proposal Sent (Awaiting Partner)'}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono text-xs text-slate-600 tabular-nums">
                        {new Date(sess.scheduled_at).toLocaleString([], {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        ({sess.duration_minutes} mins)
                      </span>
                    </div>

                    <h3 className="text-base font-semibold text-slate-900">
                      {sess.subject}
                    </h3>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span>
                        Partner:{' '}
                        <strong className="text-slate-900">
                          {partner?.full_name || 'Student'}
                        </strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{sess.mode}</span>
                      {sess.meeting_details && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#4F46E5]">
                            {sess.meeting_details}
                          </span>
                        </>
                      )}
                    </div>

                    {sess.notes && (
                      <p className="text-xs text-slate-500 pt-1">
                        Agenda: {sess.notes}
                      </p>
                    )}
                  </div>

                  {/* Actions based on role and status */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isRecipientOfProposal && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            updateSessionStatus(sess.id, 'accepted')
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#16A34A] hover:bg-emerald-700 rounded-lg transition-colors cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Accept Session
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateSessionStatus(sess.id, 'declined')
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Decline
                        </button>
                      </>
                    )}

                    {sess.status === 'accepted' && (
                      <button
                        type="button"
                        onClick={() =>
                          updateSessionStatus(sess.id, 'completed')
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1E1B4B] hover:bg-[#312E81] rounded-lg transition-colors cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark Session Completed
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* COMPLETED & PAST SESSIONS (With Verified Peer Reviews) */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#1E1B4B]">
            Completed & Past Sessions ({pastAndCompleted.length})
          </h2>
          <p className="text-xs text-slate-500">
            Ratings and feedback are strictly enabled only for sessions with
            status “Completed”.
          </p>
        </div>

        {pastAndCompleted.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
            No completed sessions yet. Mark an accepted session as completed to
            unlock peer ratings and reviews.
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {pastAndCompleted.map((sess) => {
              const otherId =
                sess.proposer_id === currentUser.id
                  ? sess.partner_id
                  : sess.proposer_id;
              const partner = getPartner(otherId);
              const sessionReviews = reviews.filter(
                (r) => r.session_id === sess.id
              );
              const myReview = sessionReviews.find(
                (r) => r.reviewer_id === currentUser.id
              );

              return (
                <div key={sess.id} className="p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-semibold ${
                            sess.status === 'completed'
                              ? 'text-[#16A34A]'
                              : 'text-slate-400'
                          }`}
                        >
                          {sess.status === 'completed'
                            ? 'Completed'
                            : sess.status === 'declined'
                            ? 'Declined'
                            : 'Cancelled'}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-xs text-slate-500 tabular-nums">
                          {new Date(sess.scheduled_at).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 mt-1">
                        {sess.subject}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Partner: {partner?.full_name || 'Student'} · {sess.mode}
                      </p>
                    </div>

                    {sess.status === 'completed' && !myReview && (
                      <button
                        type="button"
                        onClick={() => {
                          setReviewingSessionId(sess.id);
                          setRating(5);
                          setComment('');
                          setReviewError(null);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] rounded-lg transition-colors self-start sm:self-auto cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5" />
                        Leave Rating & Feedback
                      </button>
                    )}
                  </div>

                  {/* Existing Reviews for this Session */}
                  {sessionReviews.length > 0 && (
                    <div className="bg-slate-50 rounded-lg p-4 space-y-3">
                      <div className="text-xs font-semibold text-slate-700">
                        Verified Session Feedback
                      </div>
                      {sessionReviews.map((rev) => {
                        const reviewerName =
                          rev.reviewer_id === currentUser.id
                            ? 'You'
                            : partner?.full_name || 'Partner';
                        return (
                          <div
                            key={rev.id}
                            className="text-xs text-slate-700 space-y-1"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900">
                                {reviewerName}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono font-bold text-[#D97706] tabular-nums">
                                {'★'.repeat(rev.rating)}
                                {'☆'.repeat(5 - rev.rating)} ({rev.rating}/5)
                              </span>
                            </div>
                            <p className="text-slate-600 leading-relaxed">
                              “{rev.comment}”
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Review Form (Only if session is completed and user clicked Leave Rating) */}
                  {reviewingSessionId === sess.id &&
                    sess.status === 'completed' && (
                      <form
                        onSubmit={(e) => handleSubmitReview(e, sess)}
                        className="bg-[#F3F0FF]/60 border border-[#6D5DF6]/30 rounded-lg p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#1E1B4B]">
                            Rate your completed session with{' '}
                            {partner?.full_name || 'your partner'}
                          </span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((starVal) => (
                              <button
                                key={starVal}
                                type="button"
                                onClick={() => setRating(starVal)}
                                className={`px-2 py-1 text-xs font-mono font-bold rounded cursor-pointer ${
                                  rating >= starVal
                                    ? 'text-[#D97706] bg-amber-50'
                                    : 'text-slate-400 bg-white'
                                }`}
                              >
                                {starVal} ★
                              </button>
                            ))}
                          </div>
                        </div>

                        {reviewError && (
                          <p className="text-xs text-[#DC2626] font-medium">
                            {reviewError}
                          </p>
                        )}

                        <textarea
                          rows={2}
                          required
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          placeholder="What went well in this study session? (minimum 5 characters)..."
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
                        />

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setReviewingSessionId(null)}
                            className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-4 py-1.5 text-xs font-semibold text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] rounded-lg transition-colors cursor-pointer"
                          >
                            Submit Feedback
                          </button>
                        </div>
                      </form>
                    )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
