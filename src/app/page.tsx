"use client";

import Link from "next/link";
import { ArrowDownRight, ArrowRight, BookOpen, CalendarDays, CheckCircle2, Clock3, FileText, Plus, Sparkles } from "lucide-react";
import { useStudyContext } from "@/context/StudyContext";
import { ButtonLink, EmptyState, LoadingSkeleton, StatCard } from "@/components/ui/Primitives";
import { NoteCard } from "@/components/notes/NoteCard";
import { daysUntil, formatDate, localDate } from "@/lib/dates";

export default function Dashboard() {
  const { notes, loading } = useStudyContext();
  const today = localDate();
  const recent = [...notes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4);
  const dates = [...new Map(notes.filter((note) => note.examDate >= today)
    .sort((a, b) => a.examDate.localeCompare(b.examDate))
    .map((note) => [note.subject.toLowerCase() + "|" + note.examDate, note])).values()].slice(0, 3);
  const mastered = notes.filter(({ status }) => status === "Mastered").length;

  return <>
    <section className="dashboard-hero">
      <div className="hero-copy">
        <h1>Your exam<br />revision dashboard</h1>
        <p>Organize notes, test your recall, and plan what to study next.</p>
        <ButtonLink href="/planner?generate=1" className="hero-button"><Sparkles size={16} /> Generate study plan <ArrowRight size={16} /></ButtonLink>
      </div>
      <div className="hero-art" aria-hidden="true">
        <div className="orbit orbit-outer" /><div className="orbit orbit-inner" />
        <div className="art-sheet sheet-back" /><div className="art-sheet sheet-mid" />
        <div className="art-sheet sheet-front">
          <span className="art-book"><BookOpen size={29} strokeWidth={1.65} /></span>
          <i /><i /><i />
        </div>
        <div className="art-sparkle"><Sparkles size={28} strokeWidth={1.8} /></div>
        <div className="art-arrow"><ArrowDownRight size={21} strokeWidth={1.8} /></div>
        <span className="art-dot dot-one" /><span className="art-dot dot-two" /><span className="art-dot dot-three" />
      </div>
    </section>

    <section className="dashboard-section" aria-labelledby="overview-heading">
      <div className="section-heading"><div><h2 id="overview-heading">Study overview</h2><p>A snapshot of your revision progress.</p></div></div>
      {loading ? <LoadingSkeleton count={1} /> : <div className="stat-grid">
        <StatCard icon={FileText} tone="violet" label="Total notes" value={notes.length} detail={new Set(notes.map((note) => note.subject)).size + " subjects in your library"} />
        <StatCard icon={Clock3} tone="amber" label="To study" value={notes.filter(({ status }) => status === "To Study").length} detail="Ready for a first pass" />
        <StatCard icon={BookOpen} tone="blue" label="In revision" value={notes.filter(({ status }) => status === "Revising").length} detail="Currently working through" />
        <StatCard icon={CheckCircle2} tone="teal" label="Mastered" value={mastered} detail={(notes.length ? Math.round(mastered * 100 / notes.length) : 0) + "% of your notes"} />
      </div>}
    </section>

    <div className="dashboard-grid">
      <section className="panel">
        <div className="panel-heading"><div><h2>Recent notes</h2><p>Pick up where you left off.</p></div><Link className="text-link" href="/notes">View all <ArrowRight size={15} /></Link></div>
        {loading ? <LoadingSkeleton /> : recent.length ? recent.map((note) => <NoteCard key={note.id} note={note} compact />) :
          <EmptyState icon={BookOpen} title="Start your note library" description="Add notes from your next lecture or study session." action={<ButtonLink href="/notes/new"><Plus size={16} /> Add a note</ButtonLink>} />}
      </section>

      <section className="panel exams-panel">
        <div className="panel-heading"><div><h2>Upcoming exams</h2><p>Keep your deadlines in view.</p></div><CalendarDays className="panel-icon" size={20} /></div>
        {loading ? <LoadingSkeleton count={2} /> : dates.length ? dates.map(({ id, subject, examDate }) => {
          const remaining = daysUntil(examDate, today);
          return <Link key={id} href={"/notes/" + id} className="exam-row">
            <div className="exam-date"><span>{formatDate(examDate, { month: "short" })}</span><strong>{examDate.slice(-2)}</strong></div>
            <div className="exam-name"><strong>{subject}</strong><span>{formatDate(examDate, { weekday: "long" })}</span></div>
            <span className={"days-pill " + (remaining <= 5 ? "days-soon" : "")}>{remaining === 0 ? "Today" : remaining === 1 ? "1 day" : remaining + " days"}</span>
          </Link>;
        }) : <EmptyState icon={CalendarDays} title="No upcoming exams" description="Add an exam date to your next note." />}
      </section>
    </div>
  </>;
}
