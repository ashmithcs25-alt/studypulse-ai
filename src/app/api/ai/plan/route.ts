import { z } from "zod";
import { localDate } from "@/lib/dates";
import { demoPlan } from "@/lib/demo";
import { generate } from "@/lib/gemini";
import { failure, readJson } from "@/lib/http";
import { planInputSchema } from "@/lib/validation";

const coachingSchema = z.object({
  overview: z.string().min(1).max(700),
  tasks: z.array(z.object({ key: z.string(), task: z.string().min(1).max(280) })).max(35),
});

export async function POST(request: Request) {
  try {
    const input = planInputSchema.safeParse(await readJson(request));
    if (!input.success) return Response.json({ error: input.error.issues[0].message }, { status: 400 });
    const plan = demoPlan(input.data.notes, input.data.today ?? localDate());
    const sessions = plan.days.flatMap((day) => day.sessions.map((session) => ({
      ...session, key: `${day.date}:${session.noteId}`, date: day.date,
      note: input.data.notes.find((note) => note.id === session.noteId),
    })));
    const live = await generate(
      "Act as a student revision coach. The schedule has already been prioritized by exam date, difficulty, and mastery. Refine its short overview and give exactly one practical active-recall task for every scheduled session key. Preserve the original keys and do not add sessions or invent syllabus details. Mention limited coverage if the base overview says so.",
      { overview: plan.overview, sessions }, coachingSchema,
    );
    if (!live) return Response.json(plan);
    const tasks = new Map(live.tasks.map(({ key, task }) => [key, task]));
    if (sessions.some(({ key }) => !tasks.has(key))) return Response.json(plan);
    return Response.json({
      overview: live.overview,
      days: plan.days.map((day) => ({
        ...day,
        sessions: day.sessions.map((session) => ({ ...session, task: tasks.get(`${day.date}:${session.noteId}`) ?? session.task })),
      })),
      source: "live",
    });
  } catch (error) { return failure(error); }
}
