import { z } from 'zod';

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const nonEmptyTrimmed = (label: string) =>
  z.string().trim().min(1, `${label} is required`);

export const courseSchema = z.object({
  name_en: nonEmptyTrimmed('English course name'),
  name_ne: nonEmptyTrimmed('Nepali course name'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(slugRegex, 'Slug must contain only lowercase letters, numbers, and hyphens'),
  description_en: z.string().trim().default(''),
  description_ne: z.string().trim().default(''),
  image_url: z
    .string()
    .trim()
    .url('Image URL must be a valid URL')
    .nullable()
    .optional()
    .or(z.literal('')),
  is_published: z.boolean().default(false),
});

export const subjectSchema = z.object({
  course_id: z.string().uuid('Valid parent course is required'),
  name_en: nonEmptyTrimmed('English subject name'),
  name_ne: nonEmptyTrimmed('Nepali subject name'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(slugRegex, 'Slug must contain only lowercase letters, numbers, and hyphens'),
  description_en: z.string().trim().default(''),
  description_ne: z.string().trim().default(''),
  is_published: z.boolean().default(false),
});

export const quizBaseSchema = z.object({
  subject_id: z.string().uuid('Valid parent subject is required'),
  title_en: nonEmptyTrimmed('English quiz title'),
  title_ne: nonEmptyTrimmed('Nepali quiz title'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(slugRegex, 'Slug must contain only lowercase letters, numbers, and hyphens'),
  description_en: z.string().trim().default(''),
  description_ne: z.string().trim().default(''),
  instructions_en: z.string().trim().default(''),
  instructions_ne: z.string().trim().default(''),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  timer_enabled: z.boolean().default(false),
  time_limit_minutes: z.number().int().positive().nullable().optional(),
  marks_per_question: z.number().positive('Marks per question must be positive').default(1),
  is_published: z.boolean().default(false),
});

export const quizUpdateSchema = quizBaseSchema.partial();

export const quizSchema = quizBaseSchema.superRefine((data, ctx) => {
  if (data.timer_enabled && (!data.time_limit_minutes || data.time_limit_minutes <= 0)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['time_limit_minutes'],
      message: 'Time limit in minutes must be positive when timer is enabled',
    });
  }
});

const mcqOptionsSchema = z.object({
  en: z.tuple([
    nonEmptyTrimmed('English Option A'),
    nonEmptyTrimmed('English Option B'),
    nonEmptyTrimmed('English Option C'),
    nonEmptyTrimmed('English Option D'),
  ]),
  ne: z.tuple([
    nonEmptyTrimmed('Nepali Option A'),
    nonEmptyTrimmed('Nepali Option B'),
    nonEmptyTrimmed('Nepali Option C'),
    nonEmptyTrimmed('Nepali Option D'),
  ]),
});

export const questionSchema = z
  .object({
    subject_id: z.string().uuid('Valid subject is required'),
    question_type: z.enum(['mcq', 'true_false', 'fill_blank']),
    question_en: nonEmptyTrimmed('English question'),
    question_ne: nonEmptyTrimmed('Nepali question'),
    options: mcqOptionsSchema.nullable().optional(),
    correct_answer: z.union([
      z.object({ index: z.number().int().min(0).max(3) }),
      z.object({ value: z.boolean() }),
      z.object({
        en: nonEmptyTrimmed('English correct answer'),
        ne: nonEmptyTrimmed('Nepali correct answer'),
      }),
    ]),
    accepted_answers: z
      .object({
        en: z.array(nonEmptyTrimmed('English accepted answer')).min(1),
        ne: z.array(nonEmptyTrimmed('Nepali accepted answer')).min(1),
      })
      .nullable()
      .optional(),
    explanation_en: z.string().trim().default(''),
    explanation_ne: z.string().trim().default(''),
    is_published: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.question_type === 'mcq') {
      if (!data.options) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['options'],
          message: 'MCQ questions must include 4 options in both English and Nepali',
        });
      }
      if (!('index' in data.correct_answer)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['correct_answer'],
          message: 'MCQ questions must select one correct option (0-3)',
        });
      }
    } else if (data.question_type === 'true_false') {
      if (!('value' in data.correct_answer)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['correct_answer'],
          message: 'True/False questions must specify true or false as correct answer',
        });
      }
    } else if (data.question_type === 'fill_blank') {
      if (!data.accepted_answers || data.accepted_answers.en.length === 0 || data.accepted_answers.ne.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['accepted_answers'],
          message: 'Fill in the Blanks must have at least one accepted answer in English and Nepali',
        });
      }
    }
  });

export const quizQuestionsAssignSchema = z.object({
  items: z
    .array(
      z.object({
        question_id: z.string().uuid(),
        display_order: z.number().int().positive(),
        marks: z.number().positive().default(1),
      })
    )
    .refine(
      (items) => new Set(items.map((i) => i.question_id)).size === items.length,
      'Duplicate questions in the same quiz are not allowed'
    ),
});

export const quizStartSchema = z.object({
  quizSlug: z.string().trim().min(1, 'Quiz slug is required'),
});

export const quizSubmitSchema = z.object({
  attemptId: z.string().uuid('Valid attemptId is required'),
  language: z.enum(['en', 'ne']).default('en'),
  answers: z.record(
    z.string().uuid(),
    z.union([z.number().int().min(0).max(3), z.boolean(), z.string(), z.null()])
  ),
});
