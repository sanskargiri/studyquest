import type { McqOptions, QuestionType, QuizDifficulty } from './database';

export interface PublicQuizSummary {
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
  question_count: number;
  total_marks: number;
  question_types: QuestionType[];
  subject?: {
    id: string;
    name_en: string;
    name_ne: string;
    slug: string;
    course?: {
      id: string;
      name_en: string;
      name_ne: string;
      slug: string;
    };
  };
}

/** Public question payload sent to students BEFORE submission (no answer keys!). */
export interface PublicQuestion {
  id: string;
  question_type: QuestionType;
  question_en: string;
  question_ne: string;
  options: McqOptions | null;
  display_order: number;
  marks: number;
}

export interface QuizAttemptPayload {
  attemptId: string;
  quiz: {
    id: string;
    slug: string;
    title_en: string;
    title_ne: string;
    timer_enabled: boolean;
    time_limit_minutes: number | null;
    subject_slug: string;
  };
  startedAt: string;
  expiresAt: string | null;
  serverNow: string;
  questions: PublicQuestion[];
}

export type SubmittedAnswerValue = number | boolean | string | null;

export interface QuestionReviewItem {
  question_id: string;
  question_type: QuestionType;
  question_en: string;
  question_ne: string;
  options: McqOptions | null;
  display_order: number;
  marks: number;
  obtained_marks: number;
  status: 'correct' | 'incorrect' | 'unanswered';
  student_answer: SubmittedAnswerValue;
  correct_answer_display: {
    en: string;
    ne: string;
  };
  explanation_en: string;
  explanation_ne: string;
}

export interface QuizResultPayload {
  attemptId: string;
  quiz: {
    id: string;
    slug: string;
    title_en: string;
    title_ne: string;
    subject_slug: string;
    subject_name_en: string;
    subject_name_ne: string;
  };
  total_questions: number;
  correct_count: number;
  incorrect_count: number;
  unanswered_count: number;
  obtained_marks: number;
  maximum_marks: number;
  percentage: number;
  completion_status: 'completed' | 'time_expired';
  time_taken_seconds: number;
  reviews: QuestionReviewItem[];
}
