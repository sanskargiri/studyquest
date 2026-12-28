import { requireAdmin } from '@/lib/auth/admin';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { jsonError, jsonOk } from '@/lib/utils/api-response';
import { subjectSchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return jsonError('Unauthorized', 401);

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from('subjects')
    .select('*, courses(id, name_en, name_ne, slug)')
    .order('created_at', { ascending: false });

  if (error) return jsonError('Failed to load subjects', 500);
  return jsonOk({ subjects: data ?? [] });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return jsonError('Unauthorized', 401);

  const body = await request.json().catch(() => null);
  const parsed = subjectSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? 'Invalid subject data', 400);
  }

  const supabase = createSupabaseAdminClient();

  // Verify parent course exists
  const { data: course } = await supabase
    .from('courses')
    .select('id')
    .eq('id', parsed.data.course_id)
    .maybeSingle();

  if (!course) {
    return jsonError('Parent course does not exist', 404);
  }

  const { data, error } = await supabase
    .from('subjects')
    .insert(parsed.data)
    .select('*, courses(id, name_en, name_ne, slug)')
    .single();

  if (error) {
    if (error.code === '23505') {
      return jsonError('A subject with this slug already exists in the selected course', 409);
    }
    return jsonError('Failed to create subject', 500);
  }

  return jsonOk({ subject: data }, 201);
}
