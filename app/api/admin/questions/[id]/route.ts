import { requireAdmin } from '@/lib/auth/admin';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { jsonError, jsonOk } from '@/lib/utils/api-response';
import { questionSchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return jsonError('Unauthorized', 401);

  const body = await request.json().catch(() => null);
  const parsed = questionSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? 'Invalid question data', 400);
  }

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from('questions')
    .update({
      ...parsed.data,
      options: parsed.data.question_type === 'mcq' ? parsed.data.options : null,
      accepted_answers:
        parsed.data.question_type === 'fill_blank' ? parsed.data.accepted_answers : null,
    })
    .eq('id', params.id)
    .select('*, subjects(id, name_en, name_ne, course_id, courses(id, name_en, name_ne))')
    .maybeSingle();

  if (error) return jsonError('Failed to update question', 500);
  if (!data) return jsonError('Question not found', 404);

  return jsonOk({ question: data });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return jsonError('Unauthorized', 401);

  const supabase = createSupabaseAdminClient();

  const { count } = await supabase
    .from('quiz_questions')
    .select('id', { count: 'exact', head: true })
    .eq('question_id', params.id);

  if ((count ?? 0) > 0) {
    return jsonError(
      `Cannot delete question because it is currently used in ${count} quiz(zes). Remove it from those quizzes first.`,
      409
    );
  }

  const { error } = await supabase.from('questions').delete().eq('id', params.id);
  if (error) return jsonError('Failed to delete question', 500);

  return jsonOk({ deleted: true });
}
