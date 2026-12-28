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
import type { CourseRow } from '@/types/database';

const emptyForm = {
  name_en: '',
  name_ne: '',
  slug: '',
  description_en: '',
  description_ne: '',
  image_url: '',
  is_published: false,
};

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CourseRow | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CourseRow | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const loadCourses = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/courses');
      const data = await res.json();
      setCourses(data.courses ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setError(null);
    setDialogOpen(true);
  };

  const openEdit = (course: CourseRow) => {
    setEditing(course);
    setForm({
      name_en: course.name_en,
      name_ne: course.name_ne,
      slug: course.slug,
      description_en: course.description_en,
      description_ne: course.description_ne,
      image_url: course.image_url ?? '',
      is_published: course.is_published,
    });
    setError(null);
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const url = editing ? `/api/admin/courses/${editing.id}` : '/api/admin/courses';
    const method = editing ? 'PATCH' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save course');
        setSaving(false);
        return;
      }
      setDialogOpen(false);
      setActionMsg(editing ? 'Course updated.' : 'Course created.');
      await loadCourses();
    } catch {
      setError('Network error while saving course');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (course: CourseRow) => {
    setActionMsg(null);
    const res = await fetch(`/api/admin/courses/${course.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_published: !course.is_published }),
    });
    const data = await res.json();
    if (!res.ok) {
      setActionMsg(data.error || 'Failed to update publish status');
      return;
    }
    await loadCourses();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/courses/${deleteTarget.id}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    setDeleteTarget(null);
    if (!res.ok) {
      setActionMsg(data.error || 'Failed to delete course');
      return;
    }
    setActionMsg('Course deleted.');
    await loadCourses();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Courses Management</h1>
          <p className="text-sm text-muted-foreground">
            Add, edit, publish, or remove academic courses in English and Nepali.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Course
        </Button>
      </div>

      {actionMsg && (
        <div className="rounded-lg border bg-card px-4 py-3 text-sm font-medium">
          {actionMsg}
        </div>
      )}

      {loading ? (
        <Card className="h-48 animate-pulse bg-muted/40" />
      ) : courses.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground">
          No courses yet. Click &ldquo;Add Course&rdquo; to create your first course.
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {courses.map((course) => (
            <Card key={course.id} className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={course.is_published ? 'success' : 'muted'}>
                    {course.is_published ? 'Published' : 'Draft'}
                  </Badge>
                  <span className="text-xs text-muted-foreground font-mono">/{course.slug}</span>
                </div>
                <h2 className="text-lg font-bold">{course.name_en}</h2>
                <p className="text-sm font-medium text-muted-foreground">{course.name_ne}</p>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {course.description_en}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={course.is_published}
                    onCheckedChange={() => togglePublish(course)}
                  />
                  <span className="text-xs font-medium">
                    {course.is_published ? 'Published' : 'Unpublished'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(course)}>
                    <Edit2 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeleteTarget(course)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Course' : 'Add New Course'}</DialogTitle>
            <DialogDescription>
              Provide both English and Nepali names and descriptions.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Course Name (English) *</Label>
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
                <Label>Course Name (Nepali) *</Label>
                <Input
                  required
                  value={form.name_ne}
                  onChange={(e) => setForm({ ...form, name_ne: e.target.value })}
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
                <Label>Image URL (Optional)</Label>
                <Input
                  type="url"
                  value={form.image_url}
                  onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                  placeholder="https://..."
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
                {saving ? 'Saving...' : 'Save Course'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Course?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &ldquo;{deleteTarget?.name_en}&rdquo;? Courses with
              existing subjects cannot be deleted until those subjects are removed.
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
