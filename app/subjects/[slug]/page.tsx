'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Clock, FileQuestion, Search } from 'lucide-react';
import { useLanguage } from '@/components/layout/LanguageProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

interface SubjectQuizItem {
  id: string;
  title_en: string;
  title_ne: string;
  slug: string;
  description_en: string;
  description_ne: string;
  difficulty: 'easy' | 'medium' | 'hard';
  timer_enabled: boolean;
  time_limit_minutes: number | null;
  question_count: number;
}

interface SubjectDetail {
  id: string;
  name_en: string;
  name_ne: string;
  slug: string;
  description_en: string;
  description_ne: string;
  courses: {
    id: string;
    name_en: string;
    name_ne: string;
    slug: string;
  };
}

export default function SubjectPage() {
  const params = useParams<{ slug: string }>();
  const { t, pick } = useLanguage();
  const [subject, setSubject] = useState<SubjectDetail | null>(null);
  const [quizzes, setQuizzes] = useState<SubjectQuizItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`/api/public/subjects/${params.slug}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.subject) {
          setSubject(data.subject);
          setQuizzes(data.quizzes ?? []);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.slug]);

  const filteredQuizzes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return quizzes;
    return quizzes.filter(
      (quiz) =>
        quiz.title_en.toLowerCase().includes(q) ||
        quiz.title_ne.toLowerCase().includes(q) ||
        quiz.description_en.toLowerCase().includes(q) ||
        quiz.description_ne.toLowerCase().includes(q)
    );
  }, [quizzes, search]);

  if (loading) {
    return (
      <div className="container py-10 space-y-6">
        <div className="h-28 rounded-xl bg-muted/50 animate-pulse" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2].map((i) => (
            <Card key={i} className="h-44 animate-pulse bg-muted/40" />
          ))}
        </div>
      </div>
    );
  }

  if (!subject) {
    return (
      <div className="container py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold">{t.noSubjectsFound}</h1>
        <Button asChild variant="outline">
          <Link href="/courses">
            <ArrowLeft className="h-4 w-4" />
            {t.backToCourses}
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container py-10 space-y-8">
      <div className="space-y-4">
        <Link
          href={`/courses/${subject.courses.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          {pick(subject.courses.name_en, subject.courses.name_ne)}
        </Link>

        <div className="rounded-2xl border bg-card p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <Badge variant="secondary">
              {pick(subject.courses.name_en, subject.courses.name_ne)}
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {pick(subject.name_en, subject.name_ne)}
            </h1>
            <p className="text-muted-foreground max-w-2xl">
              {pick(subject.description_en, subject.description_ne)}
            </p>
          </div>
          <div className="relative w-full md:w-72 shrink-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="pl-9"
            />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold">{t.quizzes}</h2>
        {filteredQuizzes.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground">{t.noQuizzesFound}</Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredQuizzes.map((quiz) => (
              <Card
                key={quiz.id}
                className="flex flex-col justify-between hover:shadow-md hover:border-primary/40 transition-all"
              >
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="accent" className="capitalize">
                      {t[quiz.difficulty]}
                    </Badge>
                    <Badge variant="outline">
                      <FileQuestion className="mr-1 h-3 w-3" />
                      {quiz.question_count} {t.questionsCount}
                    </Badge>
                  </div>
                  <CardTitle className="pt-2">{pick(quiz.title_en, quiz.title_ne)}</CardTitle>
                  <CardDescription className="line-clamp-3">
                    {pick(quiz.description_en, quiz.description_ne)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0 pb-3 text-xs text-muted-foreground flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5" />
                  {quiz.timer_enabled && quiz.time_limit_minutes
                    ? `${quiz.time_limit_minutes} ${t.minutes}`
                    : t.noTimeLimit}
                </CardContent>
                <CardFooter>
                  <Button asChild className="w-full">
                    <Link href={`/quiz/${quiz.slug}`}>
                      {t.startQuiz}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
