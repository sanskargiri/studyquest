'use client';

import { useEffect, useState } from 'react';
import { Edit2, Plus, Trash2 } from 'lucide-react';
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
import type { CourseRow, SubjectRow } from '@/types/database';

interface SubjectWithCourse extends SubjectRow {
  courses?: { id: string; name_en: string; name_ne: string; slug: string };
}

const emptyForm = {
  course_id: '',
  name_en: '',
  name_ne: '',
  slug: '',
  description_en: '',
  description_ne: '',
  is_published: false,
};

export default function AdminSubjectsPage() {
  const [subjects, setSubjects] = useState<SubjectWithCourse[]>([]);
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SubjectWithCourse | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SubjectWithCourse | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [sRes, cRes] = await Promise.all([
        fetch('/api/admin/subjects'),
        fetch('/api/admin/courses'),
      ]);
      const sData = await sRes.json();
      const cData = await cRes.json();
      setSubjects(sData.subjects ?? []);
      setCourses(cData.courses ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, course_id: courses[0]?.id ?? '' });
    setError(null);
    setDialogOpen(true);
  };

  const openEdit = (subject: SubjectWithCourse) => {
    setEditing(subject);
    setForm({
      course_id: subject.course_id,
      name_en: subject.name_en,
      name_ne: subject.name_ne,
      slug: subject.slug,
      description_en: subject.description_en,
      description_ne: subject.description_ne,
      is_published: subject.is_published,
    });
    setError(null);
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const url = editing ? `/api/admin/subjects/${editing.id}` : '/api/admin/subjects';
    const method = editing ? 'PATCH' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save subject');
        setSaving(false);
        return;
      }
      setDialogOpen(false);
      setActionMsg(editing ? 'Subject updated.' : 'Subject created.');
      await loadData();
    } catch {
      setError('Network error while saving subject');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (subject: SubjectWithCourse) => {
    setActionMsg(null);
    const res = await fetch(`/api/admin/subjects/${subject.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_published: !subject.is_published }),
    });
    const data = await res.json();
    if (!res.ok) {
      setActionMsg(data.error || 'Failed to update publish status');
      return;
    }
    await loadData();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/subjects/${deleteTarget.id}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    setDeleteTarget(null);
    if (!res.ok) {
      setActionMsg(data.error || 'Failed to delete subject');
      return;
    }
    setActionMsg('Subject deleted.');
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Subjects Management</h1>
          <p className="text-sm text-muted-foreground">
            Manage bilingual subjects under each academic course.
          </p>
        </div>
        <Button onClick={openCreate} disabled={courses.length === 0}>
          <Plus className="h-4 w-4" />
          Add Subject
        </Button>
      </div>

      {actionMsg && (
        <div className="rounded-lg border bg-card px-4 py-3 text-sm font-medium">
          {actionMsg}
        </div>
      )}

      {loading ? (
        <Card className="h-48 animate-pulse bg-muted/40" />
      ) : subjects.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground">
          No subjects yet. Create a course first, then add subjects.
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {subjects.map((subject) => (
            <Card key={subject.id} className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={subject.is_published ? 'success' : 'muted'}>
                      {subject.is_published ? 'Published' : 'Draft'}
                    </Badge>
                    <Badge variant="outline">{subject.courses?.name_en ?? 'Course'}</Badge>
                  </div>
                  <span className="text-xs text-muted-foreground font-mono">/{subject.slug}</span>
                </div>
                <h2 className="text-lg font-bold">{subject.name_en}</h2>
                <p className="text-sm font-medium text-muted-foreground">{subject.name_ne}</p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={subject.is_published}
                    onCheckedChange={() => togglePublish(subject)}
                  />
                  <span className="text-xs font-medium">
                    {subject.is_published ? 'Published' : 'Unpublished'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(subject)}>
                    <Edit2 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeleteTarget(subject)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Subject' : 'Add New Subject'}</DialogTitle>
            <DialogDescription>Each subject belongs to one parent course.</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Parent Course *</Label>
              <Select
                value={form.course_id}
                onValueChange={(v) => setForm({ ...form, course_id: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select course" />
                </SelectTrigger>
                <SelectContent>
                  {courses.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name_en} ({c.name_ne})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Subject Name (English) *</Label>
                <Input
                  required
                  value={form.name_en}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      name_en: val,
                      slug: editing ? prev.slug : toSlug(val),
                    }));
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Subject Name (Nepali) *</Label>
                <Input
                  required
                  value={form.name_ne}
                  onChange={(e) => setForm({ ...form, name_ne: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>URL Slug *</Label>
              <Input
                required
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: toSlug(e.target.value) })}
              />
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

            <div className="flex items-center gap-2">
              <Switch
                checked={form.is_published}
                onCheckedChange={(v) => setForm({ ...form, is_published: v })}
              />
              <Label>Publish immediately</Label>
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
                {saving ? 'Saving...' : 'Save Subject'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Subject?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &ldquo;{deleteTarget?.name_en}&rdquo;? Subjects with
              existing quizzes or questions cannot be deleted.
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
