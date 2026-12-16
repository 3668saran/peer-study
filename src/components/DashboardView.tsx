// =============================================================================
// StudySync — Dashboard View
// =============================================================================
// Shows:
// 1. Profile completion progress & missing items prompt
// 2. Top Suggested Study Partners (ranked by the explainable matching formula)
// 3. Pending incoming/outgoing study requests
// 4. Upcoming scheduled study sessions
// =============================================================================

import React from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Sparkles,
  UserCheck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useStudySync } from '../context/StudySyncContext';
import { StudentProfile } from '../types';
import {
  calculateProfileCompletion,
  rankStudyPartners,
} from '../utils/matchingAlgorithm';
import { PartnerCard } from './PartnerCard';

interface DashboardViewProps {
  onNavigate: (
    page:
      | 'dashboard'
      | 'discover'
      | 'requests'
      | 'sessions'
      | 'messages'
      | 'profile'
      | 'setup'
  ) => void;
  onOpenScheduleWithPartner: (partner: StudentProfile) => void;
  onOpenChatWithPartner: (partner: StudentProfile) => void;
  onOpenOnboarding: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onOpenScheduleWithPartner,
  onOpenChatWithPartner,
  onOpenOnboarding,
}) => {
  const {
    currentUser,
    profiles,
    matchRequests,
    studySessions,
    sendStudyRequest,
    updateRequestStatus,
    seedDemoProfilesIntoWorkspace,
  } = useStudySync();

  if (!currentUser) return null;

  const completion = calculateProfileCompletion(currentUser);
  const rankedMatches = rankStudyPartners(currentUser, profiles).slice(0, 3);

  const incomingPendingRequests = matchRequests.filter(
    (r) => r.receiver_id === currentUser.id && r.status === 'pending'
  );

  const acceptedPartnersCount = matchRequests.filter(
    (r) =>
      r.status === 'accepted' &&
      (r.sender_id === currentUser.id || r.receiver_id === currentUser.id)
  ).length;

  const upcomingSessions = studySessions.filter(
    (s) =>
      (s.status === 'accepted' || s.status === 'proposed') &&
      new Date(s.scheduled_at).getTime() >= Date.now() - 60 * 60 * 1000
  );

  const completedSessionsCount = studySessions.filter(
    (s) => s.status === 'completed'
  ).length;

  const getProfileById = (id: string) => profiles.find((p) => p.id === id);

  return (
    <div className="space-y-8">
      {/* Welcome & Getting Started Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-bold text-[#1E1B4B]">
            Welcome back, {currentUser.full_name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            New to Peer Study? Learn how our two-way subject matching and
            0–100% compatibility scoring works.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenOnboarding}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#1E1B4B] bg-[#F3F0FF] hover:bg-[#E5DEFF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#6D5DF6]" />
          <span>Getting Started Guide</span>
        </button>
      </section>
      {/* Top 4 KPI Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Profile Completion
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold text-[#1E1B4B] tabular-nums">
              {completion.percentage}%
            </span>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="text-xs font-semibold text-[#6D5DF6] hover:underline cursor-pointer"
            >
              {completion.percentage < 100 ? 'Complete Profile' : 'Edit Profile'}
            </button>
          </div>
          <div className="mt-3 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#6D5DF6] transition-all"
              style={{ width: `${completion.percentage}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Connected Study Partners
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold text-[#1E1B4B] tabular-nums">
              {acceptedPartnersCount}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="text-xs font-semibold text-[#6D5DF6] hover:underline cursor-pointer"
            >
              Find More
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Active reciprocal peer connections
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Pending Study Requests
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold text-[#D97706] tabular-nums">
              {incomingPendingRequests.length}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('requests')}
              className="text-xs font-semibold text-[#6D5DF6] hover:underline cursor-pointer"
            >
              Review All
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Awaiting your accept or decline
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Upcoming & Completed Sessions
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold text-[#16A34A] tabular-nums">
              {upcomingSessions.length} upcoming · {completedSessionsCount} done
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('sessions')}
            className="mt-2 text-xs font-semibold text-[#6D5DF6] hover:underline cursor-pointer"
          >
            Manage Schedule & Reviews
          </button>
        </div>
      </section>

      {/* Profile Completion Prompt if under 100% */}
      {completion.missingFields.length > 0 && (
        <section className="bg-[#F3F0FF] border border-[#6D5DF6]/25 rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#1E1B4B]">
              Boost your match accuracy by completing your profile
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Missing details: {completion.missingFields.join(' · ')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserCog className="w-3.5 h-3.5" />
            <span>Update Academic Subjects</span>
          </button>
        </section>
      )}

      {/* Pending Requests & Upcoming Sessions Split */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Incoming Requests */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="font-display text-base font-bold text-[#1E1B4B]">
                Incoming Study Requests
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Peers who want to exchange subjects with you
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('requests')}
              className="text-xs font-semibold text-[#6D5DF6] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              View All Requests
            </button>
          </div>

          {incomingPendingRequests.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-600 font-medium">
                No pending incoming requests right now
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Explore Discover Partners to send a study invitation first.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {incomingPendingRequests.map((req) => {
                const sender = getProfileById(req.sender_id);
                return (
                  <div
                    key={req.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {sender?.full_name || 'Student Peer'}
                        </span>
                        <span className="text-xs text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-xs font-semibold text-[#16A34A] tabular-nums">
                          {req.compatibility_score}% Match
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                        {req.message}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateRequestStatus(req.id, 'accepted')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#16A34A] hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => updateRequestStatus(req.id, 'declined')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Decline
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Upcoming Study Sessions */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="font-display text-base font-bold text-[#1E1B4B]">
                Upcoming Study Sessions
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Confirmed and proposed peer sessions
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('sessions')}
              className="text-xs font-semibold text-[#6D5DF6] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Planner
            </button>
          </div>

          {upcomingSessions.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-600 font-medium">
                No upcoming study sessions scheduled
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Propose a study topic and time with any accepted study partner.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('sessions')}
                className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1E1B4B] bg-[#F3F0FF] hover:bg-[#E5DEFF] rounded-lg transition-colors cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 text-[#6D5DF6]" />
                <span>Propose Study Session</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingSessions.slice(0, 3).map((sess) => {
                const otherId =
                  sess.proposer_id === currentUser.id
                    ? sess.partner_id
                    : sess.proposer_id;
                const partner = getProfileById(otherId);
                const formattedDate = new Date(
                  sess.scheduled_at
                ).toLocaleString([], {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <div
                    key={sess.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        {sess.subject}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mt-1">
                        <span>With {partner?.full_name || 'Study Partner'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formattedDate}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{sess.mode}</span>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        sess.status === 'accepted'
                          ? 'text-[#16A34A]'
                          : 'text-[#D97706]'
                      }`}
                    >
                      {sess.status === 'accepted' ? 'Confirmed' : 'Proposed'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Top Suggested Study Partners */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1E1B4B]">
              Top Suggested Study Partners
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ranked by reciprocal teaching & learning overlap with your profile
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D5DF6] hover:text-[#4F46E5] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Explore All Partners & Filters</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {rankedMatches.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <Users className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900">
              No other student profiles in your database yet
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 leading-relaxed">
              Have a teammate create an account, or load clearly labeled
              development demo profiles to test the matching engine right now.
            </p>
            <button
              type="button"
              onClick={seedDemoProfilesIntoWorkspace}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] rounded-lg transition-colors cursor-pointer"
            >
              <span>Load 6 Labeled [Demo Profile] Peers for Testing</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rankedMatches.map(({ profile, match }) => {
              const existingReq = matchRequests.find(
                (r) =>
                  ((r.sender_id === currentUser.id &&
                    r.receiver_id === profile.id) ||
                    (r.sender_id === profile.id &&
                      r.receiver_id === currentUser.id)) &&
                  (r.status === 'pending' || r.status === 'accepted')
              );

              return (
                <PartnerCard
                  key={profile.id}
                  partner={profile}
                  match={match}
                  existingRequest={existingReq}
                  currentUserId={currentUser.id}
                  onSendRequest={async (receiverId, msg) => {
                    await sendStudyRequest(receiverId, msg);
                  }}
                  onScheduleSession={onOpenScheduleWithPartner}
                  onOpenChat={onOpenChatWithPartner}
                />
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
