'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Award,
  CheckSquare,
  Clock,
  FileQuestion,
  Info,
  Play,
  ShieldCheck,
} from 'lucide-react';
import { useLanguage } from '@/components/layout/LanguageProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { QuestionType, QuizDifficulty } from '@/types/database';

interface QuizInstructionData {
  id: string;
  title_en: string;
  title_ne: string;
  slug: string;
  description_en: string;
  description_ne: string;
  instructions_en: string;
  instructions_ne: string;
  difficulty: QuizDifficulty;
  timer_enabled: boolean;
  time_limit_minutes: number | null;
  marks_per_question: number;
  question_count: number;
  total_marks: number;
  question_types: QuestionType[];
  subjects: {
    id: string;
    name_en: string;
    name_ne: string;
    slug: string;
    courses: {
      id: string;
      name_en: string;
      name_ne: string;
      slug: string;
    };
  };
}

export default function QuizInstructionsPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { t, pick } = useLanguage();
  const [quiz, setQuiz] = useState<QuizInstructionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/public/quizzes/${params.slug}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.quiz) setQuiz(data.quiz);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.slug]);

  const handleStartQuiz = async () => {
    if (!quiz || starting) return;
    setStarting(true);
    setError(null);

    try {
      const res = await fetch('/api/quiz/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quizSlug: quiz.slug }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t.errorLoading);
        setStarting(false);
        return;
      }
      // Cache initial attempt payload in sessionStorage for instant load
      try {
        window.sessionStorage.setItem(`attempt:${data.attemptId}`, JSON.stringify(data));
      } catch {
        // Ignore storage errors
      }
      router.push(`/play/${data.attemptId}`);
    } catch {
      setError(t.errorLoading);
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div className="container max-w-3xl py-10">
        <Card className="h-96 animate-pulse bg-muted/40" />
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="container py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold">{t.noQuizzesFound}</h1>
        <Button asChild variant="outline">
          <Link href="/courses">
            <ArrowLeft className="h-4 w-4" />
            {t.backToCourses}
          </Link>
        </Button>
      </div>
    );
  }

  const formatType = (type: QuestionType) => {
    if (type === 'mcq') return t.mcq;
    if (type === 'true_false') return t.trueFalse;
    return t.fillBlank;
  };

  const instructionsText = pick(quiz.instructions_en, quiz.instructions_ne) || t.defaultInstructions;

  return (
    <div className="container max-w-3xl py-10 space-y-6">
      <Link
        href={`/subjects/${quiz.subjects.slug}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        {pick(quiz.subjects.name_en, quiz.subjects.name_ne)}
      </Link>

      <Card className="overflow-hidden">
        <div className="h-2 studyquest-gradient" />
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default">
              {pick(quiz.subjects.courses.name_en, quiz.subjects.courses.name_ne)}
            </Badge>
            <Badge variant="secondary">
              {pick(quiz.subjects.name_en, quiz.subjects.name_ne)}
            </Badge>
            <Badge variant="accent" className="capitalize">
              {t[quiz.difficulty]}
            </Badge>
          </div>
          <CardTitle className="text-2xl sm:text-3xl">{pick(quiz.title_en, quiz.title_ne)}</CardTitle>
          <CardDescription className="text-base">
            {pick(quiz.description_en, quiz.description_ne)}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Metadata Grid */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl border bg-muted/30 p-3.5">
              <FileQuestion className="h-5 w-5 text-primary shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">{t.totalQuestions}</p>
                <p className="font-bold">{quiz.question_count}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border bg-muted/30 p-3.5">
              <Award className="h-5 w-5 text-secondary shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">{t.totalMarks}</p>
                <p className="font-bold">{quiz.total_marks}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border bg-muted/30 p-3.5">
              <CheckSquare className="h-5 w-5 text-emerald-600 shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">{t.marksPerQuestion}</p>
                <p className="font-bold">+{quiz.marks_per_question}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border bg-muted/30 p-3.5">
              <ShieldCheck className="h-5 w-5 text-amber-600 shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">{t.negativeMarking}</p>
                <p className="font-bold text-sm">{t.noNegativeMarking}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border bg-muted/30 p-3.5">
              <Clock className="h-5 w-5 text-primary shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">{t.timeLimit}</p>
                <p className="font-bold">
                  {quiz.timer_enabled && quiz.time_limit_minutes
                    ? `${quiz.time_limit_minutes} ${t.minutes}`
                    : t.noTimeLimit}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border bg-muted/30 p-3.5">
              <Info className="h-5 w-5 text-secondary shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">{t.questionTypes}</p>
                <p className="font-bold text-sm">
                  {quiz.question_types.map(formatType).join(', ') || '—'}
                </p>
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className="rounded-xl border bg-primary/5 p-4 space-y-1.5">
            <h3 className="font-bold text-sm text-primary">{t.instructions}</h3>
            <p className="text-sm text-foreground/90 whitespace-pre-line">{instructionsText}</p>
          </div>

          {error && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <Button
            size="lg"
            className="w-full studyquest-gradient border-0 text-base"
            onClick={handleStartQuiz}
            disabled={starting || quiz.question_count === 0}
          >
            <Play className="h-4 w-4" />
            {starting ? t.startingQuiz : t.startQuiz}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
