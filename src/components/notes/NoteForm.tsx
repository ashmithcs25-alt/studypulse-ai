"use client";

import { useState, type FormEvent } from "react";
import { FileUp, Save } from "lucide-react";
import { Button, ButtonLink, ErrorBanner, FormInput } from "@/components/ui/Primitives";
import { addDays, localDate } from "@/lib/dates";
import { messageOf } from "@/lib/http";
import { noteSchema } from "@/lib/validation";
import { difficulties, statuses, type NoteInput } from "@/types";

type Errors = Partial<Record<keyof NoteInput, string>>;
const defaults: NoteInput = { title: "", subject: "", content: "", examDate: "", difficulty: "Medium", status: "To Study" };

export function NoteForm({ initial, onSave, onCancel }: { initial?: NoteInput; onSave: (value: NoteInput) => void; onCancel?: () => void }) {
  const [form, setForm] = useState<NoteInput>(initial ?? defaults);
  const [errors, setErrors] = useState<Errors>({});
  const [fileError, setFileError] = useState("");
  const [saveError, setSaveError] = useState("");

  function setField<K extends keyof NoteInput>(field: K, value: NoteInput[K]) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveError("");
    const result = noteSchema.safeParse(form);
    if (!result.success) {
      const issues: Errors = {};
      for (const issue of result.error.issues) issues[issue.path[0] as keyof NoteInput] ??= issue.message;
      setErrors(issues);
      document.getElementById(String(result.error.issues[0].path[0]))?.focus();
      return;
    }
    try { onSave(result.data); }
    catch (error) { setSaveError(messageOf(error)); }
  }

  async function importFile(file?: File) {
    setFileError("");
    if (!file) return;
    if (!/\.(txt|md|markdown)$/i.test(file.name)) { setFileError("Choose a TXT or Markdown file."); return; }
    if (file.size > 128_000) { setFileError("Choose a smaller text file (up to 128 KB)."); return; }
    try {
      const content = await file.text();
      if (content.trim().length > 32000) { setFileError("This file contains more than 32,000 characters."); return; }
      setForm((current) => ({ ...current, content, title: current.title || file.name.replace(/\.[^.]+$/, "").slice(0, 120) }));
      setErrors((current) => ({ ...current, title: undefined, content: undefined }));
    } catch { setFileError("The file could not be read."); }
  }

  return <form className="note-form panel" onSubmit={submit} noValidate>
    <div className="form-grid">
      <FormInput id="title" label="Note title" value={form.title} onChange={(event) => setField("title", event.target.value)} maxLength={120} placeholder="e.g. CPU scheduling algorithms" error={errors.title} required />
      <FormInput id="subject" label="Subject" value={form.subject} onChange={(event) => setField("subject", event.target.value)} maxLength={70} placeholder="e.g. Operating Systems" error={errors.subject} required />
      <div className="field"><label htmlFor="difficulty">Difficulty</label><select id="difficulty" value={form.difficulty} onChange={(event) => setField("difficulty", event.target.value as NoteInput["difficulty"])}>{difficulties.map((value) => <option key={value}>{value}</option>)}</select></div>
      <div className="field"><label htmlFor="status">Study status</label><select id="status" value={form.status} onChange={(event) => setField("status", event.target.value as NoteInput["status"])}>{statuses.map((value) => <option key={value}>{value}</option>)}</select></div>
      <div>
        <FormInput id="examDate" label="Exam date" type="date" value={form.examDate} onChange={(event) => setField("examDate", event.target.value)} error={errors.examDate} required />
        {!form.examDate && <button type="button" className="text-link mt-2" onClick={() => setField("examDate", addDays(localDate(), 7))}>Set for one week from today</button>}
      </div>
    </div>
    <div className="field">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label htmlFor="content">Study notes</label>
        <label className="btn btn-ghost import-label"><FileUp size={16} /> Import text
          <input className="sr-only" type="file" accept=".txt,.md,.markdown,text/plain,text/markdown" onChange={(event) => { void importFile(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} />
        </label>
      </div>
      <textarea id="content" value={form.content} placeholder="Paste lecture notes, definitions, formulas, or text from your PDF…" onChange={(event) => setField("content", event.target.value)} required maxLength={32000} aria-invalid={!!errors.content} aria-describedby={errors.content ? "content-error" : undefined} />
      <div className="flex items-start justify-between gap-4">
        <div>{errors.content && <p className="field-error" id="content-error">{errors.content}</p>}{fileError && <p className="field-error" role="alert">{fileError}</p>}</div>
        <span className="muted text-right text-xs">{form.content.length.toLocaleString()} / 32,000</span>
      </div>
    </div>
    {saveError && <ErrorBanner message={saveError} />}
    <div className="form-actions">
      {onCancel ? <Button variant="secondary" onClick={onCancel}>Cancel</Button> : <ButtonLink href="/notes" variant="secondary">Cancel</ButtonLink>}
      <Button type="submit"><Save size={16} /> Save note</Button>
    </div>
  </form>;
}
