-- StudyQuest Initial Database Schema
-- Migration: 001_initial_schema.sql

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Generic updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. profiles: Admin profile and role information
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. courses
CREATE TABLE IF NOT EXISTS public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_en TEXT NOT NULL CHECK (char_length(trim(name_en)) > 0),
  name_ne TEXT NOT NULL CHECK (char_length(trim(name_ne)) > 0),
  slug TEXT NOT NULL UNIQUE CHECK (char_length(trim(slug)) > 0),
  description_en TEXT NOT NULL DEFAULT '',
  description_ne TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_courses_published ON public.courses (is_published);
CREATE INDEX IF NOT EXISTS idx_courses_slug ON public.courses (slug);

CREATE TRIGGER trg_courses_updated_at
  BEFORE UPDATE ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. subjects
CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE RESTRICT,
  name_en TEXT NOT NULL CHECK (char_length(trim(name_en)) > 0),
  name_ne TEXT NOT NULL CHECK (char_length(trim(name_ne)) > 0),
  slug TEXT NOT NULL CHECK (char_length(trim(slug)) > 0),
  description_en TEXT NOT NULL DEFAULT '',
  description_ne TEXT NOT NULL DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_subjects_course_slug UNIQUE (course_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_subjects_course_id ON public.subjects (course_id);
CREATE INDEX IF NOT EXISTS idx_subjects_slug ON public.subjects (slug);
CREATE INDEX IF NOT EXISTS idx_subjects_published ON public.subjects (is_published);

CREATE TRIGGER trg_subjects_updated_at
  BEFORE UPDATE ON public.subjects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. quizzes
CREATE TABLE IF NOT EXISTS public.quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT,
  title_en TEXT NOT NULL CHECK (char_length(trim(title_en)) > 0),
  title_ne TEXT NOT NULL CHECK (char_length(trim(title_ne)) > 0),
  slug TEXT NOT NULL UNIQUE CHECK (char_length(trim(slug)) > 0),
  description_en TEXT NOT NULL DEFAULT '',
  description_ne TEXT NOT NULL DEFAULT '',
  instructions_en TEXT NOT NULL DEFAULT '',
  instructions_ne TEXT NOT NULL DEFAULT '',
  difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  timer_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  time_limit_minutes INTEGER,
  marks_per_question NUMERIC(6, 2) NOT NULL DEFAULT 1 CHECK (marks_per_question > 0),
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_quiz_timer_positive CHECK (
    timer_enabled = FALSE OR (time_limit_minutes IS NOT NULL AND time_limit_minutes > 0)
  )
);

CREATE INDEX IF NOT EXISTS idx_quizzes_subject_id ON public.quizzes (subject_id);
CREATE INDEX IF NOT EXISTS idx_quizzes_slug ON public.quizzes (slug);
CREATE INDEX IF NOT EXISTS idx_quizzes_published ON public.quizzes (is_published);

CREATE TRIGGER trg_quizzes_updated_at
  BEFORE UPDATE ON public.quizzes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. questions
CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT,
  question_type TEXT NOT NULL CHECK (question_type IN ('mcq', 'true_false', 'fill_blank')),
  question_en TEXT NOT NULL CHECK (char_length(trim(question_en)) > 0),
  question_ne TEXT NOT NULL CHECK (char_length(trim(question_ne)) > 0),
  options JSONB,
  correct_answer JSONB NOT NULL,
  accepted_answers JSONB,
  explanation_en TEXT NOT NULL DEFAULT '',
  explanation_ne TEXT NOT NULL DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_questions_subject_id ON public.questions (subject_id);
CREATE INDEX IF NOT EXISTS idx_questions_type ON public.questions (question_type);
CREATE INDEX IF NOT EXISTS idx_questions_published ON public.questions (is_published);

CREATE TRIGGER trg_questions_updated_at
  BEFORE UPDATE ON public.questions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. quiz_questions (junction table)
CREATE TABLE IF NOT EXISTS public.quiz_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE RESTRICT,
  display_order INTEGER NOT NULL CHECK (display_order > 0),
  marks NUMERIC(6, 2) NOT NULL DEFAULT 1 CHECK (marks > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_quiz_question UNIQUE (quiz_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz_order ON public.quiz_questions (quiz_id, display_order);

-- 7. quiz_sessions (ephemeral server-side timer & duplicate-submission guard; no student identity or score history)
CREATE TABLE IF NOT EXISTS public.quiz_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  is_submitted BOOLEAN NOT NULL DEFAULT FALSE,
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quiz_sessions_quiz_id ON public.quiz_sessions (quiz_id);
CREATE INDEX IF NOT EXISTS idx_quiz_sessions_created_at ON public.quiz_sessions (created_at);
