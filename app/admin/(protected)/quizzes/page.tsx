'use client';

import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Edit2, ListChecks, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { toSlug } from '@/lib/utils/slug';
import type { QuestionRow, QuizDifficulty, QuizRow, SubjectRow } from '@/types/database';

interface QuizWithMeta extends QuizRow {
  question_count: number;
  subjects?: {
    id: string;
    name_en: string;
    name_ne: string;
    course_id: string;
    courses?: { id: string; name_en: string; name_ne: string };
  };
}

interface AssignedItem {
  question_id: string;
  display_order: number;
  marks: number;
  question_en: string;
  question_type: string;
}

const emptyForm = {
  subject_id: '',
  title_en: '',
  title_ne: '',
  slug: '',
  description_en: '',
  description_ne: '',
  instructions_en: '',
  instructions_ne: '',
  difficulty: 'medium' as QuizDifficulty,
  timer_enabled: false,
  time_limit_minutes: 10,
  marks_per_question: 1,
};

export default function AdminQuizzesPage() {
  const [quizzes, setQuizzes] = useState<QuizWithMeta[]>([]);
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [allQuestions, setAllQuestions] = useState<QuestionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Quiz form modal
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<QuizWithMeta | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Question assignment modal
  const [assignQuiz, setAssignQuiz] = useState<QuizWithMeta | null>(null);
  const [assigned, setAssigned] = useState<AssignedItem[]>([]);
  const [assignSaving, setAssignSaving] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<QuizWithMeta | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [qRes, sRes, bankRes] = await Promise.all([
        fetch('/api/admin/quizzes'),
        fetch('/api/admin/subjects'),
        fetch('/api/admin/questions'),
      ]);
      const [qData, sData, bankData] = await Promise.all([
        qRes.json(),
        sRes.json(),
        bankRes.json(),
      ]);
      setQuizzes(qData.quizzes ?? []);
      setSubjects(sData.subjects ?? []);
      setAllQuestions(bankData.questions ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, subject_id: subjects[0]?.id ?? '' });
    setError(null);
    setDialogOpen(true);
  };

  const openEdit = (quiz: QuizWithMeta) => {
    setEditing(quiz);
    setForm({
      subject_id: quiz.subject_id,
      title_en: quiz.title_en,
      title_ne: quiz.title_ne,
      slug: quiz.slug,
      description_en: quiz.description_en,
      description_ne: quiz.description_ne,
      instructions_en: quiz.instructions_en,
      instructions_ne: quiz.instructions_ne,
      difficulty: quiz.difficulty,
      timer_enabled: quiz.timer_enabled,
      time_limit_minutes: quiz.time_limit_minutes ?? 10,
      marks_per_question: Number(quiz.marks_per_question) || 1,
    });
    setError(null);
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const url = editing ? `/api/admin/quizzes/${editing.id}` : '/api/admin/quizzes';
    const method = editing ? 'PATCH' : 'POST';

    const payload = {
      ...form,
      time_limit_minutes: form.timer_enabled ? Number(form.time_limit_minutes) : null,
      marks_per_question: Number(form.marks_per_question),
    };

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save quiz');
        setSaving(false);
        return;
      }
      setDialogOpen(false);
      setActionMsg(editing ? 'Quiz updated.' : 'Quiz draft created. Now assign questions to publish.');
      await loadData();
    } catch {
      setError('Network error while saving quiz');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (quiz: QuizWithMeta) => {
    setActionMsg(null);
    const res = await fetch(`/api/admin/quizzes/${quiz.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_published: !quiz.is_published }),
    });
    const data = await res.json();
    if (!res.ok) {
      setActionMsg(data.error || 'Cannot publish quiz');
      return;
    }
    await loadData();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/quizzes/${deleteTarget.id}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    setDeleteTarget(null);
    if (!res.ok) {
      setActionMsg(data.error || 'Failed to delete quiz');
      return;
    }
    setActionMsg('Quiz deleted.');
    await loadData();
  };

  const openAssignModal = async (quiz: QuizWithMeta) => {
    setAssignQuiz(quiz);
    const res = await fetch(`/api/admin/quizzes/${quiz.id}/questions`);
    const data = await res.json();
    const items: AssignedItem[] = (data.items ?? []).map(
      (item: {
        question_id: string;
        display_order: number;
        marks: number;
        questions: { question_en: string; question_type: string };
      }) => ({
        question_id: item.question_id,
        display_order: item.display_order,
        marks: Number(item.marks) || 1,
        question_en: item.questions?.question_en ?? '',
        question_type: item.questions?.question_type ?? 'mcq',
      })
    );
    setAssigned(items);
  };

  const addQuestionToQuiz = (q: QuestionRow) => {
    if (assigned.some((a) => a.question_id === q.id)) return;
    setAssigned((prev) => [
      ...prev,
      {
        question_id: q.id,
        display_order: prev.length + 1,
        marks: Number(assignQuiz?.marks_per_question) || 1,
        question_en: q.question_en,
        question_type: q.question_type,
      },
    ]);
  };

  const removeQuestionFromList = (qId: string) => {
    setAssigned((prev) =>
      prev
        .filter((a) => a.question_id !== qId)
        .map((a, idx) => ({ ...a, display_order: idx + 1 }))
    );
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= assigned.length) return;
    const copy = [...assigned];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    setAssigned(copy.map((a, i) => ({ ...a, display_order: i + 1 })));
  };

  const saveAssignedQuestions = async () => {
    if (!assignQuiz) return;
    setAssignSaving(true);
    const res = await fetch(`/api/admin/quizzes/${assignQuiz.id}/questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: assigned.map((a, idx) => ({
          question_id: a.question_id,
          display_order: idx + 1,
          marks: Number(a.marks) || 1,
        })),
      }),
    });
    const data = await res.json();
    setAssignSaving(false);
    if (!res.ok) {
      setActionMsg(data.error || 'Failed to save quiz questions');
      return;
    }
    setAssignQuiz(null);
    setActionMsg('Quiz questions updated.');
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Quizzes Management</h1>
          <p className="text-sm text-muted-foreground">
            Create quizzes, configure timers, assign questions, and publish.
          </p>
        </div>
        <Button onClick={openCreate} disabled={subjects.length === 0}>
          <Plus className="h-4 w-4" />
          Create Quiz
        </Button>
      </div>

      {actionMsg && (
        <div className="rounded-lg border bg-card px-4 py-3 text-sm font-medium">
          {actionMsg}
        </div>
      )}

      {loading ? (
        <Card className="h-48 animate-pulse bg-muted/40" />
      ) : quizzes.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground">
          No quizzes yet. Create a subject first, then click &ldquo;Create Quiz&rdquo;.
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {quizzes.map((quiz) => (
            <Card key={quiz.id} className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={quiz.is_published ? 'success' : 'muted'}>
                      {quiz.is_published ? 'Published' : 'Draft'}
                    </Badge>
                    <Badge variant="outline">{quiz.subjects?.name_en ?? 'Subject'}</Badge>
                    <Badge variant="secondary">{quiz.question_count} Qs</Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {quiz.timer_enabled ? `${quiz.time_limit_minutes}m` : 'No timer'}
                  </span>
                </div>
                <h2 className="text-lg font-bold">{quiz.title_en}</h2>
                <p className="text-sm font-medium text-muted-foreground">{quiz.title_ne}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={quiz.is_published}
                    onCheckedChange={() => togglePublish(quiz)}
                  />
                  <span className="text-xs font-medium">
                    {quiz.is_published ? 'Published' : 'Draft'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => openAssignModal(quiz)}>
                    <ListChecks className="h-3.5 w-3.5" />
                    Questions
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => openEdit(quiz)}>
                    <Edit2 className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeleteTarget(quiz)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Quiz Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Quiz' : 'Create Quiz'}</DialogTitle>
            <DialogDescription>
              Configure bilingual quiz details and timer settings.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Subject *</Label>
                <Select
                  value={form.subject_id}
                  onValueChange={(v) => setForm({ ...form, subject_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name_en} ({s.name_ne})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Difficulty</Label>
                <Select
                  value={form.difficulty}
                  onValueChange={(v) => setForm({ ...form, difficulty: v as QuizDifficulty })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="easy">Easy</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="hard">Hard</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Quiz Title (English) *</Label>
                <Input
                  required
                  value={form.title_en}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      title_en: val,
                      slug: editing ? prev.slug : toSlug(val),
                    }));
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Quiz Title (Nepali) *</Label>
                <Input
                  required
                  value={form.title_ne}
                  onChange={(e) => setForm({ ...form, title_ne: e.target.value })}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>URL Slug *</Label>
                <Input
                  required
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: toSlug(e.target.value) })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Default Marks per Question *</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="0.5"
                  required
                  value={form.marks_per_question}
                  onChange={(e) =>
                    setForm({ ...form, marks_per_question: Number(e.target.value) })
                  }
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Description (English)</Label>
                <Textarea
                  value={form.description_en}
                  onChange={(e) => setForm({ ...form, description_en: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Description (Nepali)</Label>
                <Textarea
                  value={form.description_ne}
                  onChange={(e) => setForm({ ...form, description_ne: e.target.value })}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Instructions (English)</Label>
                <Textarea
                  value={form.instructions_en}
                  onChange={(e) => setForm({ ...form, instructions_en: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Instructions (Nepali)</Label>
                <Textarea
                  value={form.instructions_ne}
                  onChange={(e) => setForm({ ...form, instructions_ne: e.target.value })}
                />
              </div>
            </div>

            <div className="rounded-lg border p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <Label>Enable Countdown Timer</Label>
                <Switch
                  checked={form.timer_enabled}
                  onCheckedChange={(v) => setForm({ ...form, timer_enabled: v })}
                />
              </div>
              {form.timer_enabled && (
                <div className="space-y-1.5">
                  <Label>Time Limit (Minutes) *</Label>
                  <Input
                    type="number"
                    min="1"
                    required
                    value={form.time_limit_minutes}
                    onChange={(e) =>
                      setForm({ ...form, time_limit_minutes: Number(e.target.value) })
                    }
                  />
                </div>
              )}
            </div>

            {error && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Quiz'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Questions Modal */}
      <Dialog open={!!assignQuiz} onOpenChange={(o) => !o && setAssignQuiz(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Manage Quiz Questions — {assignQuiz?.title_en}</DialogTitle>
            <DialogDescription>
              Select questions from the question bank and set their display order.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 md:grid-cols-2">
            {/* Selected Questions */}
            <div className="space-y-2">
              <h3 className="text-sm font-bold">Assigned Questions ({assigned.length})</h3>
              <div className="max-h-72 overflow-y-auto space-y-2 rounded-lg border p-2">
                {assigned.length === 0 ? (
                  <p className="text-xs text-muted-foreground p-3 text-center">
                    No questions assigned yet.
                  </p>
                ) : (
                  assigned.map((item, idx) => (
                    <div
                      key={item.question_id}
                      className="rounded-lg border bg-muted/30 p-2.5 text-xs space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold">
                          {idx + 1}. {item.question_en}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 text-destructive"
                          onClick={() => removeQuestionFromList(item.question_id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="outline" className="text-[10px]">
                          {item.question_type}
                        </Badge>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => moveItem(idx, -1)}
                            disabled={idx === 0}
                          >
                            <ArrowUp className="h-3 w-3" />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => moveItem(idx, 1)}
                            disabled={idx === assigned.length - 1}
                          >
                            <ArrowDown className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Question Bank */}
            <div className="space-y-2">
              <h3 className="text-sm font-bold">Question Bank</h3>
              <div className="max-h-72 overflow-y-auto space-y-2 rounded-lg border p-2">
                {allQuestions.map((q) => {
                  const alreadyAdded = assigned.some((a) => a.question_id === q.id);
                  return (
                    <div
                      key={q.id}
                      className="rounded-lg border p-2.5 text-xs flex items-start justify-between gap-2"
                    >
                      <div className="space-y-1">
                        <p className="font-medium line-clamp-2">{q.question_en}</p>
                        <Badge variant="outline" className="text-[10px]">
                          {q.question_type}
                        </Badge>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant={alreadyAdded ? 'outline' : 'default'}
                        disabled={alreadyAdded}
                        onClick={() => addQuestionToQuiz(q)}
                      >
                        {alreadyAdded ? 'Added' : 'Add'}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignQuiz(null)}>
              Cancel
            </Button>
            <Button onClick={saveAssignedQuestions} disabled={assignSaving}>
              {assignSaving ? 'Saving...' : 'Save Questions'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Quiz?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &ldquo;{deleteTarget?.title_en}&rdquo;?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
