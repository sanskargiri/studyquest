import { requireAdmin } from '@/lib/auth/admin';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { jsonError, jsonOk } from '@/lib/utils/api-response';
import { quizUpdateSchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return jsonError('Unauthorized', 401);

  const body = await request.json().catch(() => null);
  const parsed = quizUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? 'Invalid quiz update data', 400);
  }

  const supabase = createSupabaseAdminClient();

  const { data: existing, error: fetchError } = await supabase
    .from('quizzes')
    .select('*')
    .eq('id', params.id)
    .maybeSingle();

  if (fetchError) return jsonError('Failed to load quiz', 500);
  if (!existing) return jsonError('Quiz not found', 404);

  const mergedTimerEnabled = parsed.data.timer_enabled ?? existing.timer_enabled;
  const mergedTimeLimit =
    parsed.data.time_limit_minutes !== undefined
      ? parsed.data.time_limit_minutes
      : existing.time_limit_minutes;

  if (mergedTimerEnabled && (!mergedTimeLimit || mergedTimeLimit <= 0)) {
    return jsonError('Time limit in minutes must be positive when timer is enabled', 400);
  }

  const willPublish = parsed.data.is_published ?? existing.is_published;
  if (willPublish) {
    const titleEn = parsed.data.title_en ?? existing.title_en;
    const titleNe = parsed.data.title_ne ?? existing.title_ne;
    if (!titleEn?.trim() || !titleNe?.trim()) {
      return jsonError('Both English and Nepali titles are required before publishing', 400);
    }

    const { count: validQuestionCount } = await supabase
      .from('quiz_questions')
      .select('id, questions!inner(is_published)', { count: 'exact', head: true })
      .eq('quiz_id', params.id)
      .eq('questions.is_published', true);

    if (!validQuestionCount || validQuestionCount === 0) {
      return jsonError('Cannot publish a quiz with no valid published questions', 400);
    }
  }

  const updatePayload = {
    ...parsed.data,
    time_limit_minutes: mergedTimerEnabled ? mergedTimeLimit : null,
  };

  const { data, error } = await supabase
    .from('quizzes')
    .update(updatePayload)
    .eq('id', params.id)
    .select('*, subjects(id, name_en, name_ne, course_id, courses(id, name_en, name_ne))')
    .single();

  if (error) {
    if (error.code === '23505') {
      return jsonError('A quiz with this slug already exists', 409);
    }
    return jsonError('Failed to update quiz', 500);
  }

  return jsonOk({ quiz: data });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return jsonError('Unauthorized', 401);

  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.from('quizzes').delete().eq('id', params.id);
  if (error) return jsonError('Failed to delete quiz', 500);

  return jsonOk({ deleted: true });
}
