"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, BookOpen, CalendarDays, Check, CircleHelp, FileText, Pencil, RotateCcw, Sparkles, Trash2, X } from "lucide-react";
import { useStudyContext } from "@/context/StudyContext";
import { Badge, Button, ButtonLink, EmptyState, ErrorBanner, LoadingSkeleton, Modal, Spinner } from "@/components/ui/Primitives";
import { formatDate } from "@/lib/dates";
import { fetchJson, messageOf } from "@/lib/http";
import { statuses, type Note, type Quiz, type Status, type Summary } from "@/types";
import { NoteForm } from "./NoteForm";
import { SubjectIcon } from "./NoteCard";

const tabs = [
  { id: "note", label: "Study note", icon: FileText },
  { id: "summary", label: "AI summary", icon: Sparkles },
  { id: "quiz", label: "Quick quiz", icon: CircleHelp },
] as const;

export function NoteDetail({ id }: { id: string }) {
  const { notes, loading } = useStudyContext();
  const note = notes.find((item) => item.id === id);
  if (loading) return <LoadingSkeleton />;
  if (!note) return <div className="panel"><EmptyState icon={BookOpen} title="Note not found" description="It may have been deleted or belong to another browser workspace." action={<ButtonLink href="/notes">Back to my notes</ButtonLink>} /></div>;
  return <Detail key={id} note={note} />;
}

function Detail({ note }: { note: Note }) {
  const { updateNote, deleteNote, notify } = useStudyContext();
  const router = useRouter();
  const [tab, setTab] = useState<(typeof tabs)[number]["id"]>("note");
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [quiz, setQuiz] = useState<(Quiz & { content: string }) | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [busy, setBusy] = useState<"summary" | "quiz" | "">("");
  const [error, setError] = useState<{ kind: "summary" | "quiz"; text: string } | null>(null);
  const latest = useRef(note);
  latest.current = note;

  async function generate(kind: "summary" | "quiz") {
    setBusy(kind);
    setError(null);
    const sourceNote = note;
    try {
      const init = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        title: note.title, subject: note.subject, content: note.content,
      }) };
      if (kind === "summary") {
        const summary = await fetchJson<Summary>("/api/ai/summarize", init);
        if (latest.current.content !== sourceNote.content || latest.current.title !== sourceNote.title || latest.current.subject !== sourceNote.subject) {
          throw new Error("This note changed while the summary was being generated. Please try again.");
        }
        updateNote(note.id, { summary });
      } else {
        const result = await fetchJson<Quiz>("/api/ai/quiz", init);
        setQuiz({ ...result, content: sourceNote.content });
        setAnswers({});
      }
      notify(kind === "summary" ? "Revision summary saved." : "Your quiz is ready.");
    } catch (cause) {
      const text = messageOf(cause);
      setError({ kind, text });
      notify(text, "error");
    } finally { setBusy(""); }
  }

  const currentQuiz = quiz?.content === note.content ? quiz : null;
  const answered = currentQuiz ? Object.keys(answers).length : 0;
  const correctCount = currentQuiz?.questions.filter((question, index) => answers[index] === question.correctIndex).length ?? 0;

  function switchTab(event: KeyboardEvent<HTMLDivElement>) {
    const current = tabs.findIndex(({ id }) => id === tab);
    let next: number;
    switch (event.key) {
      case "ArrowRight": next = (current + 1) % tabs.length; break;
      case "ArrowLeft": next = (current + tabs.length - 1) % tabs.length; break;
      case "Home": next = 0; break;
      case "End": next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    const id = tabs[next].id;
    setTab(id);
    document.getElementById(id + "-tab")?.focus();
  }

  return <>
    <Link href="/notes" className="text-link back-link"><ArrowLeft size={16} /> My notes</Link>
    <header className="page-heading detail-heading">
      <div className="flex items-start gap-4">
        <SubjectIcon subject={note.subject} />
        <div><h1>{note.title}</h1><p>{note.subject} <span className="detail-dot">·</span> <CalendarDays size={15} /> Exam {formatDate(note.examDate, { month: "long", day: "numeric", year: "numeric" })}</p></div>
      </div>
      <div className="detail-actions">
        <select aria-label="Study status" value={note.status} onChange={(event) => { updateNote(note.id, { status: event.target.value as Status }); notify("Study status updated."); }}>
          {statuses.map((status) => <option key={status}>{status}</option>)}
        </select>
        <Button variant="secondary" onClick={() => setEditing(!editing)}><Pencil size={16} /> {editing ? "Close editor" : "Edit"}</Button>
        <Button variant="ghost" className="delete-button" aria-label="Delete note" onClick={() => setDeleting(true)}><Trash2 size={18} /></Button>
      </div>
    </header>

    {editing ? <NoteForm initial={note} onCancel={() => setEditing(false)} onSave={(value) => { updateNote(note.id, value); notify("Note updated."); setEditing(false); }} /> : <section className="panel detail-panel">
      <div className="detail-tabs" role="tablist" aria-label="Note tools" onKeyDown={switchTab}>
        {tabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" role="tab" id={id + "-tab"} aria-controls={id + "-panel"} aria-selected={tab === id} tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}><Icon size={17} />{label}</button>)}
      </div>
      <div className="detail-body" role="tabpanel" id={tab + "-panel"} aria-labelledby={tab + "-tab"}>
        {tab === "note" && <div className="note-text">{note.content}</div>}
        {tab === "summary" && <>
          <div className="tool-heading"><div><h2>Revision summary</h2><p>Key ideas, formulas, and questions from this note.</p></div><Button disabled={!!busy} onClick={() => void generate("summary")}>{busy === "summary" ? <Spinner /> : <Sparkles size={16} />}{note.summary ? "Regenerate" : "Generate summary"}</Button></div>
          {error?.kind === "summary" && <ErrorBanner message={error.text} retry={() => void generate("summary")} />}
          {busy === "summary" ? <LoadingSkeleton count={2} /> : note.summary ?
            <div className="summary-content">
              <Badge tone={note.summary.source === "live" ? "teal" : "neutral"} dot>{note.summary.source === "live" ? "AI Live" : "Demo Mode"}</Badge>
              <div className="summary-tldr"><h3>TL;DR</h3><p>{note.summary.tldr}</p></div>
              {([{ label: "Key concepts", values: note.summary.keyPoints }, { label: "Formulas & definitions", values: note.summary.formulasOrTerms }, { label: "Likely exam questions", values: note.summary.examQuestions }]).filter(({ values }) => values.length).map(({ label, values }) =>
                <div className="summary-section" key={label}><h3>{label}</h3><ul>{values.map((value, index) => <li key={index}>{value}</li>)}</ul></div>,
              )}
            </div> : <EmptyState icon={Sparkles} title="Make this note easier to revise" description="Generate a structured summary from your study notes." />}
        </>}
        {tab === "quiz" && <>
          <div className="tool-heading"><div><h2>Quick quiz</h2><p>Five questions based on this note, with immediate feedback.</p></div><Button disabled={!!busy} onClick={() => void generate("quiz")}>{busy === "quiz" ? <Spinner /> : <Sparkles size={16} />}{currentQuiz ? "New quiz" : "Generate quiz"}</Button></div>
          {error?.kind === "quiz" && <ErrorBanner message={error.text} retry={() => void generate("quiz")} />}
          {busy === "quiz" ? <LoadingSkeleton count={2} /> : currentQuiz ?
            <div className="quiz-content">
              <div className="quiz-progress"><Badge tone={currentQuiz.source === "live" ? "teal" : "neutral"} dot>{currentQuiz.source === "live" ? "AI Live" : "Demo Mode"}</Badge><strong aria-live="polite">{answered === 5 ? correctCount + " / 5 correct" : answered + " / 5 answered"}</strong>{answered > 0 && <Button variant="ghost" onClick={() => setAnswers({})}><RotateCcw size={15} /> Reset</Button>}</div>
              {currentQuiz.questions.map(({ question, options, correctIndex, explanation }, index) => {
                const chosen = answers[index];
                return <fieldset className="quiz-question" key={question}>
                  <legend>{index + 1}. {question}</legend>
                  <div className="quiz-options">{options.map((option, optionIndex) => {
                    const tone = chosen === undefined ? "" : optionIndex === correctIndex ? " correct" : optionIndex === chosen ? " incorrect" : "";
                    return <button type="button" key={option} className={"quiz-option" + tone} disabled={chosen !== undefined} onClick={() => setAnswers((previous) => ({ ...previous, [index]: optionIndex }))}>
                      <span className="choice-letter">{String.fromCharCode(65 + optionIndex)}</span><span>{option}</span>{tone === " correct" && <Check size={17} />}{tone === " incorrect" && <X size={17} />}
                    </button>;
                  })}</div>
                  {chosen !== undefined && <p className="quiz-explanation" aria-live="polite"><strong>{chosen === correctIndex ? "Correct. " : "Incorrect. "}</strong>{explanation}</p>}
                </fieldset>;
              })}
            </div> : <EmptyState icon={CircleHelp} title="Test what you remember" description="Generate a five-question quiz from this note." />}
        </>}
      </div>
    </section>}

    <Modal open={deleting} onClose={() => setDeleting(false)} title="Delete this note?">
      <p>“{note.title}” and its saved summary will be removed from your workspace.</p>
      <div className="form-actions"><Button variant="secondary" onClick={() => setDeleting(false)}>Keep note</Button><Button variant="danger" onClick={() => { deleteNote(note.id); router.push("/notes"); }}><Trash2 size={16} /> Delete note</Button></div>
    </Modal>
  </>;
}
