'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';
import { useLanguage } from '@/components/layout/LanguageProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import type { PublicCourse } from '@/types/course';

interface HomeQuizItem {
  id: string;
  title_en: string;
  title_ne: string;
  slug: string;
  description_en: string;
  description_ne: string;
  difficulty: 'easy' | 'medium' | 'hard';
  timer_enabled: boolean;
  time_limit_minutes: number | null;
  subject_name_en: string;
  subject_name_ne: string;
  subject_slug: string;
}

export default function HomePage() {
  const { t, pick } = useLanguage();
  const [courses, setCourses] = useState<PublicCourse[]>([]);
  const [quizzes, setQuizzes] = useState<HomeQuizItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch('/api/public/courses');
        const data = await res.json();
        const loadedCourses: PublicCourse[] = data.courses ?? [];
        if (!active) return;
        setCourses(loadedCourses);

        // Fetch featured quizzes from first few courses' subjects
        const quizList: HomeQuizItem[] = [];
        for (const course of loadedCourses.slice(0, 4)) {
          const cRes = await fetch(`/api/public/courses/${course.slug}`);
          const cData = await cRes.json();
          for (const subj of (cData.course?.subjects ?? []).slice(0, 3)) {
            const sRes = await fetch(`/api/public/subjects/${subj.slug}`);
            const sData = await sRes.json();
            for (const q of (sData.quizzes ?? []).slice(0, 3)) {
              quizList.push({
                id: q.id,
                title_en: q.title_en,
                title_ne: q.title_ne,
                slug: q.slug,
                description_en: q.description_en,
                description_ne: q.description_ne,
                difficulty: q.difficulty,
                timer_enabled: q.timer_enabled,
                time_limit_minutes: q.time_limit_minutes,
                subject_name_en: subj.name_en,
                subject_name_ne: subj.name_ne,
                subject_slug: subj.slug,
              });
            }
          }
        }
        if (active) setQuizzes(quizList.slice(0, 6));
      } catch {
        // Handled with empty states
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const query = search.trim().toLowerCase();

  const filteredCourses = useMemo(() => {
    if (!query) return courses;
    return courses.filter(
      (c) =>
        c.name_en.toLowerCase().includes(query) ||
        c.name_ne.toLowerCase().includes(query) ||
        c.description_en.toLowerCase().includes(query) ||
        c.description_ne.toLowerCase().includes(query)
    );
  }, [courses, query]);

  const filteredQuizzes = useMemo(() => {
    if (!query) return quizzes;
    return quizzes.filter(
      (q) =>
        q.title_en.toLowerCase().includes(query) ||
        q.title_ne.toLowerCase().includes(query) ||
        q.description_en.toLowerCase().includes(query) ||
        q.description_ne.toLowerCase().includes(query) ||
        q.subject_name_en.toLowerCase().includes(query) ||
        q.subject_name_ne.toLowerCase().includes(query)
    );
  }, [quizzes, query]);

  return (
    <div className="space-y-14 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b bg-card">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/10 pointer-events-none" />
        <div className="container relative py-14 md:py-20">
          <div className="mx-auto max-w-3xl text-center space-y-6">
            <Badge variant="default" className="px-3.5 py-1 text-xs">
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              {t.heroBadge}
            </Badge>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-foreground">
              {t.heroTitle}
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
              {t.heroSubtitle}
            </p>

            {/* Search Bar */}
            <div className="mx-auto max-w-xl pt-2">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="h-12 pl-10 pr-4 rounded-xl shadow-sm bg-card"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Button asChild size="lg" className="studyquest-gradient border-0">
                <Link href="/courses">
                  {t.exploreCourses}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Available Courses */}
      <section className="container space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-bold tracking-tight">{t.availableCourses}</h2>
          <Button asChild variant="ghost" size="sm">
            <Link href="/courses">
              {t.viewAllCourses}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="h-52 animate-pulse bg-muted/40" />
            ))}
          </div>
        ) : filteredCourses.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground">{t.noCoursesFound}</Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.slice(0, 6).map((course) => (
              <Card
                key={course.id}
                className="flex flex-col justify-between hover:shadow-md hover:border-primary/40 transition-all"
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <Badge variant="secondary">
                      {course.subject_count} {t.subjectsCount}
                    </Badge>
                  </div>
                  <CardTitle className="pt-3">{pick(course.name_en, course.name_ne)}</CardTitle>
                  <CardDescription className="line-clamp-2">
                    {pick(course.description_en, course.description_ne)}
                  </CardDescription>
                </CardHeader>
                <CardFooter>
                  <Button asChild variant="outline" className="w-full">
                    <Link href={`/courses/${course.slug}`}>
                      {t.explore}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Featured Quizzes */}
      <section className="container space-y-6">
        <h2 className="text-2xl font-bold tracking-tight">{t.featuredQuizzes}</h2>
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="h-44 animate-pulse bg-muted/40" />
            ))}
          </div>
        ) : filteredQuizzes.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground">{t.noQuizzesFound}</Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredQuizzes.map((quiz) => (
              <Card
                key={quiz.id}
                className="flex flex-col justify-between hover:shadow-md hover:border-secondary/40 transition-all"
              >
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline">
                      {pick(quiz.subject_name_en, quiz.subject_name_ne)}
                    </Badge>
                    <Badge variant="accent" className="capitalize">
                      {t[quiz.difficulty]}
                    </Badge>
                  </div>
                  <CardTitle className="pt-2">{pick(quiz.title_en, quiz.title_ne)}</CardTitle>
                  <CardDescription className="line-clamp-2">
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
      </section>

      {/* How to Play */}
      <section className="container space-y-6">
        <h2 className="text-2xl font-bold tracking-tight text-center">{t.howToPlayTitle}</h2>
        <div className="grid gap-5 md:grid-cols-3">
          <Card className="text-center p-6 space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Layers className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-base">{t.step1Title}</h3>
            <p className="text-sm text-muted-foreground">{t.step1Desc}</p>
          </Card>
          <Card className="text-center p-6 space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary/10 text-secondary">
              <Target className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-base">{t.step2Title}</h3>
            <p className="text-sm text-muted-foreground">{t.step2Desc}</p>
          </Card>
          <Card className="text-center p-6 space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 text-cyan-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-base">{t.step3Title}</h3>
            <p className="text-sm text-muted-foreground">{t.step3Desc}</p>
          </Card>
        </div>
      </section>
    </div>
  );
}
