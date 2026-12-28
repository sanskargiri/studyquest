import { requireAdmin } from '@/lib/auth/admin';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { jsonError, jsonOk } from '@/lib/utils/api-response';
import { quizQuestionsAssignSchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return jsonError('Unauthorized', 401);

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from('quiz_questions')
    .select('id, quiz_id, question_id, display_order, marks, questions(*)')
    .eq('quiz_id', params.id)
    .order('display_order', { ascending: true });

  if (error) return jsonError('Failed to load quiz questions', 500);
  return jsonOk({ items: data ?? [] });
}

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return jsonError('Unauthorized', 401);

  const body = await request.json().catch(() => null);
  const parsed = quizQuestionsAssignSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? 'Invalid quiz question list', 400);
  }

  const supabase = createSupabaseAdminClient();

  const { data: quiz } = await supabase
    .from('quizzes')
    .select('id, is_published')
    .eq('id', params.id)
    .maybeSingle();

  if (!quiz) return jsonError('Quiz not found', 404);

  if (quiz.is_published && parsed.data.items.length === 0) {
    return jsonError('Cannot remove all questions from a published quiz. Unpublish it first.', 400);
  }

  // Replace quiz_questions for this quiz cleanly
  const { error: delError } = await supabase
    .from('quiz_questions')
    .delete()
    .eq('quiz_id', params.id);

  if (delError) return jsonError('Failed to update quiz questions', 500);

  if (parsed.data.items.length > 0) {
    const rows = parsed.data.items.map((item) => ({
      quiz_id: params.id,
      question_id: item.question_id,
      display_order: item.display_order,
      marks: item.marks,
    }));

    const { error: insError } = await supabase.from('quiz_questions').insert(rows);
    if (insError) return jsonError('Failed to save assigned questions', 500);
  }

  return jsonOk({ updated: true, count: parsed.data.items.length });
}
