# StudyQuest — Learn More. Practice Better.

StudyQuest is a bilingual (English & Nepali) public educational quiz web application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **shadcn/ui-style Radix components**, and **Supabase (PostgreSQL + Auth + RLS)**.

- **Students** can browse courses, subjects, and quizzes, attempt MCQ, True/False, and Fill-in-the-Blank quizzes with optional server-synced timers, and view instant results with answer reviews and explanations — **no account required**.
- **Administrators** log in securely via Supabase Auth to manually author and manage bilingual courses, subjects, quizzes, and questions. No AI question generation or student result persistence is used.

---

## 1. Prerequisites

- **Node.js 18.18+** (LTS recommended) and **npm**
- A **Supabase** account and project ([supabase.com](https://supabase.com))
- A **GitHub** account and **Vercel** account for free deployment

---

## 2. Local Installation

```bash
npm install
```

Copy `.env.example` to `.env.local` and fill in your Supabase project credentials:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
```

> **Security:** Never commit `.env.local` or expose `SUPABASE_SERVICE_ROLE_KEY` in client-side code.

---

## 3. Supabase Database Setup

1. Open your Supabase project dashboard and go to **SQL Editor**.
2. Run the migration files in order:
   - [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql)
   - [`supabase/migrations/002_rls_policies.sql`](supabase/migrations/002_rls_policies.sql)
3. *(Optional)* Run [`supabase/seed.sql`](supabase/seed.sql) to populate sample bilingual courses, subjects, questions, and quizzes.

---

## 4. Provisioning the Initial Administrator

StudyQuest has **no public admin signup**. Create your administrator account manually:

1. In Supabase Dashboard, go to **Authentication → Users → Add user** (create a user with email & password, and auto-confirm it).
2. Copy the new user's **UUID** from the Users table.
3. Run the following SQL in the **SQL Editor**:

```sql
INSERT INTO public.profiles (id, email, role)
VALUES ('YOUR-USER-UUID-HERE', 'admin@example.com', 'admin');
```

Now you can sign in at `/admin/login`.

---

## 5. Running & Verifying Locally

```bash
# TypeScript check
npm run typecheck

# Production build check
npm run build

# Start development server
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## 6. Free Deployment (GitHub + Vercel)

1. Push this repository to a GitHub repository named `studyquest`.
2. In [Vercel](https://vercel.com), click **Add New Project** and import the `studyquest` repository.
3. Add the three environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) in Vercel Project Settings.
4. Deploy.
5. In Supabase Dashboard → **Authentication → URL Configuration**, add your deployed Vercel URL (e.g., `https://studyquest.vercel.app/**`) to **Redirect URLs**.
