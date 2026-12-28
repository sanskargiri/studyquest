'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Layers, Search } from 'lucide-react';
import { useLanguage } from '@/components/layout/LanguageProvider';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import type { PublicCourseDetail } from '@/types/course';

export default function CourseDetailPage() {
  const params = useParams<{ slug: string }>();
  const { t, pick } = useLanguage();
  const [course, setCourse] = useState<PublicCourseDetail | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/public/courses/${params.slug}`)
      .then(async (res) => {
        if (!res.ok) {
          if (active) setNotFound(true);
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (active && data?.course) setCourse(data.course);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.slug]);

  const filteredSubjects = useMemo(() => {
    const list = course?.subjects ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (s) =>
        s.name_en.toLowerCase().includes(q) ||
        s.name_ne.toLowerCase().includes(q) ||
        s.description_en.toLowerCase().includes(q) ||
        s.description_ne.toLowerCase().includes(q)
    );
  }, [course, search]);

  if (loading) {
    return (
      <div className="container py-10 space-y-6">
        <div className="h-28 rounded-xl bg-muted/50 animate-pulse" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="h-44 animate-pulse bg-muted/40" />
          ))}
        </div>
      </div>
    );
  }

  if (notFound || !course) {
    return (
      <div className="container py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold">{t.noCoursesFound}</h1>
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
          href="/courses"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.backToCourses}
        </Link>

        <div className="rounded-2xl border bg-card p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {pick(course.name_en, course.name_ne)}
            </h1>
            <p className="text-muted-foreground max-w-2xl">
              {pick(course.description_en, course.description_ne)}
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
        <h2 className="text-xl font-bold">{t.subjects}</h2>
        {filteredSubjects.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground">{t.noSubjectsFound}</Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSubjects.map((subject) => (
              <Card
                key={subject.id}
                className="flex flex-col justify-between hover:shadow-md hover:border-primary/40 transition-all"
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
                      <Layers className="h-5 w-5" />
                    </div>
                    <Badge variant="default">
                      {subject.quiz_count} {t.quizzesCount}
                    </Badge>
                  </div>
                  <CardTitle className="pt-3">{pick(subject.name_en, subject.name_ne)}</CardTitle>
                  <CardDescription className="line-clamp-3">
                    {pick(subject.description_en, subject.description_ne)}
                  </CardDescription>
                </CardHeader>
                <CardFooter>
                  <Button asChild className="w-full" variant="outline">
                    <Link href={`/subjects/${subject.slug}`}>
                      {t.explore}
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
