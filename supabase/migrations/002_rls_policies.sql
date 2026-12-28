-- StudyQuest Row Level Security Policies
-- Migration: 002_rls_policies.sql

-- Helper function: verify authenticated user is an authorized admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_sessions ENABLE ROW LEVEL SECURITY;

-- PROFILES: Admin can read own profile; no public inserts/updates/deletes
CREATE POLICY "Admins can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id AND role = 'admin');

-- COURSES: Public can read published courses; admin has full access
CREATE POLICY "Public can view published courses"
  ON public.courses FOR SELECT
  TO anon, authenticated
  USING (is_published = TRUE);

CREATE POLICY "Admins can manage courses"
  ON public.courses FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- SUBJECTS: Public can read published subjects under published courses; admin has full access
CREATE POLICY "Public can view published subjects"
  ON public.subjects FOR SELECT
  TO anon, authenticated
  USING (
    is_published = TRUE
    AND EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = subjects.course_id AND c.is_published = TRUE
    )
  );

CREATE POLICY "Admins can manage subjects"
  ON public.subjects FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- QUIZZES: Public can read published quizzes under published subjects/courses; admin has full access
CREATE POLICY "Public can view published quizzes"
  ON public.quizzes FOR SELECT
  TO anon, authenticated
  USING (
    is_published = TRUE
    AND EXISTS (
      SELECT 1
      FROM public.subjects s
      JOIN public.courses c ON c.id = s.course_id
      WHERE s.id = quizzes.subject_id
        AND s.is_published = TRUE
        AND c.is_published = TRUE
    )
  );

CREATE POLICY "Admins can manage quizzes"
  ON public.quizzes FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- QUESTIONS: NEVER expose directly to anon (protects correct_answer & accepted_answers).
-- Public endpoints read safe question columns via server-side service role.
CREATE POLICY "Admins can manage questions"
  ON public.questions FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- QUIZ_QUESTIONS: Public can read mapping for published quizzes; admin has full access
CREATE POLICY "Public can view published quiz questions"
  ON public.quiz_questions FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.quizzes q
      JOIN public.subjects s ON s.id = q.subject_id
      JOIN public.courses c ON c.id = s.course_id
      WHERE q.id = quiz_questions.quiz_id
        AND q.is_published = TRUE
        AND s.is_published = TRUE
        AND c.is_published = TRUE
    )
  );

CREATE POLICY "Admins can manage quiz_questions"
  ON public.quiz_questions FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- QUIZ_SESSIONS: Server-only via service role (no public or client policies)
CREATE POLICY "Admins can view quiz_sessions"
  ON public.quiz_sessions FOR SELECT
  TO authenticated
  USING (public.is_admin());
