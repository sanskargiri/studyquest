import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { jsonError, jsonOk } from '@/lib/utils/api-response';
import { checkRateLimit, getClientIp } from '@/lib/utils/rate-limit';
import { quizSubmitSchema } from '@/lib/validation/schemas';
import { gradeQuizAttempt, type GradeableQuestion } from '@/lib/scoring/grade';
import type { AcceptedAnswers, CorrectAnswer, McqOptions, QuestionType } from '@/types/database';

export const dynamic = 'force-dynamic';

const EXPIRY_GRACE_MS = 15_000; // 15s grace for network latency on auto-submit at 0s

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`quiz-submit:${ip}`, 25, 60_000);
    if (!rate.allowed) {
      return jsonError(
        `Too many submission requests. Please wait ${rate.retryAfterSeconds} seconds.`,
        429
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = quizSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? 'Invalid submission payload', 400);
    }

    const { attemptId, language, answers } = parsed.data;
    const supabase = createSupabaseAdminClient();
    const submittedAt = new Date();

    // Atomic update to prevent duplicate submissions
    const { data: claimedSession, error: claimError } = await supabase
      .from('quiz_sessions')
      .update({
        is_submitted: true,
        submitted_at: submittedAt.toISOString(),
      })
      .eq('id', attemptId)
      .eq('is_submitted', false)
      .select('id, quiz_id, started_at, expires_at, submitted_at')
      .maybeSingle();

    if (claimError) {
      return jsonError('Failed to process quiz submission', 500);
    }

    if (!claimedSession) {
      const { data: existing } = await supabase
        .from('quiz_sessions')
        .select('id, is_submitted')
        .eq('id', attemptId)
        .maybeSingle();

      if (!existing) {
        return jsonError('Quiz attempt not found', 404);
      }
      return jsonError('This quiz attempt has already been submitted', 409);
    }

    // Enforce server-side timer expiry
    let completionStatus: 'completed' | 'time_expired' = 'completed';
    if (claimedSession.expires_at) {
      const expiresMs = new Date(claimedSession.expires_at).getTime();
      const submittedMs = submittedAt.getTime();
      if (submittedMs > expiresMs + EXPIRY_GRACE_MS) {
        return jsonError('Quiz time has expired; late submission rejected.', 400);
      }
      if (submittedMs >= expiresMs) {
        completionStatus = 'time_expired';
      }
    }

    const { data: quiz, error: quizError } = await supabase
      .from('quizzes')
      .select(
        `
        id, slug, title_en, title_ne, marks_per_question,
        subjects!inner(slug, name_en, name_ne)
      `
      )
      .eq('id', claimedSession.quiz_id)
      .single();

    if (quizError || !quiz) {
      return jsonError('Quiz not found', 404);
    }

    const { data: qqRows, error: qqError } = await supabase
      .from('quiz_questions')
      .select(
        `
        display_order,
        marks,
        questions!inner(
          id, question_type, question_en, question_ne, options,
          correct_answer, accepted_answers, explanation_en, explanation_ne, is_published
        )
      `
      )
      .eq('quiz_id', quiz.id)
      .eq('questions.is_published', true)
      .order('display_order', { ascending: true });

    if (qqError || !qqRows) {
      return jsonError('Failed to grade quiz', 500);
    }

    const gradeableQuestions: GradeableQuestion[] = qqRows.map((row) => {
      const q = row.questions as unknown as {
        id: string;
        question_type: QuestionType;
        question_en: string;
        question_ne: string;
        options: McqOptions | null;
        correct_answer: CorrectAnswer;
        accepted_answers: AcceptedAnswers | null;
        explanation_en: string;
        explanation_ne: string;
      };
      return {
        id: q.id,
        question_type: q.question_type,
        question_en: q.question_en,
        question_ne: q.question_ne,
        options: q.options,
        correct_answer: q.correct_answer,
        accepted_answers: q.accepted_answers,
        explanation_en: q.explanation_en,
        explanation_ne: q.explanation_ne,
        display_order: row.display_order,
        marks: Number(row.marks || quiz.marks_per_question || 1),
      };
    });

    const summary = gradeQuizAttempt(gradeableQuestions, answers, language);
    const startedMs = new Date(claimedSession.started_at).getTime();
    const timeTakenSeconds = Math.max(0, Math.round((submittedAt.getTime() - startedMs) / 1000));
    const subjectObj = quiz.subjects as unknown as {
      slug: string;
      name_en: string;
      name_ne: string;
    };

    return jsonOk({
      attemptId: claimedSession.id,
      quiz: {
        id: quiz.id,
        slug: quiz.slug,
        title_en: quiz.title_en,
        title_ne: quiz.title_ne,
        subject_slug: subjectObj.slug,
        subject_name_en: subjectObj.name_en,
        subject_name_ne: subjectObj.name_ne,
      },
      ...summary,
      completion_status: completionStatus,
      time_taken_seconds: timeTakenSeconds,
    });
  } catch {
    return jsonError('Failed to submit quiz', 500);
  }
}
