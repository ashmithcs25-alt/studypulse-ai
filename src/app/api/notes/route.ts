import { failure, readJson } from "@/lib/http";
import { openWorkspace } from "@/lib/store";
import { idSchema, noteSchema, savedSummarySchema } from "@/lib/validation";

export function GET(request: Request) {
  const { notes, headers } = openWorkspace(request);
  const { searchParams } = new URL(request.url);
  const subject = searchParams.get("subject")?.trim().toLowerCase();
  const status = searchParams.get("status")?.trim().toLowerCase();
  const search = searchParams.get("search")?.trim().toLowerCase();
  const result = [...notes.values()].filter((note) =>
    (!subject || note.subject.toLowerCase() === subject) &&
    (!status || note.status.toLowerCase() === status) &&
    (!search || [note.title, note.subject, note.content].some((value) => value.toLowerCase().includes(search))),
  ).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return Response.json(result, { headers });
}

export async function POST(request: Request) {
  try {
    const parsed = noteSchema.extend({ id: idSchema.optional(), summary: savedSummarySchema.optional() }).safeParse(await readJson(request));
    if (!parsed.success) return Response.json({ error: parsed.error.issues[0].message }, { status: 400 });
    const { notes, headers } = openWorkspace(request);
    const { id = crypto.randomUUID(), ...input } = parsed.data;
    const existing = notes.get(id);
    if (existing) return Response.json(existing, { headers });
    if (notes.size >= 150) return Response.json({ error: "This workspace can hold up to 150 notes." }, { status: 409, headers });
    const now = new Date().toISOString();
    const note = { ...input, id, createdAt: now, updatedAt: now };
    notes.set(id, note);
    return Response.json(note, { status: 201, headers });
  } catch (error) { return failure(error); }
}
