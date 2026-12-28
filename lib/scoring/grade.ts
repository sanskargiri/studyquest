import type { AcceptedAnswers, CorrectAnswer, Language, McqOptions, QuestionType } from '@/types/database';
import type { QuestionReviewItem, SubmittedAnswerValue } from '@/types/quiz';

/**
 * Normalizes a Fill-in-the-Blank answer:
 * 1. Unicode NFC normalization
 * 2. Trim leading and trailing whitespace
 * 3. Collapse repeated internal whitespace into a single space
 * 4. Case-insensitive comparison (toLowerCase)
 * Does NOT strip punctuation.
 */
export function normalizeFillBlankAnswer(input: string): string {
  return input
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export interface GradeableQuestion {
  id: string;
  question_type: QuestionType;
  question_en: string;
  question_ne: string;
  options: McqOptions | null;
  correct_answer: CorrectAnswer;
  accepted_answers: AcceptedAnswers | null;
  explanation_en: string;
  explanation_ne: string;
  display_order: number;
  marks: number;
}

export interface GradeSummary {
  total_questions: number;
  correct_count: number;
  incorrect_count: number;
  unanswered_count: number;
  obtained_marks: number;
  maximum_marks: number;
  percentage: number;
  reviews: QuestionReviewItem[];
}

function isUnanswered(answer: SubmittedAnswerValue): boolean {
  if (answer === null || answer === undefined) return true;
  if (typeof answer === 'string' && answer.trim().length === 0) return true;
  return false;
}

function getCorrectAnswerDisplay(q: GradeableQuestion): { en: string; ne: string } {
  if (q.question_type === 'mcq' && 'index' in q.correct_answer && q.options) {
    const idx = q.correct_answer.index;
    return {
      en: q.options.en[idx] ?? '',
      ne: q.options.ne[idx] ?? '',
    };
  }
  if (q.question_type === 'true_false' && 'value' in q.correct_answer) {
    return q.correct_answer.value
      ? { en: 'True', ne: 'सत्य' }
      : { en: 'False', ne: 'असत्य' };
  }
  if (q.question_type === 'fill_blank') {
    if ('en' in q.correct_answer && 'ne' in q.correct_answer) {
      return { en: q.correct_answer.en, ne: q.correct_answer.ne };
    }
    return {
      en: q.accepted_answers?.en[0] ?? '',
      ne: q.accepted_answers?.ne[0] ?? '',
    };
  }
  return { en: '', ne: '' };
}

export function gradeQuizAttempt(
  questions: GradeableQuestion[],
  answers: Record<string, SubmittedAnswerValue>,
  language: Language
): GradeSummary {
  const sorted = [...questions].sort((a, b) => a.display_order - b.display_order);

  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  let obtainedMarks = 0;
  let maximumMarks = 0;

  const reviews: QuestionReviewItem[] = sorted.map((q) => {
    const marks = Number(q.marks) || 1;
    maximumMarks += marks;

    const studentAnswer = answers[q.id] ?? null;
    let status: 'correct' | 'incorrect' | 'unanswered' = 'unanswered';
    let earned = 0;

    if (isUnanswered(studentAnswer)) {
      status = 'unanswered';
      unansweredCount += 1;
    } else {
      let isCorrect = false;

      if (q.question_type === 'mcq' && 'index' in q.correct_answer) {
        isCorrect = typeof studentAnswer === 'number' && studentAnswer === q.correct_answer.index;
      } else if (q.question_type === 'true_false' && 'value' in q.correct_answer) {
        isCorrect = typeof studentAnswer === 'boolean' && studentAnswer === q.correct_answer.value;
      } else if (q.question_type === 'fill_blank' && typeof studentAnswer === 'string') {
        const normalizedSubmitted = normalizeFillBlankAnswer(studentAnswer);
        const acceptedForLang = q.accepted_answers?.[language] ?? [];
        const fallbackAccepted =
          acceptedForLang.length > 0
            ? acceptedForLang
            : [...(q.accepted_answers?.en ?? []), ...(q.accepted_answers?.ne ?? [])];

        isCorrect = fallbackAccepted.some(
          (accepted) => normalizeFillBlankAnswer(accepted) === normalizedSubmitted
        );
      }

      if (isCorrect) {
        status = 'correct';
        correctCount += 1;
        earned = marks;
        obtainedMarks += marks;
      } else {
        status = 'incorrect';
        incorrectCount += 1;
      }
    }

    return {
      question_id: q.id,
      question_type: q.question_type,
      question_en: q.question_en,
      question_ne: q.question_ne,
      options: q.options,
      display_order: q.display_order,
      marks,
      obtained_marks: earned,
      status,
      student_answer: studentAnswer,
      correct_answer_display: getCorrectAnswerDisplay(q),
      explanation_en: q.explanation_en,
      explanation_ne: q.explanation_ne,
    };
  });

  const percentage =
    maximumMarks > 0 ? Math.round((obtainedMarks / maximumMarks) * 10000) / 100 : 0;

  return {
    total_questions: sorted.length,
    correct_count: correctCount,
    incorrect_count: incorrectCount,
    unanswered_count: unansweredCount,
    obtained_marks: Math.round(obtainedMarks * 100) / 100,
    maximum_marks: Math.round(maximumMarks * 100) / 100,
    percentage,
    reviews,
  };
}
