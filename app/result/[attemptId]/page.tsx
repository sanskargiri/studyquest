'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  MinusCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '@/components/layout/LanguageProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import type { QuestionReviewItem, QuizResultPayload } from '@/types/quiz';

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

export default function QuizResultPage() {
  const params = useParams<{ attemptId: string }>();
  const { language, t, pick } = useLanguage();
  const [result, setResult] = useState<QuizResultPayload | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(`result:${params.attemptId}`);
      if (raw) {
        setResult(JSON.parse(raw));
      }
    } catch {
      // Ignore storage errors
    } finally {
      setLoaded(true);
    }
  }, [params.attemptId]);

  if (!loaded) {
    return (
      <div className="container max-w-4xl py-10">
        <Card className="h-80 animate-pulse bg-muted/40" />
      </div>
    );
  }

  if (!result) {
    return (
      <div className="container max-w-xl py-16 text-center space-y-4">
        <Card className="p-8 space-y-4">
          <h1 className="text-xl font-bold">{t.errorLoading}</h1>
          <Button asChild>
            <Link href="/courses">{t.exploreMoreCourses}</Link>
          </Button>
        </Card>
      </div>
    );
  }

  const formatStudentAnswer = (item: QuestionReviewItem): string => {
    if (item.status === 'unanswered' || item.student_answer === null) {
      return t.notAnswered;
    }
    if (item.question_type === 'mcq' && typeof item.student_answer === 'number' && item.options) {
      const opts = language === 'ne' ? item.options.ne : item.options.en;
      return opts[item.student_answer] ?? String(item.student_answer);
    }
    if (item.question_type === 'true_false' && typeof item.student_answer === 'boolean') {
      return item.student_answer ? t.trueLabel : t.falseLabel;
    }
    return String(item.student_answer);
  };

  return (
    <div className="container max-w-4xl py-8 sm:py-10 space-y-8">
      {/* Score Card */}
      <Card className="overflow-hidden">
        <div className="h-2 studyquest-gradient" />
        <CardHeader className="text-center space-y-2 pb-4">
          <Badge
            variant={result.completion_status === 'completed' ? 'success' : 'warning'}
            className="mx-auto w-fit"
          >
            {result.completion_status === 'completed' ? t.statusCompleted : t.statusExpired}
          </Badge>
          <CardTitle className="text-2xl sm:text-3xl">{t.resultTitle}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {pick(result.quiz.title_en, result.quiz.title_ne)}
          </p>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="flex flex-col items-center justify-center rounded-2xl bg-primary/5 border border-primary/20 p-6 text-center space-y-2">
            <Award className="h-10 w-10 text-primary" />
            <div className="text-4xl sm:text-5xl font-extrabold text-primary">
              {result.percentage}%
            </div>
            <p className="text-sm font-semibold text-foreground">
              {t.marksObtained}: {result.obtained_marks} / {result.maximum_marks}
            </p>
            <div className="w-full max-w-md pt-2">
              <Progress value={result.percentage} />
            </div>
          </div>

          <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
            <div className="rounded-xl border p-3.5 text-center">
              <p className="text-xs text-muted-foreground">{t.totalQuestions}</p>
              <p className="text-xl font-bold">{result.total_questions}</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-center">
              <p className="text-xs text-emerald-700">{t.correctAnswers}</p>
              <p className="text-xl font-bold text-emerald-700">{result.correct_count}</p>
            </div>
            <div className="rounded-xl border border-red-200 bg-red-50/60 p-3.5 text-center">
              <p className="text-xs text-red-700">{t.incorrectAnswers}</p>
              <p className="text-xl font-bold text-red-700">{result.incorrect_count}</p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 text-center">
              <p className="text-xs text-amber-700">{t.unansweredQuestions}</p>
              <p className="text-xl font-bold text-amber-700">{result.unanswered_count}</p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span>
              {t.timeTaken}: <strong className="text-foreground">{formatDuration(result.time_taken_seconds)}</strong>
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button asChild>
              <Link href={`/quiz/${result.quiz.slug}`}>
                <RotateCcw className="h-4 w-4" />
                {t.tryAgain}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/subjects/${result.quiz.subject_slug}`}>
                <ArrowLeft className="h-4 w-4" />
                {t.backToSubject}
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/courses">
                <BookOpen className="h-4 w-4" />
                {t.exploreMoreCourses}
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Answer Review Section */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold tracking-tight">{t.answerReview}</h2>
        <div className="space-y-4">
          {result.reviews.map((item, idx) => {
            const explanation = pick(item.explanation_en, item.explanation_ne);
            return (
              <Card key={item.question_id} className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-bold text-base">
                    {idx + 1}. {pick(item.question_en, item.question_ne)}
                  </h3>
                  {item.status === 'correct' ? (
                    <Badge variant="success" className="shrink-0">
                      <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                      {t.correctBadge}
                    </Badge>
                  ) : item.status === 'incorrect' ? (
                    <Badge variant="destructive" className="shrink-0">
                      <XCircle className="mr-1 h-3.5 w-3.5" />
                      {t.incorrectBadge}
                    </Badge>
                  ) : (
                    <Badge variant="warning" className="shrink-0">
                      <MinusCircle className="mr-1 h-3.5 w-3.5" />
                      {t.unansweredBadge}
                    </Badge>
                  )}
                </div>

                <div className="grid gap-2 sm:grid-cols-2 text-sm">
                  <div className="rounded-lg border bg-muted/30 p-3">
                    <span className="text-xs font-semibold text-muted-foreground block">
                      {t.yourAnswer}
                    </span>
                    <span className="font-medium">{formatStudentAnswer(item)}</span>
                  </div>
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
                    <span className="text-xs font-semibold text-emerald-700 block">
                      {t.correctAnswer}
                    </span>
                    <span className="font-medium text-emerald-900">
                      {pick(item.correct_answer_display.en, item.correct_answer_display.ne)}
                    </span>
                  </div>
                </div>

                {explanation && (
                  <div className="rounded-lg bg-primary/5 border border-primary/15 p-3 text-sm">
                    <span className="font-semibold text-primary">{t.explanation}: </span>
                    <span>{explanation}</span>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
