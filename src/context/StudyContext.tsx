"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { z } from "zod";
import { fetchJson, RequestError } from "@/lib/http";
import { seedNotes } from "@/lib/seed";
import { noteResponseSchema } from "@/lib/validation";
import type { Filters, Note, NoteInput, Summary } from "@/types";

const storageKey = "studypulse.notes.v1";
const workspaceKey = "studypulse.workspace.v1";
const pendingKey = "studypulse.pending.v1";
export const initialFilters: Filters = { search: "", subject: "", difficulty: "", status: "", sort: "recent" };
type ToastType = "success" | "error" | "info";
export type Toast = { id: string; text: string; type: ToastType };
interface ContextValue {
  notes: Note[];
  loading: boolean;
  error: string;
  reload: () => Promise<void>;
  filters: Filters;
  setFilters: (filters: Filters) => void;
  createNote: (input: NoteInput) => Note;
  updateNote: (id: string, changes: Partial<NoteInput> & { summary?: Summary }) => Note;
  deleteNote: (id: string) => void;
  toasts: Toast[];
  notify: (text: string, type?: ToastType) => void;
  dismiss: (id: string) => void;
}
const StudyContext = createContext<ContextValue | null>(null);
const notesSchema = z.array(noteResponseSchema);
const pendingSchema = z.array(z.tuple([z.string(), noteResponseSchema.nullable()]));

function getStorage(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function setStorage(key: string, value: string) {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}

export function StudyProvider({ children }: { children: ReactNode }) {
  const [notes, setNotes] = useState<Note[]>([]);
  const notesRef = useRef<Note[]>([]);
  const [filters, setFilters] = useState(initialFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const workspace = useRef("");
  const queue = useRef(Promise.resolve());
  const timers = useRef(new Map<string, number>());
  const loadToken = useRef(0);
  const pending = useRef(new Map<string, Note | null>());

  const dismiss = useCallback((id: string) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((items) => items.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback((text: string, type: ToastType = "success") => {
    const id = crypto.randomUUID();
    setToasts((items) => [...items.slice(-3), { id, text, type }]);
    timers.current.set(id, window.setTimeout(() => dismiss(id), 5200));
  }, [dismiss]);

  const sync = useCallback((id: string, note: Note | null, create = false) => {
    pending.current.set(id, note);
    setStorage(pendingKey, JSON.stringify([...pending.current]));
    queue.current = queue.current.then(async () => {
      if (pending.current.get(id) !== note) return;
      const headers = { "Content-Type": "application/json", "x-study-workspace": workspace.current };
      const path = "/api/notes/" + encodeURIComponent(id);
      if (note) {
        if (create) {
          await fetchJson("/api/notes", { method: "POST", headers, body: JSON.stringify(note) });
        } else {
          const body = JSON.stringify({ ...note, summary: note.summary ?? null });
          try { await fetchJson(path, { method: "PUT", headers, body }); }
          catch (cause) {
            if (!(cause instanceof RequestError) || cause.status !== 404) throw cause;
            await fetchJson("/api/notes", { method: "POST", headers, body: JSON.stringify(note) });
          }
        }
      } else {
        const response = await fetch(path, { method: "DELETE", headers });
        if (!response.ok && response.status !== 404) throw new Error("Unable to sync deletion.");
      }
      if (pending.current.get(id) === note) {
        pending.current.delete(id);
        setStorage(pendingKey, JSON.stringify([...pending.current]));
      }
    }).catch(() => { setError("Browser data is available. Server sync could not finish."); });
  }, []);

  const reload = useCallback(async () => {
    const operation = ++loadToken.current;
    if (!workspace.current) {
      workspace.current = getStorage(workspaceKey) || crypto.randomUUID();
      setStorage(workspaceKey, workspace.current);
      try {
        const outstanding = pendingSchema.safeParse(JSON.parse(getStorage(pendingKey) ?? "[]"));
        if (outstanding.success) pending.current = new Map(outstanding.data);
      } catch { /* Continue with the browser's saved notes. */ }
    }
    const recover = (items: Note[]) => {
      notesRef.current = items;
      setNotes(items);
      setStorage(storageKey, JSON.stringify(items));
    };
    let cached: Note[] | undefined;
    try {
      const raw = getStorage(storageKey);
      const validated = raw && notesSchema.safeParse(JSON.parse(raw));
      if (validated && validated.success) {
        cached = validated.data;
        recover(cached);
        setLoading(false);
      }
    } catch { /* Try the server if the cached record was malformed. */ }
    setError("");
    try {
      const response = await fetchJson<unknown>("/api/notes", { headers: { "x-study-workspace": workspace.current } });
      const incoming = notesSchema.parse(response);
      if (loadToken.current !== operation) return;
      if (!cached) recover(incoming);
      for (const [id, note] of pending.current) sync(id, note);
    } catch {
      if (loadToken.current !== operation) return;
      if (!cached) recover(seedNotes());
      setError("The server could not be reached. Your browser workspace is available.");
    } finally {
      if (loadToken.current === operation) setLoading(false);
    }
  }, [sync]);

  useEffect(() => {
    void reload();
    const activeTimers = timers.current;
    const onStorage = (event: StorageEvent) => {
      if (event.key !== storageKey || event.newValue === null) return;
      try {
        const result = notesSchema.safeParse(JSON.parse(event.newValue));
        if (result.success) { notesRef.current = result.data; setNotes(result.data); }
      } catch { /* Ignore malformed data from other tabs. */ }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      loadToken.current++;
      activeTimers.forEach(clearTimeout);
      window.removeEventListener("storage", onStorage);
    };
  }, [reload]);

  function commit(items: Note[]) {
    if (!setStorage(storageKey, JSON.stringify(items))) {
      setError("Browser storage is unavailable. Changes may be lost after a reload.");
    }
    notesRef.current = items;
    setNotes(items);
  }

  function createNote(input: NoteInput) {
    if (notesRef.current.length >= 150) throw new Error("This workspace can hold up to 150 notes.");
    const now = new Date().toISOString();
    const note = { ...input, id: crypto.randomUUID(), createdAt: now, updatedAt: now };
    commit([note, ...notesRef.current]);
    sync(note.id, note, true);
    notify("Note added to your library.");
    return note;
  }

  function updateNote(id: string, changes: Partial<NoteInput> & { summary?: Summary }) {
    const existing = notesRef.current.find((note) => note.id === id);
    if (!existing) throw new Error("This note is no longer in your library.");
    const note = { ...existing, ...changes, updatedAt: new Date().toISOString() };
    if (!changes.summary && (existing.content !== note.content || existing.title !== note.title || existing.subject !== note.subject)) note.summary = undefined;
    commit(notesRef.current.map((item) => item.id === id ? note : item));
    sync(id, note);
    return note;
  }

  function deleteNote(id: string) {
    commit(notesRef.current.filter((note) => note.id !== id));
    sync(id, null);
    notify("Note deleted.");
  }

  return <StudyContext.Provider value={{
    notes, loading, error, reload, filters, setFilters, createNote, updateNote, deleteNote, toasts, notify, dismiss,
  }}>{children}</StudyContext.Provider>;
}

export function useStudyContext() {
  const value = useContext(StudyContext);
  if (!value) throw new Error("This view requires StudyProvider.");
  return value;
}
