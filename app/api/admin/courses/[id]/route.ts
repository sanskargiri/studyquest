import { requireAdmin } from '@/lib/auth/admin';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { jsonError, jsonOk } from '@/lib/utils/api-response';
import { courseSchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return jsonError('Unauthorized', 401);

  const body = await request.json().catch(() => null);
  const parsed = courseSchema.partial().safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? 'Invalid course update data', 400);
  }

  const supabase = createSupabaseAdminClient();
  const updateData = {
    ...parsed.data,
    ...(parsed.data.image_url === '' ? { image_url: null } : {}),
  };

  const { data, error } = await supabase
    .from('courses')
    .update(updateData)
    .eq('id', params.id)
    .select('*')
    .maybeSingle();

  if (error) {
    if (error.code === '23505') {
      return jsonError('A course with this slug already exists', 409);
    }
    return jsonError('Failed to update course', 500);
  }
  if (!data) return jsonError('Course not found', 404);

  return jsonOk({ course: data });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return jsonError('Unauthorized', 401);

  const supabase = createSupabaseAdminClient();

  // Check dependency: subjects under this course
  const { count: subjectCount, error: countError } = await supabase
    .from('subjects')
    .select('id', { count: 'exact', head: true })
    .eq('course_id', params.id);

  if (countError) return jsonError('Failed to check course dependencies', 500);
  if ((subjectCount ?? 0) > 0) {
    return jsonError(
      `Cannot delete course because it contains ${subjectCount} subject(s). Delete or reassign those subjects first.`,
      409
    );
  }

  const { error } = await supabase.from('courses').delete().eq('id', params.id);
  if (error) return jsonError('Failed to delete course', 500);

  return jsonOk({ deleted: true });
}
