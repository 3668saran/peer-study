// =============================================================================
// StudySync — Simple Direct Messaging Between Accepted Partners
// =============================================================================

import React, { useState } from 'react';
import { MessageSquare, Send, Users } from 'lucide-react';
import { useStudySync } from '../context/StudySyncContext';
import { StudentProfile } from '../types';

interface MessagesViewProps {
  initialPartner?: StudentProfile | null;
  onGoToDiscover: () => void;
}

export const MessagesView: React.FC<MessagesViewProps> = ({
  initialPartner,
  onGoToDiscover,
}) => {
  const { currentUser, profiles, matchRequests, messages, sendMessage } =
    useStudySync();

  if (!currentUser) return null;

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

  const [selectedPartnerId, setSelectedPartnerId] = useState<string>(
    initialPartner?.id || acceptedPartners[0]?.id || ''
  );
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const activePartner =
    acceptedPartners.find((p) => p.id === selectedPartnerId) ||
    acceptedPartners[0] ||
    null;

  const conversation = activePartner
    ? messages.filter(
        (m) =>
          (m.sender_id === currentUser.id &&
            m.receiver_id === activePartner.id) ||
          (m.sender_id === activePartner.id &&
            m.receiver_id === currentUser.id)
      )
    : [];

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePartner || !draft.trim()) return;
    setSending(true);
    try {
      const res = await sendMessage(activePartner.id, draft);
      if (res.ok) {
        setDraft('');
      }
    } finally {
      setSending(false);
    }
  };

  if (acceptedPartners.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
        <Users className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <h1 className="font-display text-lg font-bold text-[#1E1B4B]">
          Direct Messaging Unlocks After Accepting a Study Request
        </h1>
        <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 leading-relaxed">
          To keep student inboxes focused and spam-free, only accepted study
          partners can message each other.
        </p>
        <button
          type="button"
          onClick={onGoToDiscover}
          className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] rounded-lg transition-colors cursor-pointer"
        >
          Discover Study Partners
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#1E1B4B]">
          Partner Messages
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Coordinate study topics, share problem sets, and confirm meeting rooms
          with your accepted study partners.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-12 min-h-[480px] overflow-hidden">
        {/* Left Partner List */}
        <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 divide-y divide-slate-100">
          <div className="p-4 text-xs font-semibold text-slate-500">
            Connected Partners ({acceptedPartners.length})
          </div>
          {acceptedPartners.map((partner) => {
            const isSelected = activePartner?.id === partner.id;
            return (
              <button
                key={partner.id}
                type="button"
                onClick={() => setSelectedPartnerId(partner.id)}
                className={`w-full text-left p-4 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#F3F0FF] text-[#1E1B4B]'
                    : 'hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className="text-sm font-semibold truncate">
                  {partner.full_name}
                </div>
                <div className="text-xs text-slate-500 truncate mt-0.5">
                  {partner.department} · {partner.academic_year}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Conversation Area */}
        <div className="md:col-span-8 flex flex-col justify-between">
          {activePartner && (
            <>
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    {activePartner.full_name}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Can teach: {activePartner.strong_subjects.join(' · ')}
                  </p>
                </div>
              </div>

              <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[340px]">
                {conversation.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">
                    No messages yet. Say hello to start planning your next study
                    session!
                  </div>
                ) : (
                  conversation.map((msg) => {
                    const isMe = msg.sender_id === currentUser.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          isMe ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div
                          className={`max-w-md rounded-xl px-4 py-2.5 text-xs leading-relaxed ${
                            isMe
                              ? 'bg-[#1E1B4B] text-white'
                              : 'bg-slate-100 text-slate-800'
                          }`}
                        >
                          {msg.content}
                        </div>
                        <span className="text-[10px] font-mono text-slate-400 mt-1 tabular-nums">
                          {new Date(msg.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={handleSend}
                className="p-4 border-t border-slate-100 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${activePartner.full_name.split(' ')[0]}...`}
                  className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
