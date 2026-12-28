import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { jsonError, jsonOk } from '@/lib/utils/api-response';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = createSupabaseAdminClient();

    const { data: courses, error } = await supabase
      .from('courses')
      .select('id, name_en, name_ne, slug, description_en, description_ne, image_url, is_published, created_at, updated_at')
      .eq('is_published', true)
      .order('created_at', { ascending: false });

    if (error) {
      return jsonError('Failed to load courses', 500);
    }

    const { data: subjects } = await supabase
      .from('subjects')
      .select('id, course_id')
      .eq('is_published', true);

    const countMap = new Map<string, number>();
    for (const s of subjects ?? []) {
      countMap.set(s.course_id, (countMap.get(s.course_id) ?? 0) + 1);
    }

    const enriched = (courses ?? []).map((c) => ({
      ...c,
      subject_count: countMap.get(c.id) ?? 0,
    }));

    return jsonOk({ courses: enriched });
  } catch {
    return jsonError('Failed to load courses', 500);
  }
}
