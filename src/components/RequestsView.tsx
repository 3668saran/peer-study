// =============================================================================
// Peer Study — Study Requests View (`public.study_requests`)
// =============================================================================
// Allows students to manage:
// - Incoming study requests (Accept / Decline)
// - Outgoing study requests (Cancel if still pending)
// - Accepted study partnerships (Schedule Session, Message, or Mark Completed)
// Displays subject, proposed_datetime, study_mode, message, and status.
// =============================================================================

import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  Inbox,
  MessageSquare,
  Send,
  UserCheck,
  X,
} from 'lucide-react';
import { useStudySync } from '../context/StudySyncContext';
import { StudentProfile } from '../types';

interface RequestsViewProps {
  onOpenScheduleWithPartner: (partner: StudentProfile) => void;
  onOpenChatWithPartner: (partner: StudentProfile) => void;
  onGoToDiscover: () => void;
}

export const RequestsView: React.FC<RequestsViewProps> = ({
  onOpenScheduleWithPartner,
  onOpenChatWithPartner,
  onGoToDiscover,
}) => {
  const { currentUser, profiles, matchRequests, updateRequestStatus } =
    useStudySync();

  const [activeTab, setActiveTab] = useState<'incoming' | 'sent' | 'accepted'>(
    'incoming'
  );

  if (!currentUser) return null;

  const incomingRequests = matchRequests.filter(
    (r) => r.receiver_id === currentUser.id
  );
  const sentRequests = matchRequests.filter(
    (r) => r.sender_id === currentUser.id
  );
  const acceptedRequests = matchRequests.filter(
    (r) =>
      (r.status === 'accepted' || r.status === 'completed') &&
      (r.sender_id === currentUser.id || r.receiver_id === currentUser.id)
  );

  const getPeerProfile = (id: string) => profiles.find((p) => p.id === id);

  const renderStatusText = (status: string) => {
    switch (status) {
      case 'accepted':
        return (
          <span className="text-xs font-semibold text-[#16A34A]">
            Accepted Partner
          </span>
        );
      case 'completed':
        return (
          <span className="text-xs font-semibold text-[#4F46E5]">
            Completed Study Exchange
          </span>
        );
      case 'pending':
        return (
          <span className="text-xs font-semibold text-[#D97706]">
            Pending Response
          </span>
        );
      case 'declined':
        return (
          <span className="text-xs font-semibold text-[#DC2626]">Declined</span>
        );
      case 'cancelled':
        return (
          <span className="text-xs font-semibold text-slate-400">
            Cancelled
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1E1B4B]">
            Study Partner Requests
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review incoming invitations, manage sent requests, or coordinate
            with accepted study partners.
          </p>
        </div>

        {/* Segmented Control Tabs */}
        <div className="inline-flex p-1 bg-slate-100 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setActiveTab('incoming')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'incoming'
                ? 'bg-white text-[#1E1B4B] shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Incoming ({incomingRequests.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sent')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'sent'
                ? 'bg-white text-[#1E1B4B] shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sent ({sentRequests.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('accepted')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'accepted'
                ? 'bg-white text-[#1E1B4B] shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Connected Partners ({acceptedRequests.length})
          </button>
        </div>
      </div>

      {/* INCOMING TAB */}
      {activeTab === 'incoming' && (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {incomingRequests.length === 0 ? (
            <div className="p-12 text-center">
              <Inbox className="w-8 h-8 text-slate-400 mx-auto mb-3" />
              <h2 className="text-base font-semibold text-slate-900">
                No incoming study requests yet
              </h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                When another student sends you a study request, it will appear
                here for you to accept or decline.
              </p>
              <button
                type="button"
                onClick={onGoToDiscover}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] rounded-lg transition-colors cursor-pointer"
              >
                Browse Study Partners
              </button>
            </div>
          ) : (
            incomingRequests.map((req) => {
              const sender = getPeerProfile(req.sender_id);
              return (
                <div
                  key={req.id}
                  className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">
                        {sender?.full_name || 'Student Peer'}
                      </h3>
                      <span
                        className="text-xs text-slate-400"
                        aria-hidden="true"
                      >
                        ·
                      </span>
                      <span className="text-xs text-slate-500">
                        {sender?.department} ({sender?.academic_year})
                      </span>
                      <span
                        className="text-xs text-slate-400"
                        aria-hidden="true"
                      >
                        ·
                      </span>
                      <span className="font-mono text-xs font-bold text-[#16A34A] tabular-nums">
                        {req.compatibility_score}% Compatibility
                      </span>
                    </div>

                    {/* Subject, Mode & Proposed Datetime Metadata */}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 pt-0.5">
                      {req.subject && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#1E1B4B]">
                          <BookOpen className="w-3.5 h-3.5 text-[#6D5DF6]" />
                          {req.subject}
                        </span>
                      )}
                      {req.study_mode && (
                        <span>· {req.study_mode} Mode</span>
                      )}
                      {req.proposed_datetime && (
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Calendar className="w-3.5 h-3.5" />
                          Proposed:{' '}
                          {new Date(req.proposed_datetime).toLocaleString()}
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed">
                      “{req.message}”
                    </p>
                    {sender && (
                      <div className="text-xs text-slate-500 pt-1">
                        Strong in:{' '}
                        <span className="text-slate-800 font-medium">
                          {sender.strong_subjects.join(' · ') || 'None listed'}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {req.status === 'pending' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => updateRequestStatus(req.id, 'accepted')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#16A34A] hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Accept Request
                        </button>
                        <button
                          type="button"
                          onClick={() => updateRequestStatus(req.id, 'declined')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Decline
                        </button>
                      </>
                    ) : (
                      renderStatusText(req.status)
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* SENT TAB */}
      {activeTab === 'sent' && (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {sentRequests.length === 0 ? (
            <div className="p-12 text-center">
              <Send className="w-8 h-8 text-slate-400 mx-auto mb-3" />
              <h2 className="text-base font-semibold text-slate-900">
                You haven’t sent any study requests yet
              </h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                Visit Discover Partners to find peers with complementary skills
                and send your first study request.
              </p>
              <button
                type="button"
                onClick={onGoToDiscover}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] rounded-lg transition-colors cursor-pointer"
              >
                Discover Partners
              </button>
            </div>
          ) : (
            sentRequests.map((req) => {
              const receiver = getPeerProfile(req.receiver_id);
              return (
                <div
                  key={req.id}
                  className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">
                        To: {receiver?.full_name || 'Student Peer'}
                      </h3>
                      <span
                        className="text-xs text-slate-400"
                        aria-hidden="true"
                      >
                        ·
                      </span>
                      <span className="font-mono text-xs font-bold text-[#4F46E5] tabular-nums">
                        {req.compatibility_score}% Compatibility
                      </span>
                      <span
                        className="text-xs text-slate-400"
                        aria-hidden="true"
                      >
                        ·
                      </span>
                      {renderStatusText(req.status)}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 pt-0.5">
                      {req.subject && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#1E1B4B]">
                          <BookOpen className="w-3.5 h-3.5 text-[#6D5DF6]" />
                          {req.subject}
                        </span>
                      )}
                      {req.study_mode && <span>· {req.study_mode} Mode</span>}
                      {req.proposed_datetime && (
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Calendar className="w-3.5 h-3.5" />
                          Proposed:{' '}
                          {new Date(req.proposed_datetime).toLocaleString()}
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      “{req.message}”
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {req.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => updateRequestStatus(req.id, 'cancelled')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#DC2626] bg-red-50 hover:bg-red-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel Request
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ACCEPTED / CONNECTED PARTNERS TAB */}
      {activeTab === 'accepted' && (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {acceptedRequests.length === 0 ? (
            <div className="p-12 text-center">
              <UserCheck className="w-8 h-8 text-slate-400 mx-auto mb-3" />
              <h2 className="text-base font-semibold text-slate-900">
                No accepted study partners yet
              </h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                Accept an incoming study request or send one from Discover
                Partners to start scheduling sessions.
              </p>
            </div>
          ) : (
            acceptedRequests.map((req) => {
              const partnerId =
                req.sender_id === currentUser.id
                  ? req.receiver_id
                  : req.sender_id;
              const partner = getPeerProfile(partnerId);
              if (!partner) return null;

              return (
                <div
                  key={req.id}
                  className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">
                        {partner.full_name}
                      </h3>
                      <span
                        className="text-xs text-slate-400"
                        aria-hidden="true"
                      >
                        ·
                      </span>
                      <span className="text-xs text-slate-500">
                        {partner.department} · {partner.academic_year}
                      </span>
                      <span
                        className="text-xs text-slate-400"
                        aria-hidden="true"
                      >
                        ·
                      </span>
                      <span className="font-mono text-xs font-bold text-[#16A34A] tabular-nums">
                        {req.compatibility_score}% Match
                      </span>
                      <span
                        className="text-xs text-slate-400"
                        aria-hidden="true"
                      >
                        ·
                      </span>
                      {renderStatusText(req.status)}
                    </div>
                    {req.subject && (
                      <div className="text-xs font-medium text-[#4F46E5] mt-1">
                        Focus Subject: {req.subject} ({req.study_mode || 'Online'})
                      </div>
                    )}
                    <div className="text-xs text-slate-600 mt-1">
                      Can teach:{' '}
                      <span className="font-medium text-slate-900">
                        {partner.strong_subjects.join(' · ')}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Wants to learn:{' '}
                      <span className="font-medium text-slate-900">
                        {partner.learning_needs.join(' · ')}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenChatWithPartner(partner)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Message Partner
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenScheduleWithPartner(partner)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      Propose Study Session
                    </button>
                    {req.status === 'accepted' && (
                      <button
                        type="button"
                        onClick={() => updateRequestStatus(req.id, 'completed')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#16A34A] bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark Completed
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
