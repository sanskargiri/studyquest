import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { jsonError, jsonOk } from '@/lib/utils/api-response';
import type { QuestionType } from '@/types/database';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: { slug: string } }
) {
  try {
    const supabase = createSupabaseAdminClient();

    const { data: quiz, error } = await supabase
      .from('quizzes')
      .select(
        `
        id, subject_id, title_en, title_ne, slug, description_en, description_ne,
        instructions_en, instructions_ne, difficulty, timer_enabled, time_limit_minutes,
        marks_per_question, is_published,
        subjects!inner(
          id, name_en, name_ne, slug, is_published,
          courses!inner(id, name_en, name_ne, slug, is_published)
        )
      `
      )
      .eq('slug', params.slug)
      .eq('is_published', true)
      .eq('subjects.is_published', true)
      .eq('subjects.courses.is_published', true)
      .maybeSingle();

    if (error) return jsonError('Failed to load quiz', 500);
    if (!quiz) return jsonError('Quiz not found', 404);

    // Fetch question metadata ONLY (no correct_answer or accepted_answers)
    const { data: quizQuestions, error: qqError } = await supabase
      .from('quiz_questions')
      .select('marks, questions!inner(question_type, is_published)')
      .eq('quiz_id', quiz.id)
      .eq('questions.is_published', true);

    if (qqError) return jsonError('Failed to load quiz details', 500);

    const validItems = quizQuestions ?? [];
    const totalMarks = validItems.reduce((sum, item) => sum + Number(item.marks || quiz.marks_per_question || 1), 0);
    const questionTypesSet = new Set<QuestionType>();
    for (const item of validItems) {
      const qObj = item.questions as unknown as { question_type: QuestionType };
      if (qObj?.question_type) questionTypesSet.add(qObj.question_type);
    }

    return jsonOk({
      quiz: {
        ...quiz,
        question_count: validItems.length,
        total_marks: Math.round(totalMarks * 100) / 100,
        question_types: Array.from(questionTypesSet),
      },
    });
  } catch {
    return jsonError('Failed to load quiz', 500);
  }
}
