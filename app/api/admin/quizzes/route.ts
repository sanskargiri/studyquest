import { requireAdmin } from '@/lib/auth/admin';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { jsonError, jsonOk } from '@/lib/utils/api-response';
import { quizSchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return jsonError('Unauthorized', 401);

  const supabase = createSupabaseAdminClient();
  const { data: quizzes, error } = await supabase
    .from('quizzes')
    .select('*, subjects(id, name_en, name_ne, course_id, courses(id, name_en, name_ne))')
    .order('created_at', { ascending: false });

  if (error) return jsonError('Failed to load quizzes', 500);

  const { data: qq } = await supabase.from('quiz_questions').select('quiz_id');
  const countMap = new Map<string, number>();
  for (const row of qq ?? []) {
    countMap.set(row.quiz_id, (countMap.get(row.quiz_id) ?? 0) + 1);
  }

  return jsonOk({
    quizzes: (quizzes ?? []).map((q) => ({
      ...q,
      question_count: countMap.get(q.id) ?? 0,
    })),
  });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return jsonError('Unauthorized', 401);

  const body = await request.json().catch(() => null);
  const parsed = quizSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? 'Invalid quiz data', 400);
  }

  // A new quiz cannot be published immediately because it has no questions yet
  if (parsed.data.is_published) {
    return jsonError(
      'Save the quiz as a draft first, assign at least one valid question, and then publish it.',
      400
    );
  }

  const supabase = createSupabaseAdminClient();
  const { data: subject } = await supabase
    .from('subjects')
    .select('id')
    .eq('id', parsed.data.subject_id)
    .maybeSingle();

  if (!subject) {
    return jsonError('Parent subject does not exist', 404);
  }

  const payload = {
    ...parsed.data,
    time_limit_minutes: parsed.data.timer_enabled ? parsed.data.time_limit_minutes ?? 10 : null,
  };

  const { data, error } = await supabase
    .from('quizzes')
    .insert(payload)
    .select('*, subjects(id, name_en, name_ne, course_id, courses(id, name_en, name_ne))')
    .single();

  if (error) {
    if (error.code === '23505') {
      return jsonError('A quiz with this slug already exists', 409);
    }
    return jsonError('Failed to create quiz', 500);
  }

  return jsonOk({ quiz: { ...data, question_count: 0 } }, 201);
}
