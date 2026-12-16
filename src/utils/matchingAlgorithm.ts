// =============================================================================
// StudySync — Explainable Peer-Matching Algorithm (Rule-Based)
// =============================================================================
// Beginner Note:
// This algorithm is a transparent, deterministic mathematical scoring formula
// (NOT an AI model). It evaluates two students (Student A = currentUser,
// Student B = candidate) and calculates a 0–100 compatibility score based on:
//
// 1. How many of Student B's learning needs Student A can teach (up to 35 pts)
// 2. How many of Student A's learning needs Student B can teach (up to 35 pts)
// 3. Reciprocal Exchange Bonus when BOTH students can help each other (15 pts)
// 4. Schedule & Learning Mode compatibility (up to 15 pts)
//
// Total raw score is clamped to [0, 100] and avoids division by zero when a
// student has an empty subject list.
// =============================================================================

import { MatchBreakdown, StudentProfile } from '../types';

/**
 * Normalizes a subject string for case-insensitive comparison.
 */
function normalizeSubject(subject: string): string {
  return subject.trim().toLowerCase();
}

/**
 * Finds subjects in `sourceStrengths` that match `targetNeeds` (case-insensitive),
 * returning the original display strings from `targetNeeds`.
 */
export function findSubjectOverlap(
  sourceStrengths: string[] = [],
  targetNeeds: string[] = []
): string[] {
  if (!Array.isArray(sourceStrengths) || !Array.isArray(targetNeeds)) {
    return [];
  }
  const strengthSet = new Set(
    sourceStrengths.map(normalizeSubject).filter(Boolean)
  );
  const matched: string[] = [];
  const seen = new Set<string>();

  for (const need of targetNeeds) {
    const norm = normalizeSubject(need);
    if (norm && strengthSet.has(norm) && !seen.has(norm)) {
      seen.add(norm);
      matched.push(need.trim());
    }
  }
  return matched;
}

/**
 * Calculates a 0–100 compatibility score and human-readable explanations
 * between `currentUser` (Student A) and `candidate` (Student B).
 */
export function calculateCompatibility(
  currentUser: StudentProfile,
  candidate: StudentProfile
): MatchBreakdown {
  // Guard against self-matching
  if (!currentUser || !candidate || currentUser.id === candidate.id) {
    return {
      score: 0,
      youCanTeachThem: [],
      theyCanTeachYou: [],
      sharedStudyTime: false,
      compatibleMode: false,
      sameDepartment: false,
      reasons: ['Cannot match with your own profile.'],
      isReciprocal: false,
    };
  }

  const myStrengths = currentUser.strong_subjects ?? [];
  const myNeeds = currentUser.learning_needs ?? [];
  const theirStrengths = candidate.strong_subjects ?? [];
  const theirNeeds = candidate.learning_needs ?? [];

  // Direction 1: What I can teach them (My strengths ∩ Their learning needs)
  const youCanTeachThem = findSubjectOverlap(myStrengths, theirNeeds);

  // Direction 2: What they can teach me (Their strengths ∩ My learning needs)
  const theyCanTeachYou = findSubjectOverlap(theirStrengths, myNeeds);

  // Safe coverage ratios (avoid division by zero if needs list is empty)
  const theirNeedsCount = Math.max(theirNeeds.length, 1);
  const myNeedsCount = Math.max(myNeeds.length, 1);

  // Coverage ratio rewards both absolute matches and proportion of needs met
  const teachThemRatio =
    theirNeeds.length > 0
      ? Math.min(1, youCanTeachThem.length / Math.min(theirNeedsCount, 2))
      : 0;

  const teachMeRatio =
    myNeeds.length > 0
      ? Math.min(1, theyCanTeachYou.length / Math.min(myNeedsCount, 2))
      : 0;

  // 1. Outgoing teaching value (0 - 35 points)
  const outgoingScore = Math.round(teachThemRatio * 35);

  // 2. Incoming learning value (0 - 35 points)
  const incomingScore = Math.round(teachMeRatio * 35);

  // 3. Reciprocal synergy bonus (15 points if both directions have at least 1 match)
  const isReciprocal =
    youCanTeachThem.length > 0 && theyCanTeachYou.length > 0;
  const reciprocalBonus = isReciprocal ? 15 : 0;

  // 4. Logistics & Environment alignment (up to 15 points)
  const sharedStudyTime =
    Boolean(currentUser.preferred_study_time) &&
    currentUser.preferred_study_time === candidate.preferred_study_time;

  const compatibleMode =
    currentUser.preferred_mode === candidate.preferred_mode ||
    currentUser.preferred_mode === 'Hybrid' ||
    candidate.preferred_mode === 'Hybrid';

  const sameDepartment =
    Boolean(currentUser.department) &&
    normalizeSubject(currentUser.department) ===
      normalizeSubject(candidate.department);

  let logisticsScore = 0;
  if (sharedStudyTime) logisticsScore += 8;
  if (compatibleMode) logisticsScore += 5;
  if (sameDepartment) logisticsScore += 2;

  const rawScore =
    outgoingScore + incomingScore + reciprocalBonus + logisticsScore;
  const score = Math.max(0, Math.min(100, rawScore));

  // Build consistent, human-readable explanations for the UI card
  const reasons: string[] = [];

  if (isReciprocal) {
    reasons.push(
      `Two-way skill exchange: they can teach you ${theyCanTeachYou.join(', ')}, and you can teach them ${youCanTeachThem.join(', ')}.`
    );
  } else {
    if (theyCanTeachYou.length > 0) {
      reasons.push(
        `Can help you learn ${theyCanTeachYou.join(', ')} (matches your learning goals).`
      );
    }
    if (youCanTeachThem.length > 0) {
      reasons.push(
        `Needs help with ${youCanTeachThem.join(', ')} (matches your strong subjects).`
      );
    }
  }

  if (sharedStudyTime) {
    reasons.push(
      `Both prefer studying during ${currentUser.preferred_study_time}.`
    );
  }

  if (compatibleMode) {
    if (currentUser.preferred_mode === candidate.preferred_mode) {
      reasons.push(`Shared ${currentUser.preferred_mode.toLowerCase()} study mode preference.`);
    } else {
      reasons.push(`Flexible study mode (${candidate.preferred_mode}).`);
    }
  }

  if (reasons.length === 0) {
    reasons.push(
      'No direct subject overlap yet — update your subjects or explore general peer study.'
    );
  }

  return {
    score,
    youCanTeachThem,
    theyCanTeachYou,
    sharedStudyTime,
    compatibleMode,
    sameDepartment,
    reasons,
    isReciprocal,
  };
}

/**
 * Ranks a list of profiles for `currentUser`, excluding `currentUser` themselves.
 */
export function rankStudyPartners(
  currentUser: StudentProfile,
  allProfiles: StudentProfile[]
): Array<{ profile: StudentProfile; match: MatchBreakdown }> {
  if (!currentUser || !Array.isArray(allProfiles)) return [];

  return allProfiles
    .filter((p) => p.id !== currentUser.id)
    .map((profile) => ({
      profile,
      match: calculateCompatibility(currentUser, profile),
    }))
    .sort((a, b) => b.match.score - a.match.score);
}

/**
 * Calculates how complete a student's profile is (0–100%).
 */
export function calculateProfileCompletion(profile: StudentProfile | null): {
  percentage: number;
  missingFields: string[];
} {
  if (!profile) {
    return {
      percentage: 0,
      missingFields: [
        'Full Name',
        'College',
        'Department',
        'Strong Subjects',
        'Subjects Needing Help',
        'Bio',
      ],
    };
  }

  const checks: Array<{ label: string; valid: boolean }> = [
    { label: 'Full Name', valid: Boolean(profile.full_name?.trim()) },
    { label: 'College Name', valid: Boolean(profile.college?.trim()) },
    { label: 'Department & Year', valid: Boolean(profile.department?.trim() && profile.academic_year) },
    {
      label: 'Strong Subjects (at least 1)',
      valid: Array.isArray(profile.strong_subjects) && profile.strong_subjects.length > 0,
    },
    {
      label: 'Subjects Needing Help (at least 1)',
      valid: Array.isArray(profile.learning_needs) && profile.learning_needs.length > 0,
    },
    {
      label: 'Study Time & Mode',
      valid: Boolean(profile.preferred_study_time && profile.preferred_mode),
    },
    {
      label: 'Short Bio (at least 15 chars)',
      valid: Boolean(profile.bio && profile.bio.trim().length >= 15),
    },
  ];

  const completedCount = checks.filter((c) => c.valid).length;
  const percentage = Math.round((completedCount / checks.length) * 100);
  const missingFields = checks.filter((c) => !c.valid).map((c) => c.label);

  return { percentage, missingFields };
}

/**
 * Built-in verification suite that tests edge cases of the matching algorithm:
 * - Reciprocal two-way match > One-way match
 * - Empty subject arrays handled without NaN or division by zero
 * - Self-matching prevented (score === 0)
 */
export function runMatchingAlgorithmSelfTests(): {
  passed: boolean;
  results: Array<{ name: string; passed: boolean; detail: string }>;
} {
  const studentA: StudentProfile = {
    id: 'test-user-a',
    email: 'a@college.edu',
    full_name: 'Student A',
    college: 'Tech Institute',
    department: 'Computer Science & Engineering',
    academic_year: '1st Year',
    strong_subjects: ['Python Programming', 'Discrete Mathematics'],
    learning_needs: ['Data Structures & Algorithms', 'C Programming'],
    preferred_study_time: 'Evening (6 PM – 10 PM)',
    preferred_mode: 'Hybrid',
    bio: 'First year CSE student.',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const reciprocalPeer: StudentProfile = {
    ...studentA,
    id: 'test-user-b',
    full_name: 'Student B (Reciprocal)',
    strong_subjects: ['Data Structures & Algorithms', 'C Programming'],
    learning_needs: ['Python Programming', 'Discrete Mathematics'],
  };

  const oneWayPeer: StudentProfile = {
    ...studentA,
    id: 'test-user-c',
    full_name: 'Student C (One-Way)',
    strong_subjects: ['Data Structures & Algorithms'],
    learning_needs: ['Operating Systems'],
  };

  const emptyPeer: StudentProfile = {
    ...studentA,
    id: 'test-user-d',
    full_name: 'Student D (Empty Subjects)',
    strong_subjects: [],
    learning_needs: [],
  };

  const resReciprocal = calculateCompatibility(studentA, reciprocalPeer);
  const resOneWay = calculateCompatibility(studentA, oneWayPeer);
  const resEmpty = calculateCompatibility(studentA, emptyPeer);
  const resSelf = calculateCompatibility(studentA, studentA);

  const checks = [
    {
      name: 'Reciprocal 2-way match achieves 95–100 score',
      passed: resReciprocal.score >= 95 && resReciprocal.isReciprocal === true,
      detail: `Score: ${resReciprocal.score}/100 (Reciprocal: ${resReciprocal.isReciprocal})`,
    },
    {
      name: 'Reciprocal match ranks strictly higher than 1-way match',
      passed: resReciprocal.score > resOneWay.score,
      detail: `Reciprocal (${resReciprocal.score}) > One-Way (${resOneWay.score})`,
    },
    {
      name: 'Empty subjects safely handled without division-by-zero or NaN',
      passed: !Number.isNaN(resEmpty.score) && resEmpty.score >= 0 && resEmpty.score <= 20,
      detail: `Empty subject peer score: ${resEmpty.score}/100`,
    },
    {
      name: 'Self-matching is blocked and returns 0',
      passed: resSelf.score === 0,
      detail: `Self-match score: ${resSelf.score}`,
    },
  ];

  return {
    passed: checks.every((c) => c.passed),
    results: checks,
  };
}
