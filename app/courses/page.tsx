'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Search } from 'lucide-react';
import { useLanguage } from '@/components/layout/LanguageProvider';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import type { PublicCourse } from '@/types/course';

export default function CoursesPage() {
  const { t, pick } = useLanguage();
  const [courses, setCourses] = useState<PublicCourse[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/public/courses')
      .then((res) => res.json())
      .then((data) => {
        if (active) setCourses(data.courses ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        c.name_en.toLowerCase().includes(q) ||
        c.name_ne.toLowerCase().includes(q) ||
        c.description_en.toLowerCase().includes(q) ||
        c.description_ne.toLowerCase().includes(q)
    );
  }, [courses, search]);

  return (
    <div className="container py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">{t.courses}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t.step1Desc}</p>
        </div>
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="pl-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="h-52 animate-pulse bg-muted/40" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center text-muted-foreground">{t.noCoursesFound}</Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => (
            <Card
              key={course.id}
              className="flex flex-col justify-between hover:shadow-md hover:border-primary/40 transition-all"
            >
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  {course.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={course.image_url}
                      alt={pick(course.name_en, course.name_ne)}
                      className="h-12 w-12 rounded-xl object-cover border"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <BookOpen className="h-6 w-6" />
                    </div>
                  )}
                  <Badge variant="secondary">
                    {course.subject_count} {t.subjectsCount}
                  </Badge>
                </div>
                <CardTitle className="pt-3">{pick(course.name_en, course.name_ne)}</CardTitle>
                <CardDescription className="line-clamp-3">
                  {pick(course.description_en, course.description_ne)}
                </CardDescription>
              </CardHeader>
              <CardFooter>
                <Button asChild className="w-full">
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
    </div>
  );
}
