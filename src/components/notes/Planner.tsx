"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, CalendarCheck, CalendarDays, Clock3, Plus, Sparkles } from "lucide-react";
import { Badge, Button, ButtonLink, EmptyState, ErrorBanner, LoadingSkeleton, Spinner } from "@/components/ui/Primitives";
import { useStudyContext } from "@/context/StudyContext";
import { formatDate, localDate } from "@/lib/dates";
import { fetchJson, messageOf } from "@/lib/http";
import { planSchema } from "@/lib/validation";
import { z } from "zod";
import type { Plan } from "@/types";

const key = "studypulse.plan.v1";
const storedPlanSchema = z.object({ signature: z.string(), plan: planSchema.extend({ source: z.enum(["demo", "live"]) }) });
type StoredPlan = { signature: string; plan: Plan };

export function Planner({ autoGenerate }: { autoGenerate: boolean }) {
  const { notes, loading, notify } = useStudyContext();
  const [saved, setSaved] = useState<StoredPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const autoStarted = useRef(false);
  const today = localDate();
  const planNotes = notes.map(({ id, title, subject, difficulty, status, examDate }) => ({ id, title, subject, difficulty, status, examDate }));
  const requestBody = JSON.stringify({ notes: planNotes.sort((a, b) => a.id.localeCompare(b.id)), today });
  const signature = requestBody;

  useEffect(() => {
    try {
      const stored = localStorage.getItem(key);
      if (stored) {
        const checked = storedPlanSchema.safeParse(JSON.parse(stored));
        if (checked.success) setSaved(checked.data);
      }
    } catch { /* A plan can still be generated for the current session. */ }
  }, []);

  const generate = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const plan = await fetchJson<Plan>("/api/ai/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: requestBody,
      });
      const value = { plan, signature };
      setSaved(value);
      try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Keep the plan available in this view. */ }
      notify("Your revision plan is ready.");
    } catch (cause) {
      const text = messageOf(cause);
      setError(text);
      notify(text, "error");
    } finally { setBusy(false); }
  }, [notify, requestBody, signature]);

  useEffect(() => {
    if (!autoGenerate || loading || !notes.length || autoStarted.current) return;
    autoStarted.current = true;
    void generate();
  }, [autoGenerate, loading, notes.length, generate]);

  const plan = saved?.plan;
  const stale = saved && saved.signature !== signature;
  const totalMinutes = plan?.days.reduce((sum, day) => sum + day.sessions.reduce((minutes, session) => minutes + session.minutes, 0), 0) ?? 0;

  return <>
    <header className="page-heading"><div><h1>Revision planner</h1><p>A day-by-day plan shaped by your exams, difficulty, and progress.</p></div>
      <Button disabled={loading || busy || notes.length === 0} onClick={() => void generate()}>{busy ? <Spinner /> : <Sparkles size={17} />}{plan ? "Regenerate plan" : "Generate study plan"}</Button></header>
    {error && <ErrorBanner message={error} retry={notes.length && !busy ? () => void generate() : undefined} />}
    {loading || busy ? <LoadingSkeleton count={3} /> : notes.length === 0 ?
      <section className="panel"><EmptyState icon={CalendarDays} title="Add a note to start planning" description="Your note’s exam date and difficulty help prioritize what to study first." action={<ButtonLink href="/notes/new"><Plus size={16} /> Create a note</ButtonLink>} /></section> :
      !plan ? <section className="panel"><EmptyState icon={CalendarCheck} title="Your revision schedule starts here" description="Generate a personalized schedule for the next seven days." action={<Button onClick={() => void generate()}><Sparkles size={16} /> Generate study plan</Button>} /></section> :
      <>
        <section className="plan-overview">
          <div className="icon-tile violet"><CalendarCheck size={22} /></div>
          <div><div className="flex flex-wrap items-center gap-2"><h2>Your seven-day plan</h2><Badge tone={plan.source === "live" ? "teal" : "neutral"} dot>{plan.source === "live" ? "AI Live" : "Demo Mode"}</Badge></div>
            <p>{plan.overview}</p>
            <div className="plan-totals"><span><CalendarDays size={15} />{plan.days.length} study {plan.days.length === 1 ? "day" : "days"}</span><span><Clock3 size={15} />{totalMinutes} min planned</span></div>
          </div>
        </section>
        {stale && <div className="error-banner"><CalendarDays size={18} /><span>Your notes or study dates changed. Regenerate to update this schedule.</span><Button variant="secondary" onClick={() => void generate()}>Update plan</Button></div>}
        <div className="plan-days">
          {plan.days.map(({ date, sessions }) => <section className="panel plan-day" key={date}>
            <header><div className="exam-date"><span>{formatDate(date, { month: "short" })}</span><strong>{date.slice(-2)}</strong></div>
              <div><h2>{date === today ? "Today" : formatDate(date, { weekday: "long" })}</h2><p>{formatDate(date, { month: "long", day: "numeric" })}</p></div></header>
            {sessions.map(({ noteId, title, subject, minutes, task }) => <div className="plan-session" key={noteId}>
              <div>{notes.some(({ id }) => id === noteId) ? <Link className="text-link plan-link" href={"/notes/" + noteId}>{title}<ArrowUpRight size={14} /></Link> : <strong>{title}</strong>}<span>{subject}</span><p>{task}</p></div>
              <Badge tone="violet"><Clock3 size={13} /> {minutes} min</Badge>
            </div>)}
          </section>)}
        </div>
      </>}
  </>;
}
