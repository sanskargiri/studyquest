import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { jsonError, jsonOk } from '@/lib/utils/api-response';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: { slug: string } }
) {
  try {
    const supabase = createSupabaseAdminClient();

    const { data: subject, error } = await supabase
      .from('subjects')
      .select(
        'id, course_id, name_en, name_ne, slug, description_en, description_ne, is_published, courses!inner(id, name_en, name_ne, slug, is_published)'
      )
      .eq('slug', params.slug)
      .eq('is_published', true)
      .eq('courses.is_published', true)
      .maybeSingle();

    if (error) return jsonError('Failed to load subject', 500);
    if (!subject) return jsonError('Subject not found', 404);

    const { data: quizzes, error: quizError } = await supabase
      .from('quizzes')
      .select(
        'id, subject_id, title_en, title_ne, slug, description_en, description_ne, difficulty, timer_enabled, time_limit_minutes, marks_per_question, is_published, created_at'
      )
      .eq('subject_id', subject.id)
      .eq('is_published', true)
      .order('created_at', { ascending: false });

    if (quizError) return jsonError('Failed to load quizzes', 500);

    const quizIds = (quizzes ?? []).map((q) => q.id);
    const questionCountMap = new Map<string, number>();

    if (quizIds.length > 0) {
      const { data: qq } = await supabase
        .from('quiz_questions')
        .select('quiz_id')
        .in('quiz_id', quizIds);

      for (const row of qq ?? []) {
        questionCountMap.set(row.quiz_id, (questionCountMap.get(row.quiz_id) ?? 0) + 1);
      }
    }

    return jsonOk({
      subject,
      quizzes: (quizzes ?? []).map((q) => ({
        ...q,
        question_count: questionCountMap.get(q.id) ?? 0,
      })),
    });
  } catch {
    return jsonError('Failed to load subject', 500);
  }
}
