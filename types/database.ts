export type Language = 'en' | 'ne';

export type QuestionType = 'mcq' | 'true_false' | 'fill_blank';

export type QuizDifficulty = 'easy' | 'medium' | 'hard';

export interface ProfileRow {
  id: string;
  email: string;
  role: 'admin';
  created_at: string;
}

export interface CourseRow {
  id: string;
  name_en: string;
  name_ne: string;
  slug: string;
  description_en: string;
  description_ne: string;
  image_url: string | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface SubjectRow {
  id: string;
  course_id: string;
  name_en: string;
  name_ne: string;
  slug: string;
  description_en: string;
  description_ne: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface QuizRow {
  id: string;
  subject_id: string;
  title_en: string;
  title_ne: string;
  slug: string;
  description_en: string;
  description_ne: string;
  instructions_en: string;
  instructions_ne: string;
  difficulty: QuizDifficulty;
  timer_enabled: boolean;
  time_limit_minutes: number | null;
  marks_per_question: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface McqOptions {
  en: [string, string, string, string];
  ne: [string, string, string, string];
}

export type CorrectAnswer =
  | { index: number }
  | { value: boolean }
  | { en: string; ne: string };

export interface AcceptedAnswers {
  en: string[];
  ne: string[];
}

export interface QuestionRow {
  id: string;
  subject_id: string;
  question_type: QuestionType;
  question_en: string;
  question_ne: string;
  options: McqOptions | null;
  correct_answer: CorrectAnswer;
  accepted_answers: AcceptedAnswers | null;
  explanation_en: string;
  explanation_ne: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface QuizQuestionRow {
  id: string;
  quiz_id: string;
  question_id: string;
  display_order: number;
  marks: number;
  created_at: string;
}

export interface QuizSessionRow {
  id: string;
  quiz_id: string;
  started_at: string;
  expires_at: string | null;
  is_submitted: boolean;
  submitted_at: string | null;
  created_at: string;
}
