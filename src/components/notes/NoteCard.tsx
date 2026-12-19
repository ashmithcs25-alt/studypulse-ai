import Link from "next/link";
import { ArrowUpRight, BookOpen, CalendarDays, CircuitBoard, Cpu, Database, GitBranch, Network, Shapes } from "lucide-react";
import { Badge } from "@/components/ui/Primitives";
import { formatDate } from "@/lib/dates";
import type { Note, Status } from "@/types";

const subjectStyles = [
  { test: /operating|system software/i, icon: Cpu, tone: "violet" },
  { test: /data structure|algorithm/i, icon: GitBranch, tone: "blue" },
  { test: /logic|electronic/i, icon: CircuitBoard, tone: "amber" },
  { test: /database/i, icon: Database, tone: "teal" },
  { test: /network/i, icon: Network, tone: "blue" },
  { test: /math/i, icon: Shapes, tone: "rose" },
];
export const statusTones: Record<Status, string> = { "To Study": "neutral", Revising: "violet", Mastered: "teal" };
export function SubjectIcon({ subject }: { subject: string }) {
  const { icon: Icon, tone } = subjectStyles.find(({ test }) => test.test(subject)) ?? { icon: BookOpen, tone: "violet" };
  return <span className={"icon-tile " + tone}><Icon size={18} strokeWidth={1.9} aria-hidden="true" /></span>;
}
export function NoteCard({ note, compact = false }: { note: Note; compact?: boolean }) {
  const { title, subject, id, status, difficulty, content, examDate } = note;
  return <Link href={"/notes/" + id} className={compact ? "note-row" : "note-card"}>
    <div className="note-ident">
      <SubjectIcon subject={subject} />
      <div className="min-w-0"><h3>{title}</h3><p>{subject}</p></div>
    </div>
    {!compact && <p className="note-preview">{content}</p>}
    <div className="note-meta">
      {!compact && <Badge tone={difficulty === "Hard" ? "rose" : difficulty === "Medium" ? "amber" : "blue"}>{difficulty}</Badge>}
      <Badge tone={statusTones[status]} dot>{status}</Badge>
      {!compact && <span className="note-date"><CalendarDays size={14} />{formatDate(examDate)}</span>}
    </div>
    {compact && <ArrowUpRight className="note-arrow" size={16} aria-hidden="true" />}
  </Link>;
}
