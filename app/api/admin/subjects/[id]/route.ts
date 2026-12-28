import { requireAdmin } from '@/lib/auth/admin';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { jsonError, jsonOk } from '@/lib/utils/api-response';
import { subjectSchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return jsonError('Unauthorized', 401);

  const body = await request.json().catch(() => null);
  const parsed = subjectSchema.partial().safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? 'Invalid subject update data', 400);
  }

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from('subjects')
    .update(parsed.data)
    .eq('id', params.id)
    .select('*, courses(id, name_en, name_ne, slug)')
    .maybeSingle();

  if (error) {
    if (error.code === '23505') {
      return jsonError('A subject with this slug already exists in this course', 409);
    }
    return jsonError('Failed to update subject', 500);
  }
  if (!data) return jsonError('Subject not found', 404);

  return jsonOk({ subject: data });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return jsonError('Unauthorized', 401);

  const supabase = createSupabaseAdminClient();

  const [{ count: quizCount }, { count: questionCount }] = await Promise.all([
    supabase.from('quizzes').select('id', { count: 'exact', head: true }).eq('subject_id', params.id),
    supabase.from('questions').select('id', { count: 'exact', head: true }).eq('subject_id', params.id),
  ]);

  if ((quizCount ?? 0) > 0 || (questionCount ?? 0) > 0) {
    return jsonError(
      `Cannot delete subject because it has ${quizCount ?? 0} quiz(zes) and ${questionCount ?? 0} question(s).`,
      409
    );
  }

  const { error } = await supabase.from('subjects').delete().eq('id', params.id);
  if (error) return jsonError('Failed to delete subject', 500);

  return jsonOk({ deleted: true });
}
