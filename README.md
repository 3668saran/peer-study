# Peer Study — Find Your Study Partner

> **Tagline:** *Learn Together. Grow Together.*

**Peer Study** is a persistent, security-hardened full-stack peer study partner platform built with **React + Vite, TypeScript, Tailwind CSS, Supabase Auth, and Supabase PostgreSQL**. It matches college students based on complementary academic strengths (`strong_subjects`) and learning needs (`help_subjects`).

---

## 1. Persistent Database Architecture (`supabase/schema.sql`)

All real user accounts, academic profiles, and study partner requests are stored in Supabase PostgreSQL with **forced Row Level Security (RLS)**:

### A. `public.student_profiles`
- `id` (`UUID` Primary Key referencing `auth.users(id) ON DELETE CASCADE`)
- `full_name` (`TEXT NOT NULL`)
- `department` (`TEXT NOT NULL`)
- `year_of_study` (`TEXT NOT NULL`)
- `strong_subjects` (`TEXT[] NOT NULL`)
- `help_subjects` (`TEXT[] NOT NULL`)
- `preferred_study_mode` (`TEXT NOT NULL` — `'Online' | 'In-Person' | 'Hybrid'`)
- `preferred_language` (`TEXT NOT NULL`)
- `bio` (`TEXT NOT NULL`)
- `is_discoverable` (`BOOLEAN NOT NULL DEFAULT TRUE`)
- `college` (`TEXT NOT NULL`)
- `preferred_study_time` (`TEXT NOT NULL`)
- `created_at` & `updated_at` (`TIMESTAMPTZ NOT NULL DEFAULT NOW()`)

### B. `public.study_requests`
- `id` (`UUID` Primary Key `DEFAULT gen_random_uuid()`)
- `requester_id` (`UUID NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE`)
- `recipient_id` (`UUID NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE`)
- `subject` (`TEXT NOT NULL`)
- `proposed_datetime` (`TIMESTAMPTZ`)
- `study_mode` (`TEXT NOT NULL`)
- `message` (`TEXT NOT NULL`)
- `status` (`TEXT NOT NULL` — `'pending' | 'accepted' | 'declined' | 'cancelled' | 'completed'`)
- `compatibility_score` (`INTEGER NOT NULL`)
- `created_at` & `updated_at` (`TIMESTAMPTZ NOT NULL DEFAULT NOW()`)

### C. Additional Persistent Tables
- `public.private_user_settings`: Stores each student's private `email` with owner-only RLS (`auth.uid() = user_id`) so partner search queries never expose private email addresses.
- `public.study_sessions`: Dedicated study session scheduling between accepted partners.
- `public.reviews`: Verified 1–5 star ratings and feedback for completed study sessions.
- `public.messages`: Direct messaging between accepted study partners.

---

## 2. Step-by-Step Supabase Setup Instructions

1. **Create a Supabase Project**
   - Go to [https://supabase.com/dashboard](https://supabase.com/dashboard) and create a new project.

2. **Run the Database Migration (`supabase/schema.sql`)**
   - Open **SQL Editor** in your Supabase Dashboard.
   - Copy and paste the entire contents of `supabase/schema.sql` and click **Run**.
   - This creates all tables, foreign keys, indexes, automatic `updated_at` triggers, the `on_auth_user_created` profile creation trigger, and strict Row Level Security (RLS) policies.

3. **Verify the Schema & RLS Policies (`supabase/test_rls_policies.sql`)**
   - In the Supabase **SQL Editor**, paste and run `supabase/test_rls_policies.sql`.
   - It verifies that `student_profiles` and `study_requests` have all required columns, confirms `student_profiles` does not expose an `email` column, and checks that RLS is enabled on every table.

4. **Configure Environment Variables (`.env`)**
   - Copy `.env.example` to `.env`:
     ```bash
     cp .env.example .env
     ```
   - Fill in your project URL and public anonymous key from **Supabase Dashboard → Project Settings → API**:
     ```env
     VITE_SUPABASE_URL="https://your-project-id.supabase.co"
     VITE_SUPABASE_ANON_KEY="your-public-anon-key-here"
     ```
   - **Security Warning:** Never place your `service_role` secret key or database password in frontend code or `VITE_` environment variables.

5. **Start the Development Server**
   ```bash
   npm install
   npm run dev
   ```

---

## 3. End-to-End Persistence Verification Checklist

1. **Sign Up (`User A`)**: Create a new student account on the Sign Up form. Verify that a new row appears in `auth.users` and `public.student_profiles`.
2. **Edit Profile**: Navigate to **My Profile**, update `strong_subjects`, `help_subjects`, `preferred_language`, or `bio`, and click **Save Changes**. Refresh the browser and log out/in to confirm your changes persist from Supabase PostgreSQL.
3. **Partner Discovery (`User B`)**: Register a second student account with complementary subjects. Open **Discover Partners** and verify that `User A` appears with an explainable compatibility score (and without exposing `User A`'s private email address).
4. **Send & Accept Study Request**: Click **Send Study Request** on a partner card, choose a focus subject, study mode, and optional proposed date/time, and submit. Log in as the recipient, open **Study Requests**, and click **Accept Request** to verify the status updates in `public.study_requests`.
