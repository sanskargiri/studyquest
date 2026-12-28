import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { jsonError, jsonOk } from '@/lib/utils/api-response';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: { slug: string } }
) {
  try {
    const supabase = createSupabaseAdminClient();

    const { data: course, error } = await supabase
      .from('courses')
      .select('id, name_en, name_ne, slug, description_en, description_ne, image_url, is_published, created_at, updated_at')
      .eq('slug', params.slug)
      .eq('is_published', true)
      .maybeSingle();

    if (error) return jsonError('Failed to load course', 500);
    if (!course) return jsonError('Course not found', 404);

    const { data: subjects, error: subjError } = await supabase
      .from('subjects')
      .select('id, course_id, name_en, name_ne, slug, description_en, description_ne, is_published, created_at, updated_at')
      .eq('course_id', course.id)
      .eq('is_published', true)
      .order('created_at', { ascending: true });

    if (subjError) return jsonError('Failed to load subjects', 500);

    const subjectIds = (subjects ?? []).map((s) => s.id);
    const quizCountMap = new Map<string, number>();

    if (subjectIds.length > 0) {
      const { data: quizzes } = await supabase
        .from('quizzes')
        .select('id, subject_id')
        .in('subject_id', subjectIds)
        .eq('is_published', true);

      for (const q of quizzes ?? []) {
        quizCountMap.set(q.subject_id, (quizCountMap.get(q.subject_id) ?? 0) + 1);
      }
    }

    return jsonOk({
      course: {
        ...course,
        subjects: (subjects ?? []).map((s) => ({
          ...s,
          quiz_count: quizCountMap.get(s.id) ?? 0,
        })),
      },
    });
  } catch {
    return jsonError('Failed to load course', 500);
  }
}
