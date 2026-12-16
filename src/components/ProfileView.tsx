// =============================================================================
// Peer Study — Student Profile Editor Component
// =============================================================================
// Saves directly to `public.student_profiles` in Supabase PostgreSQL:
// - full_name, college, department, year_of_study
// - strong_subjects (Strong Subjects)
// - help_subjects (Subjects Needing Help)
// - preferred_study_mode, preferred_study_time, preferred_language
// - is_discoverable (Privacy control for partner search)
// - bio
// =============================================================================

import React, { useEffect, useState } from 'react';
import { Check, Eye, Globe, Plus, Save } from 'lucide-react';
import { useStudySync } from '../context/StudySyncContext';
import {
  ACADEMIC_YEARS,
  AcademicYear,
  DEPARTMENTS,
  LEARNING_MODES,
  LearningMode,
  PREFERRED_LANGUAGES,
  STANDARD_SUBJECTS,
  STUDY_TIME_OPTIONS,
  StudyTimePreference,
} from '../types';
import { calculateProfileCompletion } from '../utils/matchingAlgorithm';

export const ProfileView: React.FC = () => {
  const { currentUser, isSupabaseConnected, isDemoMode, updateProfile, showNotification } =
    useStudySync();

  if (!currentUser) return null;

  const [fullName, setFullName] = useState(currentUser.full_name);
  const [college, setCollege] = useState(currentUser.college);
  const [department, setDepartment] = useState(currentUser.department);
  const [academicYear, setAcademicYear] = useState<AcademicYear>(
    currentUser.year_of_study || currentUser.academic_year
  );
  const [strongSubjects, setStrongSubjects] = useState<string[]>(
    currentUser.strong_subjects
  );
  const [learningNeeds, setLearningNeeds] = useState<string[]>(
    currentUser.help_subjects || currentUser.learning_needs
  );
  const [studyTime, setStudyTime] = useState<StudyTimePreference>(
    currentUser.preferred_study_time
  );
  const [learningMode, setLearningMode] = useState<LearningMode>(
    currentUser.preferred_study_mode || currentUser.preferred_mode
  );
  const [preferredLanguage, setPreferredLanguage] = useState<string>(
    currentUser.preferred_language || 'English'
  );
  const [isDiscoverable, setIsDiscoverable] = useState<boolean>(
    currentUser.is_discoverable !== false
  );
  const [bio, setBio] = useState(currentUser.bio || '');

  const [customStrong, setCustomStrong] = useState('');
  const [customNeed, setCustomNeed] = useState('');
  const [saving, setSaving] = useState(false);

  // Sync local form state when `currentUser` refreshes from Supabase
  useEffect(() => {
    setFullName(currentUser.full_name);
    setCollege(currentUser.college);
    setDepartment(currentUser.department);
    setAcademicYear(currentUser.year_of_study || currentUser.academic_year);
    setStrongSubjects(currentUser.strong_subjects);
    setLearningNeeds(currentUser.help_subjects || currentUser.learning_needs);
    setStudyTime(currentUser.preferred_study_time);
    setLearningMode(
      currentUser.preferred_study_mode || currentUser.preferred_mode
    );
    setPreferredLanguage(currentUser.preferred_language || 'English');
    setIsDiscoverable(currentUser.is_discoverable !== false);
    setBio(currentUser.bio || '');
  }, [currentUser.id, currentUser.updated_at]);

  const toggleStrongSubject = (subj: string) => {
    if (strongSubjects.includes(subj)) {
      setStrongSubjects(strongSubjects.filter((s) => s !== subj));
    } else {
      setLearningNeeds(learningNeeds.filter((s) => s !== subj));
      setStrongSubjects([...strongSubjects, subj]);
    }
  };

  const toggleLearningNeed = (subj: string) => {
    if (learningNeeds.includes(subj)) {
      setLearningNeeds(learningNeeds.filter((s) => s !== subj));
    } else {
      setStrongSubjects(strongSubjects.filter((s) => s !== subj));
      setLearningNeeds([...learningNeeds, subj]);
    }
  };

  const handleAddCustomStrong = () => {
    const trimmed = customStrong.trim();
    if (!trimmed) return;
    if (!strongSubjects.includes(trimmed)) {
      setLearningNeeds(learningNeeds.filter((s) => s !== trimmed));
      setStrongSubjects([...strongSubjects, trimmed]);
    }
    setCustomStrong('');
  };

  const handleAddCustomNeed = () => {
    const trimmed = customNeed.trim();
    if (!trimmed) return;
    if (!learningNeeds.includes(trimmed)) {
      setStrongSubjects(strongSubjects.filter((s) => s !== trimmed));
      setLearningNeeds([...learningNeeds, trimmed]);
    }
    setCustomNeed('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      showNotification('error', 'Full name must be at least 2 characters.');
      return;
    }
    if (!college.trim()) {
      showNotification(
        'error',
        'Please enter your college or university name.'
      );
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        full_name: fullName.trim(),
        college: college.trim(),
        department,
        year_of_study: academicYear,
        academic_year: academicYear,
        strong_subjects: strongSubjects,
        help_subjects: learningNeeds,
        learning_needs: learningNeeds,
        preferred_study_time: studyTime,
        preferred_study_mode: learningMode,
        preferred_mode: learningMode,
        preferred_language: preferredLanguage,
        is_discoverable: isDiscoverable,
        bio: bio.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  const previewCompletion = calculateProfileCompletion({
    ...currentUser,
    full_name: fullName,
    college,
    department,
    academic_year: academicYear,
    strong_subjects: strongSubjects,
    learning_needs: learningNeeds,
    preferred_study_time: studyTime,
    preferred_mode: learningMode,
    bio,
  });

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1E1B4B]">
            Your Academic Profile
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isSupabaseConnected && !isDemoMode
              ? 'Connected to Supabase PostgreSQL (student_profiles) — changes persist across sessions and devices.'
              : 'Keep your strong subjects and help subjects accurate to get better peer recommendations.'}
          </p>
        </div>
        <div className="text-right">
          <div className="font-mono text-xl font-bold text-[#6D5DF6] tabular-nums">
            {previewCompletion.percentage}% Complete
          </div>
          <div className="text-[11px] text-slate-500">
            Last updated:{' '}
            {new Date(currentUser.updated_at).toLocaleDateString()}
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-8"
      >
        {/* Basic Academic Details */}
        <div>
          <h2 className="font-display text-base font-bold text-[#1E1B4B] pb-3 border-b border-slate-100">
            1. Student Information
          </h2>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="profileName"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Full Name *
              </label>
              <input
                id="profileName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profileCollege"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                College / Institution *
              </label>
              <input
                id="profileCollege"
                type="text"
                required
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profileDept"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Department / Major *
              </label>
              <select
                id="profileDept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="profileYear"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Year of Study *
              </label>
              <select
                id="profileYear"
                value={academicYear}
                onChange={(e) =>
                  setAcademicYear(e.target.value as AcademicYear)
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
              >
                {ACADEMIC_YEARS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Strong Subjects (Can Teach) */}
        <div>
          <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#1E1B4B]">
                2. Strong Subjects (Subjects You Can Teach Peers)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Click to toggle subjects you feel comfortable explaining.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#16A34A] tabular-nums">
              {strongSubjects.length} selected
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {Array.from(new Set([...STANDARD_SUBJECTS, ...strongSubjects])).map(
              (subj) => {
                const active = strongSubjects.includes(subj);
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => toggleStrongSubject(subj)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-emerald-50 border-[#16A34A] text-[#16A34A] font-semibold'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                    <span>{subj}</span>
                  </button>
                );
              }
            )}
          </div>

          <div className="mt-3 flex items-center gap-2 max-w-sm">
            <input
              type="text"
              value={customStrong}
              onChange={(e) => setCustomStrong(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomStrong();
                }
              }}
              placeholder="Add custom strong subject..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddCustomStrong}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#1E1B4B] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>

        {/* Subjects Needing Help (Want to Learn) */}
        <div>
          <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#1E1B4B]">
                3. Help Subjects (Subjects You Want to Learn)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Select subjects where you want a study partner’s guidance.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#4F46E5] tabular-nums">
              {learningNeeds.length} selected
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {Array.from(new Set([...STANDARD_SUBJECTS, ...learningNeeds])).map(
              (subj) => {
                const active = learningNeeds.includes(subj);
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => toggleLearningNeed(subj)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#F3F0FF] border-[#6D5DF6] text-[#4F46E5] font-semibold'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                    <span>{subj}</span>
                  </button>
                );
              }
            )}
          </div>

          <div className="mt-3 flex items-center gap-2 max-w-sm">
            <input
              type="text"
              value={customNeed}
              onChange={(e) => setCustomNeed(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomNeed();
                }
              }}
              placeholder="Add custom subject you need help with..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddCustomNeed}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#1E1B4B] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>

        {/* Study Logistics, Language, Privacy & Bio */}
        <div>
          <h2 className="font-display text-base font-bold text-[#1E1B4B] pb-3 border-b border-slate-100">
            4. Study Preferences, Language & Discovery Privacy
          </h2>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="studyTime"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Preferred Study Time
              </label>
              <select
                id="studyTime"
                value={studyTime}
                onChange={(e) =>
                  setStudyTime(e.target.value as StudyTimePreference)
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
              >
                {STUDY_TIME_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Preferred Study Mode
              </label>
              <div className="grid grid-cols-3 gap-2">
                {LEARNING_MODES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setLearningMode(m)}
                    className={`py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      learningMode === m
                        ? 'bg-[#1E1B4B] text-white border-[#1E1B4B]'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="preferredLang"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#6D5DF6]" />
                  <span>Preferred Study Language</span>
                </span>
              </label>
              <select
                id="preferredLang"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
              >
                {PREFERRED_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col justify-end">
              <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 bg-slate-50/70 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isDiscoverable}
                  onChange={(e) => setIsDiscoverable(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-[#6D5DF6] focus:ring-[#6D5DF6]"
                />
                <div className="text-xs">
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-[#6D5DF6]" />
                    <span>Show my profile in Partner Discovery</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Your private email is always hidden. Uncheck to pause new
                    incoming study partner matches.
                  </p>
                </div>
              </label>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="profileBio"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Short Study Bio (Optional, recommended 15+ characters)
              </label>
              <textarea
                id="profileBio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell peers how you like to study (e.g., solving past exam papers, building mini-projects, whiteboard problem solving)..."
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#6D5DF6] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-semibold text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>
              {saving ? 'Saving Changes...' : 'Save Changes'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
