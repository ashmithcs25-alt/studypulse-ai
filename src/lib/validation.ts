import { z } from "zod";
import { difficulties, statuses } from "@/types";

export const dateSchema = z.iso.date({ error: "Choose a valid exam date." });
export const idSchema = z.string().regex(/^[a-zA-Z0-9-]{1,64}$/);
export const noteSchema = z.object({
  title: z.string().trim().min(1, "Enter a note title.").max(120, "Use 120 characters or fewer."),
  subject: z.string().trim().min(1, "Enter a subject.").max(70, "Use 70 characters or fewer."),
  content: z.string().trim().min(30, "Add at least 30 characters of study notes.").max(32000, "Use 32,000 characters or fewer."),
  difficulty: z.enum(difficulties),
  status: z.enum(statuses),
  examDate: dateSchema,
});
export const summarySchema = z.object({
  tldr: z.string().min(1).max(2000),
  keyPoints: z.array(z.string().min(1).max(1200)).min(1).max(12),
  formulasOrTerms: z.array(z.string().min(1).max(1200)).max(12),
  examQuestions: z.array(z.string().min(1).max(1200)).min(1).max(12),
});
export const questionShape = z.object({
  question: z.string().min(1).max(1600),
  options: z.array(z.string().min(1).max(1000)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(1).max(1600),
});
const questionSchema = questionShape.refine(({ options }) => new Set(options.map((option) => option.trim().toLowerCase())).size === 4);
export const quizSchema = z.object({ questions: z.array(questionSchema).length(5) })
  .refine(({ questions }) => new Set(questions.map(({ question }) => question.trim().toLowerCase())).size === 5);
export const savedSummarySchema = summarySchema.extend({ source: z.enum(["live", "demo"]) });
export const noteResponseSchema = noteSchema.extend({
  id: idSchema, createdAt: z.iso.datetime(), updatedAt: z.iso.datetime(), summary: savedSummarySchema.optional(),
});
export const planNoteSchema = noteSchema.omit({ content: true }).extend({ id: idSchema });
export const planInputSchema = z.object({
  notes: z.array(planNoteSchema).min(1, "Add at least one note to build a plan.").max(150),
  today: dateSchema.optional(),
}).refine(({ notes }) => new Set(notes.map(({ id }) => id)).size === notes.length, "Note IDs must be unique.");
export const planSchema = z.object({
  overview: z.string().min(1).max(1200),
  days: z.array(z.object({
    date: dateSchema,
    sessions: z.array(z.object({
      noteId: idSchema, title: z.string().min(1).max(120), subject: z.string().min(1).max(70),
      minutes: z.number().int().min(10).max(90), task: z.string().min(1).max(500),
    })).min(1).max(5),
  })).min(1).max(7),
});
