"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { NoteForm } from "@/components/notes/NoteForm";
import { useStudyContext } from "@/context/StudyContext";
import { LoadingSkeleton } from "@/components/ui/Primitives";

export default function NewNote() {
  const { createNote, loading } = useStudyContext();
  const router = useRouter();
  return <>
    <Link href="/notes" className="text-link back-link"><ArrowLeft size={16} /> My notes</Link>
    <header className="page-heading"><div><h1>New note</h1><p>Add lecture notes or a topic you want to revise.</p></div></header>
    {loading ? <LoadingSkeleton count={2} /> : <NoteForm onSave={(value) => { const note = createNote(value); router.push("/notes/" + note.id); }} />}
  </>;
}
