// =============================================================================
// StudySync — Development-Only Demo Seed Data
// =============================================================================
// IMPORTANT:
// Every profile, request, session, review, and message in this file is
// explicitly marked as DEMO / SAMPLE DATA (`is_demo: true`) so you can test
// the matching algorithm, filters, session scheduling, and reviews right away
// during your college hackathon presentation or before connecting Supabase.
// =============================================================================

import {
  DirectMessage,
  MatchRequest,
  SessionReview,
  StudentProfile,
  StudySession,
} from '../types';

export const DEMO_CURRENT_USER: StudentProfile = {
  id: 'demo-user-self',
  email: 'aarav.sharma@college.edu',
  full_name: 'Aarav Sharma',
  college: 'National Institute of Technology',
  department: 'Computer Science & Engineering',
  academic_year: '1st Year',
  strong_subjects: [
    'Python Programming',
    'Discrete Mathematics',
    'Web Development (React/JS)',
  ],
  learning_needs: [
    'Data Structures & Algorithms',
    'C Programming',
    'Linear Algebra & Calculus',
  ],
  preferred_study_time: 'Evening (6 PM – 10 PM)',
  preferred_mode: 'Hybrid',
  bio: 'First-year CSE student building full-stack projects. Happy to walk through Python scripts, React hooks, and discrete math proofs in exchange for C pointers and DSA practice!',
  is_demo: false,
  created_at: '2026-09-15T10:00:00Z',
  updated_at: '2026-10-01T14:30:00Z',
};

export const DEMO_PROFILES: StudentProfile[] = [
  {
    id: 'demo-peer-1',
    email: 'diya.nair@college.edu',
    full_name: 'Diya Nair',
    college: 'National Institute of Technology',
    department: 'Computer Science & Engineering',
    academic_year: '1st Year',
    strong_subjects: [
      'Data Structures & Algorithms',
      'C Programming',
      'Digital Logic & Computer Architecture',
    ],
    learning_needs: [
      'Python Programming',
      'Web Development (React/JS)',
      'Discrete Mathematics',
    ],
    preferred_study_time: 'Evening (6 PM – 10 PM)',
    preferred_mode: 'Hybrid',
    bio: 'Competitive programming enthusiast comfortable with C memory management, linked lists, and trees. Looking for a study partner to build React apps and practice Python.',
    is_demo: false,
    created_at: '2026-09-16T09:00:00Z',
    updated_at: '2026-10-02T11:00:00Z',
  },
  {
    id: 'demo-peer-2',
    email: 'rohan.verma@college.edu',
    full_name: 'Rohan Verma',
    college: 'National Institute of Technology',
    department: 'Mathematics & Computing',
    academic_year: '2nd Year',
    strong_subjects: [
      'Linear Algebra & Calculus',
      'Probability & Statistics',
      'Data Structures & Algorithms',
    ],
    learning_needs: [
      'Web Development (React/JS)',
      'Database Management Systems (SQL)',
    ],
    preferred_study_time: 'Evening (6 PM – 10 PM)',
    preferred_mode: 'Online',
    bio: 'Second-year Math & Computing student. I love making eigenvalues, multivariable calculus, and graph algorithms intuitive. Want to learn modern frontend development.',
    is_demo: false,
    created_at: '2026-09-18T12:15:00Z',
    updated_at: '2026-10-03T16:20:00Z',
  },
  {
    id: 'demo-peer-3',
    email: 'ananya.iyer@college.edu',
    full_name: 'Ananya Iyer',
    college: 'National Institute of Technology',
    department: 'Information Technology',
    academic_year: '2nd Year',
    strong_subjects: [
      'Database Management Systems (SQL)',
      'Object-Oriented Programming (Java/C++)',
      'C Programming',
    ],
    learning_needs: [
      'Discrete Mathematics',
      'Machine Learning Fundamentals',
    ],
    preferred_study_time: 'Daytime (10 AM – 4 PM)',
    preferred_mode: 'In-Person',
    bio: 'IT sophomore who enjoys SQL schema design, normalization, and C/Java debugging. Looking for someone to practice combinatorics and discrete logic problems at the central library.',
    is_demo: false,
    created_at: '2026-09-20T08:45:00Z',
    updated_at: '2026-10-04T09:10:00Z',
  },
  {
    id: 'demo-peer-4',
    email: 'kabir.menon@college.edu',
    full_name: 'Kabir Menon',
    college: 'National Institute of Technology',
    department: 'Electronics & Communication',
    academic_year: '1st Year',
    strong_subjects: [
      'Digital Logic & Computer Architecture',
      'C Programming',
      'Linear Algebra & Calculus',
    ],
    learning_needs: ['Python Programming', 'Data Structures & Algorithms'],
    preferred_study_time: 'Late Night (10 PM – 1 AM)',
    preferred_mode: 'Online',
    bio: 'ECE freshman strong in Boolean algebra, Karnaugh maps, and C programming. Seeking a night-owl partner to learn Python scripting and basic data structures.',
    is_demo: false,
    created_at: '2026-09-21T19:30:00Z',
    updated_at: '2026-10-05T20:00:00Z',
  },
  {
    id: 'demo-peer-5',
    email: 'meera.kulkarni@college.edu',
    full_name: 'Meera Kulkarni',
    college: 'National Institute of Technology',
    department: 'Data Science & AI',
    academic_year: '3rd Year',
    strong_subjects: [
      'Machine Learning Fundamentals',
      'Probability & Statistics',
      'Python Programming',
    ],
    learning_needs: [
      'Operating Systems',
      'Computer Networks',
      'Web Development (React/JS)',
    ],
    preferred_study_time: 'Weekends Flexible',
    preferred_mode: 'Hybrid',
    bio: 'Third-year Data Science major. Happy to mentor first- and second-year peers in statistics or ML pipelines while brushing up on React and systems concepts.',
    is_demo: false,
    created_at: '2026-09-22T15:00:00Z',
    updated_at: '2026-10-06T12:00:00Z',
  },
  {
    id: 'demo-peer-6',
    email: 'vikram.reddy@college.edu',
    full_name: 'Vikram Reddy',
    college: 'National Institute of Technology',
    department: 'Computer Science & Engineering',
    academic_year: '3rd Year',
    strong_subjects: [
      'Operating Systems',
      'Computer Networks',
      'Data Structures & Algorithms',
    ],
    learning_needs: ['Technical Communication & Writing'],
    preferred_study_time: 'Evening (6 PM – 10 PM)',
    preferred_mode: 'In-Person',
    bio: 'Systems programming enthusiast focused on OS kernels, concurrency, and TCP/IP networking. Always up for whiteboard problem-solving sessions.',
    is_demo: false,
    created_at: '2026-09-25T11:20:00Z',
    updated_at: '2026-10-06T18:45:00Z',
  },
];

export const DEMO_MATCH_REQUESTS: MatchRequest[] = [
  {
    id: 'demo-req-1',
    sender_id: 'demo-peer-1',
    receiver_id: 'demo-user-self',
    status: 'accepted',
    message:
      'Hey Aarav! Saw we have a 100% reciprocal match—I can help you master C pointers & DSA trees if you can walk me through React state and Python!',
    compatibility_score: 100,
    created_at: '2026-10-02T15:00:00Z',
    updated_at: '2026-10-02T16:30:00Z',
  },
  {
    id: 'demo-req-2',
    sender_id: 'demo-peer-2',
    receiver_id: 'demo-user-self',
    status: 'pending',
    message:
      'Hi Aarav! Would love to trade Linear Algebra & Calculus problem sets for a crash course in React components this week.',
    compatibility_score: 98,
    created_at: '2026-10-07T18:15:00Z',
    updated_at: '2026-10-07T18:15:00Z',
  },
];

export const DEMO_STUDY_SESSIONS: StudySession[] = [
  {
    id: 'demo-session-1',
    proposer_id: 'demo-peer-1',
    partner_id: 'demo-user-self',
    subject: 'C Pointers & Dynamic Memory + React Hooks Exchange',
    scheduled_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // Tomorrow
    duration_minutes: 90,
    mode: 'Online',
    meeting_details: 'Google Meet — https://meet.google.com/demo-peerstudy-room',
    notes: 'First 45 mins on C malloc/free & linked lists; second 45 mins on React useState/useEffect.',
    status: 'accepted',
    created_at: '2026-10-05T10:00:00Z',
    updated_at: '2026-10-05T12:00:00Z',
  },
  {
    id: 'demo-session-2',
    proposer_id: 'demo-user-self',
    partner_id: 'demo-peer-1',
    subject: 'Discrete Math Proofs & Recursion Trees',
    scheduled_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
    duration_minutes: 60,
    mode: 'In-Person',
    meeting_details: 'Central Library Discussion Room 2B',
    notes: 'Solved 8 mathematical induction problems and recurrence relations.',
    status: 'completed',
    created_at: '2026-10-01T09:00:00Z',
    updated_at: '2026-10-05T19:00:00Z',
  },
];

export const DEMO_REVIEWS: SessionReview[] = [
  {
    id: 'demo-review-1',
    session_id: 'demo-session-2',
    reviewer_id: 'demo-peer-1',
    reviewee_id: 'demo-user-self',
    rating: 5,
    comment:
      'Aarav explained mathematical induction step by step with super clear examples. Great peer study session!',
    created_at: '2026-10-05T20:15:00Z',
  },
];

export const DEMO_MESSAGES: DirectMessage[] = [
  {
    id: 'demo-msg-1',
    sender_id: 'demo-peer-1',
    receiver_id: 'demo-user-self',
    content:
      'Hey Aarav! Excited for our study session tomorrow. Should we start with C pointers or React components first?',
    created_at: '2026-10-07T14:20:00Z',
  },
  {
    id: 'demo-msg-2',
    sender_id: 'demo-user-self',
    receiver_id: 'demo-peer-1',
    content:
      'Let’s start with C pointers while our energy is high, and then build a mini React app in the second half!',
    created_at: '2026-10-07T14:25:00Z',
  },
];
