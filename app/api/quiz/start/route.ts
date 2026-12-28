import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { jsonError, jsonOk } from '@/lib/utils/api-response';
import { checkRateLimit, getClientIp } from '@/lib/utils/rate-limit';
import { quizStartSchema } from '@/lib/validation/schemas';
import type { PublicQuestion } from '@/types/quiz';
import type { McqOptions, QuestionType } from '@/types/database';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`quiz-start:${ip}`, 25, 60_000);
    if (!rate.allowed) {
      return jsonError(
        `Too many quiz start requests. Please wait ${rate.retryAfterSeconds} seconds.`,
        429
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = quizStartSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? 'Invalid request', 400);
    }

    const supabase = createSupabaseAdminClient();

    const { data: quiz, error: quizError } = await supabase
      .from('quizzes')
      .select(
        `
        id, slug, title_en, title_ne, timer_enabled, time_limit_minutes, marks_per_question, is_published,
        subjects!inner(id, slug, is_published, courses!inner(id, is_published))
      `
      )
      .eq('slug', parsed.data.quizSlug)
      .eq('is_published', true)
      .eq('subjects.is_published', true)
      .eq('subjects.courses.is_published', true)
      .maybeSingle();

    if (quizError) return jsonError('Failed to start quiz', 500);
    if (!quiz) return jsonError('Quiz not found or not published', 404);

    // Fetch ONLY safe public columns from questions (never correct_answer / accepted_answers)
    const { data: qqRows, error: qqError } = await supabase
      .from('quiz_questions')
      .select(
        `
        display_order,
        marks,
        questions!inner(
          id, question_type, question_en, question_ne, options, is_published
        )
      `
      )
      .eq('quiz_id', quiz.id)
      .eq('questions.is_published', true)
      .order('display_order', { ascending: true });

    if (qqError) return jsonError('Failed to load quiz questions', 500);
    if (!qqRows || qqRows.length === 0) {
      return jsonError('This quiz currently has no published questions', 400);
    }

    const now = new Date();
    const expiresAt =
      quiz.timer_enabled && quiz.time_limit_minutes
        ? new Date(now.getTime() + quiz.time_limit_minutes * 60_000)
        : null;

    const { data: session, error: sessionError } = await supabase
      .from('quiz_sessions')
      .insert({
        quiz_id: quiz.id,
        started_at: now.toISOString(),
        expires_at: expiresAt ? expiresAt.toISOString() : null,
      })
      .select('id, started_at, expires_at')
      .single();

    if (sessionError || !session) {
      return jsonError('Failed to create quiz session', 500);
    }

    const questions: PublicQuestion[] = qqRows.map((row) => {
      const q = row.questions as unknown as {
        id: string;
        question_type: QuestionType;
        question_en: string;
        question_ne: string;
        options: McqOptions | null;
      };
      return {
        id: q.id,
        question_type: q.question_type,
        question_en: q.question_en,
        question_ne: q.question_ne,
        options: q.options,
        display_order: row.display_order,
        marks: Number(row.marks || quiz.marks_per_question || 1),
      };
    });

    const subjectObj = quiz.subjects as unknown as { slug: string };

    return jsonOk({
      attemptId: session.id,
      quiz: {
        id: quiz.id,
        slug: quiz.slug,
        title_en: quiz.title_en,
        title_ne: quiz.title_ne,
        timer_enabled: quiz.timer_enabled,
        time_limit_minutes: quiz.time_limit_minutes,
        subject_slug: subjectObj.slug,
      },
      startedAt: session.started_at,
      expiresAt: session.expires_at,
      serverNow: now.toISOString(),
      questions,
    });
  } catch {
    return jsonError('Failed to start quiz', 500);
  }
}
