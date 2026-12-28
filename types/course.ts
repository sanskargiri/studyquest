import type { CourseRow, SubjectRow } from './database';

export interface PublicCourse extends CourseRow {
  subject_count: number;
}

export interface PublicSubject extends SubjectRow {
  quiz_count: number;
}

export interface PublicCourseDetail extends CourseRow {
  subjects: PublicSubject[];
}
