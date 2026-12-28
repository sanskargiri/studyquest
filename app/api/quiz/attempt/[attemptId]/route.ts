import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { jsonError, jsonOk } from '@/lib/utils/api-response';
import type { PublicQuestion } from '@/types/quiz';
import type { McqOptions, QuestionType } from '@/types/database';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: { attemptId: string } }
) {
  try {
    const supabase = createSupabaseAdminClient();

    const { data: session, error: sessionError } = await supabase
      .from('quiz_sessions')
      .select('id, quiz_id, started_at, expires_at, is_submitted')
      .eq('id', params.attemptId)
      .maybeSingle();

    if (sessionError) return jsonError('Failed to load quiz attempt', 500);
    if (!session) return jsonError('Quiz attempt not found', 404);
    if (session.is_submitted) {
      return jsonError('This quiz attempt has already been submitted', 409);
    }

    const { data: quiz, error: quizError } = await supabase
      .from('quizzes')
      .select(
        `
        id, slug, title_en, title_ne, timer_enabled, time_limit_minutes, marks_per_question, is_published,
        subjects!inner(id, slug, is_published, courses!inner(id, is_published))
      `
      )
      .eq('id', session.quiz_id)
      .eq('is_published', true)
      .maybeSingle();

    if (quizError || !quiz) return jsonError('Quiz is no longer available', 404);

    // Fetch ONLY safe public columns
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

    const questions: PublicQuestion[] = (qqRows ?? []).map((row) => {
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
      serverNow: new Date().toISOString(),
      questions,
    });
  } catch {
    return jsonError('Failed to load quiz attempt', 500);
  }
}
