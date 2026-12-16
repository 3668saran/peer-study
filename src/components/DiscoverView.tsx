// =============================================================================
// StudySync — Discover Study Partners Page
// =============================================================================
// Features:
// - Search by name, subject, college, or bio keywords
// - Filter by Subject they can teach you, Department, Academic Year, or Mode
// - Toggle "2-Way Reciprocal Matches Only"
// - Sort by Match Score (High to Low) or Name
// =============================================================================

import React, { useMemo, useState } from 'react';
import { Filter, RotateCcw, Search, Users } from 'lucide-react';
import { useStudySync } from '../context/StudySyncContext';
import {
  ACADEMIC_YEARS,
  DEPARTMENTS,
  LEARNING_MODES,
  STANDARD_SUBJECTS,
  StudentProfile,
} from '../types';
import { rankStudyPartners } from '../utils/matchingAlgorithm';
import { PartnerCard } from './PartnerCard';

interface DiscoverViewProps {
  onOpenScheduleWithPartner: (partner: StudentProfile) => void;
  onOpenChatWithPartner: (partner: StudentProfile) => void;
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  onOpenScheduleWithPartner,
  onOpenChatWithPartner,
}) => {
  const {
    currentUser,
    profiles,
    matchRequests,
    sendStudyRequest,
    seedDemoProfilesIntoWorkspace,
  } = useStudySync();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('ALL');
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedMode, setSelectedMode] = useState<string>('ALL');
  const [reciprocalOnly, setReciprocalOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'score' | 'name'>('score');

  const rankedList = useMemo(() => {
    if (!currentUser) return [];
    return rankStudyPartners(currentUser, profiles);
  }, [currentUser, profiles]);

  const filteredList = useMemo(() => {
    return rankedList
      .filter(({ profile, match }) => {
        // Search query check
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const inName = profile.full_name.toLowerCase().includes(q);
          const inDept = profile.department.toLowerCase().includes(q);
          const inBio = (profile.bio || '').toLowerCase().includes(q);
          const inStrengths = profile.strong_subjects.some((s) =>
            s.toLowerCase().includes(q)
          );
          const inNeeds = profile.learning_needs.some((s) =>
            s.toLowerCase().includes(q)
          );
          if (!inName && !inDept && !inBio && !inStrengths && !inNeeds) {
            return false;
          }
        }

        // Subject filter (checks if peer is strong in or needs this subject)
        if (selectedSubject !== 'ALL') {
          const hasSubject =
            profile.strong_subjects.includes(selectedSubject) ||
            profile.learning_needs.includes(selectedSubject);
          if (!hasSubject) return false;
        }

        // Department filter
        if (
          selectedDepartment !== 'ALL' &&
          profile.department !== selectedDepartment
        ) {
          return false;
        }

        // Academic Year filter
        if (
          selectedYear !== 'ALL' &&
          profile.academic_year !== selectedYear
        ) {
          return false;
        }

        // Learning Mode filter
        if (selectedMode !== 'ALL' && profile.preferred_mode !== selectedMode) {
          return false;
        }

        // 2-Way Reciprocal toggle
        if (reciprocalOnly && !match.isReciprocal) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') {
          return a.profile.full_name.localeCompare(b.profile.full_name);
        }
        return b.match.score - a.match.score;
      });
  }, [
    rankedList,
    searchQuery,
    selectedSubject,
    selectedDepartment,
    selectedYear,
    selectedMode,
    reciprocalOnly,
    sortBy,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedSubject('ALL');
    setSelectedDepartment('ALL');
    setSelectedYear('ALL');
    setSelectedMode('ALL');
    setReciprocalOnly(false);
    setSortBy('score');
  };

  if (!currentUser) return null;

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1E1B4B]">
            Discover Study Partners
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Showing <span className="font-mono font-semibold tabular-nums">{filteredList.length}</span> of{' '}
            <span className="font-mono font-semibold tabular-nums">{rankedList.length}</span> eligible student profiles (your own profile is automatically excluded)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="sortOrder" className="text-xs font-medium text-slate-600">
            Sort by:
          </label>
          <select
            id="sortOrder"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'score' | 'name')}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-[#6D5DF6] focus:outline-none"
          >
            <option value="score">Compatibility Score (High → Low)</option>
            <option value="name">Student Name (A → Z)</option>
          </select>
        </div>
      </div>

      {/* Search & Multi-Filter Toolbar */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Search Input */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, subject (e.g. Python, C, Calculus), or bio..."
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3.5 py-2 text-xs text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
            />
          </div>

          {/* Subject Filter */}
          <div className="md:col-span-3">
            <select
              aria-label="Filter by Subject"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#6D5DF6] focus:outline-none"
            >
              <option value="ALL">All Academic Subjects</option>
              {STANDARD_SUBJECTS.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>

          {/* Department Filter */}
          <div className="md:col-span-2">
            <select
              aria-label="Filter by Department"
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#6D5DF6] focus:outline-none"
            >
              <option value="ALL">All Departments</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {/* Year Filter */}
          <div className="md:col-span-2">
            <select
              aria-label="Filter by Academic Year"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#6D5DF6] focus:outline-none"
            >
              <option value="ALL">All Years</option>
              {ACADEMIC_YEARS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Bottom Filter Row: Mode + Reciprocal Toggle + Reset */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-slate-600">Mode:</span>
              <div className="inline-flex p-0.5 bg-slate-100 rounded-lg">
                {(['ALL', ...LEARNING_MODES] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSelectedMode(m)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedMode === m
                        ? 'bg-white text-[#1E1B4B] shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m === 'ALL' ? 'All Modes' : m}
                  </button>
                ))}
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={reciprocalOnly}
                onChange={(e) => setReciprocalOnly(e.target.checked)}
                className="rounded border-slate-300 text-[#6D5DF6] focus:ring-[#6D5DF6]"
              />
              <span>Only show 2-way reciprocal matches</span>
            </label>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        </div>
      </section>

      {/* Results Grid or Empty State */}
      {filteredList.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <Users className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-900">
            No matching study partners found
          </h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 leading-relaxed">
            {profiles.length === 0
              ? 'Your database currently has no other peer profiles. Load our labeled [Demo Profile] dataset to test filtering and score ranking.'
              : 'Try clearing one of your subject or department filters to broaden your search.'}
          </p>
          <div className="mt-4 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Reset All Filters
            </button>
            {profiles.length === 0 && (
              <button
                type="button"
                onClick={seedDemoProfilesIntoWorkspace}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] rounded-lg transition-colors cursor-pointer"
              >
                Load Labeled Demo Peers
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredList.map(({ profile, match }) => {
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
    </div>
  );
};
