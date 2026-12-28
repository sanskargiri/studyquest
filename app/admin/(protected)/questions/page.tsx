'use client';

import { useEffect, useMemo, useState } from 'react';
import { Edit2, Plus, Search, Trash2 } from 'lucide-react';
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
import type { QuestionRow, QuestionType, SubjectRow } from '@/types/database';

interface QuestionWithSubject extends QuestionRow {
  subjects?: { id: string; name_en: string; name_ne: string };
}

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState<QuestionWithSubject[]>([]);
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<QuestionWithSubject | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<QuestionWithSubject | null>(null);

  // Form state
  const [subjectId, setSubjectId] = useState('');
  const [questionType, setQuestionType] = useState<QuestionType>('mcq');
  const [questionEn, setQuestionEn] = useState('');
  const [questionNe, setQuestionNe] = useState('');
  const [optionsEn, setOptionsEn] = useState<[string, string, string, string]>(['', '', '', '']);
  const [optionsNe, setOptionsNe] = useState<[string, string, string, string]>(['', '', '', '']);
  const [mcqCorrectIdx, setMcqCorrectIdx] = useState<number>(0);
  const [tfCorrect, setTfCorrect] = useState<boolean>(true);
  const [acceptedEnText, setAcceptedEnText] = useState('');
  const [acceptedNeText, setAcceptedNeText] = useState('');
  const [explanationEn, setExplanationEn] = useState('');
  const [explanationNe, setExplanationNe] = useState('');
  const [isPublished, setIsPublished] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [qRes, sRes] = await Promise.all([
        fetch('/api/admin/questions'),
        fetch('/api/admin/subjects'),
      ]);
      const [qData, sData] = await Promise.all([qRes.json(), sRes.json()]);
      setQuestions(qData.questions ?? []);
      setSubjects(sData.subjects ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredQuestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      if (typeFilter !== 'all' && item.question_type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.question_en.toLowerCase().includes(q) ||
        item.question_ne.toLowerCase().includes(q)
      );
    });
  }, [questions, search, typeFilter]);

  const openCreate = () => {
    setEditing(null);
    setSubjectId(subjects[0]?.id ?? '');
    setQuestionType('mcq');
    setQuestionEn('');
    setQuestionNe('');
    setOptionsEn(['', '', '', '']);
    setOptionsNe(['', '', '', '']);
    setMcqCorrectIdx(0);
    setTfCorrect(true);
    setAcceptedEnText('');
    setAcceptedNeText('');
    setExplanationEn('');
    setExplanationNe('');
    setIsPublished(true);
    setError(null);
    setDialogOpen(true);
  };

  const openEdit = (item: QuestionWithSubject) => {
    setEditing(item);
    setSubjectId(item.subject_id);
    setQuestionType(item.question_type);
    setQuestionEn(item.question_en);
    setQuestionNe(item.question_ne);
    setOptionsEn(item.options?.en ?? ['', '', '', '']);
    setOptionsNe(item.options?.ne ?? ['', '', '', '']);
    setMcqCorrectIdx('index' in item.correct_answer ? item.correct_answer.index : 0);
    setTfCorrect('value' in item.correct_answer ? item.correct_answer.value : true);
    setAcceptedEnText((item.accepted_answers?.en ?? []).join(', '));
    setAcceptedNeText((item.accepted_answers?.ne ?? []).join(', '));
    setExplanationEn(item.explanation_en);
    setExplanationNe(item.explanation_ne);
    setIsPublished(item.is_published);
    setError(null);
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    let payload: Record<string, unknown> = {
      subject_id: subjectId,
      question_type: questionType,
      question_en: questionEn,
      question_ne: questionNe,
      explanation_en: explanationEn,
      explanation_ne: explanationNe,
      is_published: isPublished,
    };

    if (questionType === 'mcq') {
      payload = {
        ...payload,
        options: { en: optionsEn, ne: optionsNe },
        correct_answer: { index: mcqCorrectIdx },
        accepted_answers: null,
      };
    } else if (questionType === 'true_false') {
      payload = {
        ...payload,
        options: null,
        correct_answer: { value: tfCorrect },
        accepted_answers: null,
      };
    } else {
      const enList = acceptedEnText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const neList = acceptedNeText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      payload = {
        ...payload,
        options: null,
        correct_answer: { en: enList[0] ?? '', ne: neList[0] ?? '' },
        accepted_answers: { en: enList, ne: neList },
      };
    }

    const url = editing ? `/api/admin/questions/${editing.id}` : '/api/admin/questions';
    const method = editing ? 'PATCH' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save question');
        setSaving(false);
        return;
      }
      setDialogOpen(false);
      setActionMsg(editing ? 'Question updated.' : 'Question created.');
      await loadData();
    } catch {
      setError('Network error while saving question');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/questions/${deleteTarget.id}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    setDeleteTarget(null);
    if (!res.ok) {
      setActionMsg(data.error || 'Failed to delete question');
      return;
    }
    setActionMsg('Question deleted.');
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Question Bank</h1>
          <p className="text-sm text-muted-foreground">
            Manually author bilingual MCQ, True/False, and Fill-in-the-Blank questions.
          </p>
        </div>
        <Button onClick={openCreate} disabled={subjects.length === 0}>
          <Plus className="h-4 w-4" />
          Add Question
        </Button>
      </div>

      {/* Search & Type Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions in English or Nepali..."
            className="pl-9"
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full sm:w-52">
            <SelectValue placeholder="Filter by type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="mcq">Multiple Choice (MCQ)</SelectItem>
            <SelectItem value="true_false">True / False</SelectItem>
            <SelectItem value="fill_blank">Fill in the Blanks</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {actionMsg && (
        <div className="rounded-lg border bg-card px-4 py-3 text-sm font-medium">
          {actionMsg}
        </div>
      )}

      {loading ? (
        <Card className="h-48 animate-pulse bg-muted/40" />
      ) : filteredQuestions.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground">
          No questions found matching your filter.
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredQuestions.map((item) => (
            <Card key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="default">{item.question_type}</Badge>
                  <Badge variant="outline">{item.subjects?.name_en ?? 'Subject'}</Badge>
                  <Badge variant={item.is_published ? 'success' : 'muted'}>
                    {item.is_published ? 'Published' : 'Draft'}
                  </Badge>
                </div>
                <p className="font-semibold text-sm">{item.question_en}</p>
                <p className="text-xs text-muted-foreground">{item.question_ne}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button variant="outline" size="sm" onClick={() => openEdit(item)}>
                  <Edit2 className="h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setDeleteTarget(item)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Question Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Question' : 'Add Question'}</DialogTitle>
            <DialogDescription>
              All fields are authored manually in both English and Nepali.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Subject *</Label>
                <Select value={subjectId} onValueChange={setSubjectId}>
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
                <Label>Question Type *</Label>
                <Select
                  value={questionType}
                  onValueChange={(v) => setQuestionType(v as QuestionType)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mcq">Multiple Choice (MCQ)</SelectItem>
                    <SelectItem value="true_false">True / False</SelectItem>
                    <SelectItem value="fill_blank">Fill in the Blanks</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Question (English) *</Label>
                <Textarea
                  required
                  value={questionEn}
                  onChange={(e) => setQuestionEn(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Question (Nepali) *</Label>
                <Textarea
                  required
                  value={questionNe}
                  onChange={(e) => setQuestionNe(e.target.value)}
                />
              </div>
            </div>

            {/* Dynamic Answer Section */}
            {questionType === 'mcq' && (
              <div className="rounded-xl border p-4 space-y-3 bg-muted/20">
                <Label className="font-bold">MCQ Options (4 options in English &amp; Nepali)</Label>
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="grid gap-2 sm:grid-cols-2 items-center">
                    <Input
                      required
                      placeholder={`Option ${['A', 'B', 'C', 'D'][idx]} (English)`}
                      value={optionsEn[idx]}
                      onChange={(e) => {
                        const next = [...optionsEn] as [string, string, string, string];
                        next[idx] = e.target.value;
                        setOptionsEn(next);
                      }}
                    />
                    <Input
                      required
                      placeholder={`Option ${['A', 'B', 'C', 'D'][idx]} (Nepali)`}
                      value={optionsNe[idx]}
                      onChange={(e) => {
                        const next = [...optionsNe] as [string, string, string, string];
                        next[idx] = e.target.value;
                        setOptionsNe(next);
                      }}
                    />
                  </div>
                ))}
                <div className="space-y-1.5 pt-1">
                  <Label>Correct Option *</Label>
                  <Select
                    value={String(mcqCorrectIdx)}
                    onValueChange={(v) => setMcqCorrectIdx(Number(v))}
                  >
                    <SelectTrigger className="w-48">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">Option A</SelectItem>
                      <SelectItem value="1">Option B</SelectItem>
                      <SelectItem value="2">Option C</SelectItem>
                      <SelectItem value="3">Option D</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {questionType === 'true_false' && (
              <div className="rounded-xl border p-4 space-y-2 bg-muted/20">
                <Label className="font-bold">Correct Answer *</Label>
                <Select
                  value={tfCorrect ? 'true' : 'false'}
                  onValueChange={(v) => setTfCorrect(v === 'true')}
                >
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">True (सत्य)</SelectItem>
                    <SelectItem value="false">False (असत्य)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {questionType === 'fill_blank' && (
              <div className="rounded-xl border p-4 space-y-3 bg-muted/20">
                <Label className="font-bold">
                  Accepted Answers (comma-separated for multiple valid answers) *
                </Label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Accepted Answers (English) *</Label>
                    <Input
                      required
                      placeholder="e.g., HyperText Transfer Protocol, HTTP"
                      value={acceptedEnText}
                      onChange={(e) => setAcceptedEnText(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Accepted Answers (Nepali) *</Label>
                    <Input
                      required
                      placeholder="e.g., हाइपरटेक्स्ट ट्रान्सफर प्रोटोकल"
                      value={acceptedNeText}
                      onChange={(e) => setAcceptedNeText(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Explanation (English)</Label>
                <Textarea
                  value={explanationEn}
                  onChange={(e) => setExplanationEn(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Explanation (Nepali)</Label>
                <Textarea
                  value={explanationNe}
                  onChange={(e) => setExplanationNe(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Switch checked={isPublished} onCheckedChange={setIsPublished} />
              <Label>Published (available for quizzes)</Label>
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
                {saving ? 'Saving...' : 'Save Question'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Question?</AlertDialogTitle>
            <AlertDialogDescription>
              Questions currently assigned to a quiz cannot be deleted until removed from that quiz.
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
