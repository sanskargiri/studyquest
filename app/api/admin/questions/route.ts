import { requireAdmin } from '@/lib/auth/admin';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { jsonError, jsonOk } from '@/lib/utils/api-response';
import { questionSchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return jsonError('Unauthorized', 401);

  const { searchParams } = new URL(request.url);
  const subjectId = searchParams.get('subjectId');
  const questionType = searchParams.get('questionType');

  const supabase = createSupabaseAdminClient();
  let query = supabase
    .from('questions')
    .select('*, subjects(id, name_en, name_ne, course_id, courses(id, name_en, name_ne))')
    .order('created_at', { ascending: false });

  if (subjectId) {
    query = query.eq('subject_id', subjectId);
  }
  if (questionType && ['mcq', 'true_false', 'fill_blank'].includes(questionType)) {
    query = query.eq('question_type', questionType);
  }

  const { data, error } = await query;
  if (error) return jsonError('Failed to load questions', 500);

  return jsonOk({ questions: data ?? [] });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return jsonError('Unauthorized', 401);

  const body = await request.json().catch(() => null);
  const parsed = questionSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? 'Invalid question data', 400);
  }

  const supabase = createSupabaseAdminClient();
  const { data: subject } = await supabase
    .from('subjects')
    .select('id')
    .eq('id', parsed.data.subject_id)
    .maybeSingle();

  if (!subject) {
    return jsonError('Selected subject does not exist', 404);
  }

  const { data, error } = await supabase
    .from('questions')
    .insert({
      ...parsed.data,
      options: parsed.data.question_type === 'mcq' ? parsed.data.options : null,
      accepted_answers:
        parsed.data.question_type === 'fill_blank' ? parsed.data.accepted_answers : null,
    })
    .select('*, subjects(id, name_en, name_ne, course_id, courses(id, name_en, name_ne))')
    .single();

  if (error) return jsonError('Failed to create question', 500);

  return jsonOk({ question: data }, 201);
}
