"use client";

import { BookOpen, Plus, Search, SlidersHorizontal } from "lucide-react";
import { initialFilters, useStudyContext } from "@/context/StudyContext";
import { Button, ButtonLink, EmptyState, LoadingSkeleton } from "@/components/ui/Primitives";
import { NoteCard } from "@/components/notes/NoteCard";
import { difficulties, statuses, type Filters } from "@/types";

export default function Library() {
  const { notes, loading, filters, setFilters } = useStudyContext();
  const subjects = Array.from(new Set(notes.map((note) => note.subject))).sort((a, b) => a.localeCompare(b));
  const term = filters.search.toLowerCase().trim();
  const results = notes.filter((note) => (!term || [note.title, note.subject, note.content].some((value) => value.toLowerCase().includes(term))) &&
    (!filters.subject || note.subject === filters.subject) &&
    (!filters.difficulty || note.difficulty === filters.difficulty) &&
    (!filters.status || note.status === filters.status),
  ).sort((a, b) => filters.sort === "title" ? a.title.localeCompare(b.title) :
    filters.sort === "exam" ? a.examDate.localeCompare(b.examDate) : b.updatedAt.localeCompare(a.updatedAt));
  function change<K extends keyof Filters>(key: K, value: Filters[K]) { setFilters({ ...filters, [key]: value }); }

  return <>
    <header className="page-heading"><div><h1>My notes</h1><p>Find and organize the material you’re studying.</p></div></header>
    <div className="filter-panel">
      <label className="search-field"><Search size={18} /><input aria-label="Search notes" placeholder="Search notes, subjects, or keywords" value={filters.search} onChange={(event) => change("search", event.target.value)} /></label>
      <div className="filter-selects">
        <select aria-label="Subject" value={filters.subject} onChange={(event) => change("subject", event.target.value)}>
          <option value="">All subjects</option>{subjects.map((subject) => <option key={subject}>{subject}</option>)}
        </select>
        <select aria-label="Difficulty" value={filters.difficulty} onChange={(event) => change("difficulty", event.target.value)}>
          <option value="">All difficulties</option>{difficulties.map((difficulty) => <option key={difficulty}>{difficulty}</option>)}
        </select>
        <select aria-label="Status" value={filters.status} onChange={(event) => change("status", event.target.value)}>
          <option value="">All statuses</option>{statuses.map((status) => <option key={status}>{status}</option>)}
        </select>
        <select aria-label="Sort notes" value={filters.sort} onChange={(event) => change("sort", event.target.value as Filters["sort"])}>
          <option value="recent">Recently updated</option><option value="exam">Exam date</option><option value="title">Title A–Z</option>
        </select>
      </div>
    </div>
    <div className="library-count"><strong>{loading ? "Loading notes" : results.length + (results.length === 1 ? " note" : " notes")}</strong></div>
    {loading ? <LoadingSkeleton /> : results.length ? <div className="note-grid">{results.map((note) => <NoteCard key={note.id} note={note} />)}</div> :
      <div className="panel">{notes.length ?
        <EmptyState icon={SlidersHorizontal} title="No notes match your filters" description="Try another search or clear your filters." action={<Button variant="secondary" onClick={() => setFilters(initialFilters)}>Clear filters</Button>} /> :
        <EmptyState icon={BookOpen} title="Your library is empty" description="Create a note to get started." action={<ButtonLink href="/notes/new"><Plus size={16} /> New note</ButtonLink>} />}
      </div>}
  </>;
}
