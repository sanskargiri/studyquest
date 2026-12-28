'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  FileEdit,
  FileQuestion,
  Layers,
  Plus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface AdminStats {
  totalCourses: number;
  totalSubjects: number;
  totalQuizzes: number;
  totalQuestions: number;
  publishedQuizzes: number;
  draftQuizzes: number;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/stats')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setStats(data);
      })
      .finally(() => setLoading(false));
  }, []);

  const statCards = [
    { label: 'Total Courses', value: stats?.totalCourses ?? 0, icon: BookOpen, color: 'text-primary' },
    { label: 'Total Subjects', value: stats?.totalSubjects ?? 0, icon: Layers, color: 'text-secondary' },
    { label: 'Total Quizzes', value: stats?.totalQuizzes ?? 0, icon: ClipboardList, color: 'text-cyan-600' },
    { label: 'Total Questions', value: stats?.totalQuestions ?? 0, icon: FileQuestion, color: 'text-indigo-600' },
    { label: 'Published Quizzes', value: stats?.publishedQuizzes ?? 0, icon: CheckCircle2, color: 'text-emerald-600' },
    { label: 'Draft Quizzes', value: stats?.draftQuizzes ?? 0, icon: FileEdit, color: 'text-amber-600' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Admin Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage bilingual courses, subjects, quizzes, and manually authored questions.
        </p>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/admin/courses">
              <Plus className="h-4 w-4" />
              Add Course
            </Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/admin/subjects">
              <Plus className="h-4 w-4" />
              Add Subject
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin/quizzes">
              <Plus className="h-4 w-4" />
              Create Quiz
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin/questions">
              <Plus className="h-4 w-4" />
              Add Question
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {item.label}
                </CardTitle>
                <Icon className={`h-5 w-5 ${item.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold">
                  {loading ? '—' : item.value}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
