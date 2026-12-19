import type { Plan, PlanNote, Question, Quiz, Summary } from "@/types";
import { addDays, daysUntil } from "./dates";

function statements(content: string) {
  const segments = content.split(/\n+|(?<=[.!?])\s+/).map((line) => line.replace(/^\s*[-*•]\s*/, "").trim()).filter(Boolean);
  return [...new Set(segments)].flatMap((line) => line.match(/.{1,500}(?:\s|$)|.{1,500}/gu) ?? []);
}

export function demoSummary(title: string, subject: string, content: string): Summary {
  const lines = statements(content);
  const ideas = lines.slice(0, 6);
  const definitions = lines.filter((line) => /[=→≈∑]|\b(is|are|means|requires|defines|represents)\b/i.test(line));
  return {
    tldr: `${subject} · ${ideas.slice(0, 2).join(" ").slice(0, 900)}`,
    keyPoints: ideas,
    formulasOrTerms: (definitions.length ? definitions : ideas.slice(0, 3)).slice(0, 5),
    examQuestions: ideas.slice(0, 4).map((line) => `Using “${line.split(/\s+/).slice(0, 6).join(" ").replace(/[.?!,;:]$/, "")}” as a starting point, explain the idea in your own words and give one example.`),
    source: "demo",
  };
}

const stopWords = new Set("a an and are as at be by for from has in is it of on or so that the this to was were with which when can use".split(" "));

export function demoQuiz(content: string): Quiz {
  const lines = statements(content);
  const words = [...new Set((content.match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) ?? []).filter((word) => word.length > 2 && !stopWords.has(word.toLowerCase())))];
  const candidates = lines.flatMap((line) => [...line.matchAll(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu)]
    .map((match) => ({ line, word: match[0], index: match.index ?? 0 })));
  const chosen = new Set<string>();
  const questions: Question[] = [];
  const ranked = [...candidates.filter(({ word }) => word.length > 3 && !stopWords.has(word.toLowerCase())), ...candidates];

  for (const candidate of ranked) {
    if (questions.length === 5) break;
    const { line, word, index } = candidate;
    const cloze = line.slice(0, index) + "____" + line.slice(index + word.length);
    if (chosen.has(cloze)) continue;
    chosen.add(cloze);
    const wrong = new Map<string, string>();
    for (const option of [...words, `${word} before revision`, `${word} after revision`, `${word} as an exception`]) {
      const normalized = option.toLowerCase();
      if (normalized !== word.toLowerCase()) wrong.set(normalized, option);
      if (wrong.size === 3) break;
    }
    const correctIndex = (questions.length * 3 + content.length) % 4;
    const options = [...wrong.values()];
    options.splice(correctIndex, 0, word);
    questions.push({
      question: `Which word completes this line from your note? “${cloze}”`,
      options, correctIndex, explanation: `The original note says “${line}”`,
    });
  }
  while (questions.length < 5) {
    const offset = Math.floor(content.length * questions.length / 6);
    const excerpt = content.slice(offset, offset + 24);
    const correctIndex = (questions.length + content.length) % 4;
    const options = ["An example was omitted", "A heading was removed", "The topic was reversed"];
    options.splice(correctIndex, 0, excerpt);
    questions.push({
      question: `Which excerpt appears at character ${offset + 1} in the original note?`,
      options, correctIndex, explanation: `The exact wording at that position is “${excerpt}”.`,
    });
  }
  return { questions, source: "demo" };
}

const durations = { Hard: 50, Medium: 35, Easy: 25 };
const tasks = [
  "Read the key concepts, then explain them from memory.",
  "Practice recall without your notes, then check any gaps.",
  "Answer a timed practice question and review mistakes.",
];

export function demoPlan(notes: PlanNote[], today: string): Plan {
  const ordered = [...notes].sort((a, b) => {
    const score = (note: PlanNote) => {
      const deadline = Math.max(0, daysUntil(note.examDate, today));
      return (note.status === "Mastered" ? -30 : 0) + 24 / (1 + deadline) +
        (note.difficulty === "Hard" ? 6 : note.difficulty === "Medium" ? 3 : 0) +
        (note.status === "To Study" ? 2 : 0);
    };
    return score(b) - score(a) || a.examDate.localeCompare(b.examDate);
  });

  const days = Array.from({ length: 7 }, (_, index) => ({ date: addDays(today, index), sessions: [] as Plan["days"][number]["sessions"] }));
  const resources = new Map<string, number>();
  function schedule(note: PlanNote, earliest: number) {
    const deadline = Math.max(0, Math.min(6, daysUntil(note.examDate, today) - 1));
    const available = days.slice(earliest, deadline + 1).filter(({ sessions }) =>
      sessions.length < 5 && sessions.reduce((sum, session) => sum + session.minutes, 0) < 125 &&
      !sessions.some(({ noteId }) => noteId === note.id),
    );
    const day = available[0];
    if (!day) return;
    const count = resources.get(note.id) ?? 0;
    const task = note.status === "Mastered" ? "Do a short recall check to keep the topic fresh." : tasks[Math.min(count, tasks.length - 1)];
    day.sessions.push({ noteId: note.id, title: note.title, subject: note.subject, minutes: note.status === "Mastered" ? 15 : durations[note.difficulty], task });
    resources.set(note.id, count + 1);
  }
  ordered.forEach((note) => schedule(note, 0));
  ordered.filter(({ difficulty, status }) => difficulty === "Hard" && status !== "Mastered" ).forEach((note) => {
    const first = days.findIndex(({ sessions }) => sessions.some(({ noteId }) => noteId === note.id));
    if (first >= 0) schedule(note, first + 2);
  });

  const included = days.filter(({ sessions }) => sessions.length);
  const overview = resources.size < notes.length
    ? `This week fits ${resources.size} of your ${notes.length} topics. It puts earlier exams and harder, unfinished topics first.`
    : "Start with near-term exams and difficult topics. Use active recall for the harder material and short check-ins for notes you have mastered.";
  return { overview, days: included, source: "demo" };
}
