'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Send,
} from 'lucide-react';
import { useLanguage } from '@/components/layout/LanguageProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import type { QuizAttemptPayload, SubmittedAnswerValue } from '@/types/quiz';

function formatSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function isAnswered(val: SubmittedAnswerValue | undefined): boolean {
  if (val === undefined || val === null) return false;
  if (typeof val === 'string' && val.trim().length === 0) return false;
  return true;
}

export default function QuizPlayPage() {
  const params = useParams<{ attemptId: string }>();
  const router = useRouter();
  const { language, t, pick } = useLanguage();

  const [attempt, setAttempt] = useState<QuizAttemptPayload | null>(null);
  const [answers, setAnswers] = useState<Record<string, SubmittedAnswerValue>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submittedRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  useEffect(() => {
    let active = true;

    async function loadAttempt() {
      try {
        // Restore saved answers if refreshing mid-attempt
        try {
          const savedAns = window.sessionStorage.getItem(`answers:${params.attemptId}`);
          if (savedAns) {
            setAnswers(JSON.parse(savedAns));
          }
        } catch {
          // Ignore
        }

        // Always fetch server attempt state to sync server clock and prevent post-submit replay
        const res = await fetch(`/api/quiz/attempt/${params.attemptId}`);
        const data = await res.json();
        if (!res.ok) {
          if (active) setError(data.error || t.errorLoading);
          return;
        }

        if (!active) return;
        setAttempt(data);

        if (data.expiresAt) {
          const serverNowMs = new Date(data.serverNow).getTime();
          const expiresMs = new Date(data.expiresAt).getTime();
          setRemainingSeconds(Math.max(0, Math.floor((expiresMs - serverNowMs) / 1000)));
        }
      } catch {
        if (active) setError(t.errorLoading);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAttempt();
    return () => {
      active = false;
    };
  }, [params.attemptId, t.errorLoading]);

  // Persist answers in sessionStorage during attempt
  useEffect(() => {
    try {
      window.sessionStorage.setItem(`answers:${params.attemptId}`, JSON.stringify(answers));
    } catch {
      // Ignore
    }
  }, [answers, params.attemptId]);

  const submitQuiz = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setConfirmOpen(false);
    setError(null);

    try {
      const res = await fetch('/api/quiz/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attemptId: params.attemptId,
          language,
          answers: answersRef.current,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        submittedRef.current = false;
        setSubmitting(false);
        setError(data.error || t.errorLoading);
        return;
      }

      try {
        window.sessionStorage.setItem(`result:${params.attemptId}`, JSON.stringify(data));
        window.sessionStorage.removeItem(`answers:${params.attemptId}`);
        window.sessionStorage.removeItem(`attempt:${params.attemptId}`);
      } catch {
        // Ignore
      }

      router.replace(`/result/${params.attemptId}`);
    } catch {
      submittedRef.current = false;
      setSubmitting(false);
      setError(t.errorLoading);
    }
  }, [language, params.attemptId, router, t.errorLoading]);

  // Countdown timer & auto-submit at 0s
  useEffect(() => {
    if (!attempt?.quiz.timer_enabled || remainingSeconds === null) return;

    if (remainingSeconds <= 0) {
      submitQuiz();
      return;
    }

    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [attempt?.quiz.timer_enabled, remainingSeconds, submitQuiz]);

  const questions = attempt?.questions ?? [];
  const currentQuestion = questions[currentIndex];

  const unansweredCount = useMemo(() => {
    return questions.filter((q) => !isAnswered(answers[q.id])).length;
  }, [questions, answers]);

  const answeredCount = questions.length - unansweredCount;
  const progressPercent = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  if (loading) {
    return (
      <div className="container max-w-3xl py-10">
        <Card className="h-96 animate-pulse bg-muted/40" />
      </div>
    );
  }

  if (error && !attempt) {
    return (
      <div className="container max-w-xl py-16 text-center space-y-4">
        <Card className="p-8 space-y-4">
          <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto" />
          <h1 className="text-xl font-bold">{error}</h1>
          <Button onClick={() => router.push('/courses')}>{t.backToCourses}</Button>
        </Card>
      </div>
    );
  }

  if (!attempt || !currentQuestion) return null;

  const isLowTime = remainingSeconds !== null && remainingSeconds <= 60;

  const setAnswerForCurrent = (value: SubmittedAnswerValue) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: value,
    }));
  };

  return (
    <div className="container max-w-4xl py-6 sm:py-8 space-y-6">
      {/* Top Quiz Header */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-bold">
              {pick(attempt.quiz.title_en, attempt.quiz.title_ne)}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {t.question} {currentIndex + 1} {t.of} {questions.length}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant={unansweredCount > 0 ? 'warning' : 'success'}>
              {t.unansweredIndicator}: {unansweredCount}
            </Badge>

            {attempt.quiz.timer_enabled && remainingSeconds !== null && (
              <div
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-bold border',
                  isLowTime
                    ? 'border-destructive bg-destructive/10 text-destructive animate-pulse'
                    : 'border-primary/30 bg-primary/10 text-primary'
                )}
              >
                <Clock className="h-4 w-4" />
                <span>{formatSeconds(remainingSeconds)}</span>
              </div>
            )}
          </div>
        </div>

        <Progress value={progressPercent} />

        {isLowTime && (
          <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{t.lowTimeWarning}</span>
          </div>
        )}
      </Card>

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Question Card */}
      <Card className="shadow-sm">
        <CardHeader className="space-y-2 pb-4">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="outline">
              {currentQuestion.question_type === 'mcq'
                ? t.mcq
                : currentQuestion.question_type === 'true_false'
                ? t.trueFalse
                : t.fillBlank}
            </Badge>
            <span className="text-xs font-semibold text-muted-foreground">
              +{currentQuestion.marks}
            </span>
          </div>
          <CardTitle className="text-lg sm:text-xl leading-relaxed">
            {pick(currentQuestion.question_en, currentQuestion.question_ne)}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-3">
          {/* MCQ */}
          {currentQuestion.question_type === 'mcq' && currentQuestion.options && (
            <div className="space-y-2.5">
              {(language === 'ne'
                ? currentQuestion.options.ne
                : currentQuestion.options.en
              ).map((optionText, idx) => {
                const selected = answers[currentQuestion.id] === idx;
                const letter = ['A', 'B', 'C', 'D'][idx];
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAnswerForCurrent(idx)}
                    className={cn(
                      'w-full text-left flex items-center gap-3 rounded-xl border p-4 transition-all touch-manipulation',
                      selected
                        ? 'border-primary bg-primary/10 ring-2 ring-primary/30'
                        : 'border-border bg-card hover:bg-muted/50'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold',
                        selected
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                      )}
                    >
                      {letter}
                    </span>
                    <span className="text-sm sm:text-base font-medium">{optionText}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* True / False */}
          {currentQuestion.question_type === 'true_false' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { value: true, label: t.trueLabel },
                { value: false, label: t.falseLabel },
              ].map((opt) => {
                const selected = answers[currentQuestion.id] === opt.value;
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => setAnswerForCurrent(opt.value)}
                    className={cn(
                      'flex items-center justify-center gap-2 rounded-xl border p-5 text-base font-bold transition-all touch-manipulation',
                      selected
                        ? 'border-primary bg-primary/10 text-primary ring-2 ring-primary/30'
                        : 'border-border bg-card hover:bg-muted/50'
                    )}
                  >
                    {selected && <CheckCircle2 className="h-5 w-5" />}
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Fill in the Blanks */}
          {currentQuestion.question_type === 'fill_blank' && (
            <div className="space-y-2 pt-1">
              <Input
                value={
                  typeof answers[currentQuestion.id] === 'string'
                    ? (answers[currentQuestion.id] as string)
                    : ''
                }
                onChange={(e) => setAnswerForCurrent(e.target.value)}
                placeholder={t.typeAnswerPlaceholder}
                className="h-12 text-base"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Navigation Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="outline"
          onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          disabled={currentIndex === 0 || submitting}
        >
          <ArrowLeft className="h-4 w-4" />
          {t.previous}
        </Button>

        <div className="flex items-center gap-2">
          {currentIndex < questions.length - 1 ? (
            <Button
              onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
              disabled={submitting}
            >
              {t.next}
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : null}

          <Button
            variant="secondary"
            onClick={() => setConfirmOpen(true)}
            disabled={submitting}
          >
            <Send className="h-4 w-4" />
            {submitting ? t.submittingQuiz : t.submitQuiz}
          </Button>
        </div>
      </div>

      {/* Question Navigator Pills */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-2">
          {questions.map((q, idx) => {
            const answered = isAnswered(answers[q.id]);
            const isCurrent = idx === currentIndex;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={cn(
                  'h-9 w-9 rounded-lg text-xs font-bold transition-all border',
                  isCurrent && 'ring-2 ring-primary ring-offset-1',
                  answered
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-muted/60 text-muted-foreground border-border hover:bg-muted'
                )}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Submission Confirmation Dialog */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.confirmSubmitTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {unansweredCount > 0 ? (
                <>
                  {t.confirmSubmitUnanswered}{' '}
                  <strong className="text-foreground">
                    ({t.unansweredCountLabel}: {unansweredCount})
                  </strong>
                </>
              ) : (
                t.confirmSubmitAllAnswered
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submitting}>{t.cancel}</AlertDialogCancel>
            <AlertDialogAction onClick={submitQuiz} disabled={submitting}>
              {submitting ? t.submittingQuiz : t.confirmSubmit}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
