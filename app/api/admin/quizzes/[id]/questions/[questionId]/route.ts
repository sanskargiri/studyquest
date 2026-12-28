import { requireAdmin } from '@/lib/auth/admin';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { jsonError, jsonOk } from '@/lib/utils/api-response';

export const dynamic = 'force-dynamic';

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string; questionId: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return jsonError('Unauthorized', 401);

  const supabase = createSupabaseAdminClient();

  const { data: quiz } = await supabase
    .from('quizzes')
    .select('id, is_published')
    .eq('id', params.id)
    .maybeSingle();

  if (!quiz) return jsonError('Quiz not found', 404);

  if (quiz.is_published) {
    const { count } = await supabase
      .from('quiz_questions')
      .select('id', { count: 'exact', head: true })
      .eq('quiz_id', params.id);

    if ((count ?? 0) <= 1) {
      return jsonError(
        'Cannot remove the last question from a published quiz. Unpublish the quiz first.',
        400
      );
    }
  }

  const { error } = await supabase
    .from('quiz_questions')
    .delete()
    .eq('quiz_id', params.id)
    .eq('question_id', params.questionId);

  if (error) return jsonError('Failed to remove question from quiz', 500);
  return jsonOk({ deleted: true });
}
