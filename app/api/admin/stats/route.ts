import { requireAdmin } from '@/lib/auth/admin';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { jsonError, jsonOk } from '@/lib/utils/api-response';

export const dynamic = 'force-dynamic';

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return jsonError('Unauthorized', 401);

  try {
    const supabase = createSupabaseAdminClient();

    const [coursesRes, subjectsRes, quizzesRes, questionsRes] = await Promise.all([
      supabase.from('courses').select('id', { count: 'exact', head: true }),
      supabase.from('subjects').select('id', { count: 'exact', head: true }),
      supabase.from('quizzes').select('id, is_published'),
      supabase.from('questions').select('id', { count: 'exact', head: true }),
    ]);

    const quizzes = quizzesRes.data ?? [];
    const publishedQuizzes = quizzes.filter((q) => q.is_published).length;
    const draftQuizzes = quizzes.length - publishedQuizzes;

    return jsonOk({
      totalCourses: coursesRes.count ?? 0,
      totalSubjects: subjectsRes.count ?? 0,
      totalQuizzes: quizzes.length,
      totalQuestions: questionsRes.count ?? 0,
      publishedQuizzes,
      draftQuizzes,
    });
  } catch {
    return jsonError('Failed to fetch stats', 500);
  }
}
