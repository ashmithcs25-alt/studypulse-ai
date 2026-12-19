export const difficulties = ["Easy", "Medium", "Hard"] as const;
export const statuses = ["To Study", "Revising", "Mastered"] as const;
export type Difficulty = (typeof difficulties)[number];
export type Status = (typeof statuses)[number];
export type Source = "live" | "demo";
export interface Summary {
  tldr: string;
  keyPoints: string[];
  formulasOrTerms: string[];
  examQuestions: string[];
  source: Source;
}
export interface Question {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}
export interface Quiz { questions: Question[]; source: Source }
export interface NoteInput {
  title: string;
  subject: string;
  content: string;
  difficulty: Difficulty;
  status: Status;
  examDate: string;
}
export interface Note extends NoteInput {
  id: string;
  createdAt: string;
  updatedAt: string;
  summary?: Summary;
}
export type PlanNote = Pick<Note, "id" | "title" | "subject" | "difficulty" | "status" | "examDate">;
export interface Session {
  noteId: string;
  title: string;
  subject: string;
  minutes: number;
  task: string;
}
export interface PlanDay { date: string; sessions: Session[] }
export interface Plan { overview: string; days: PlanDay[]; source: Source }
export interface Filters {
  search: string;
  subject: string;
  difficulty: string;
  status: string;
  sort: "recent" | "exam" | "title";
}
