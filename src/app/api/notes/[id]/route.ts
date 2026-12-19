import { failure, readJson } from "@/lib/http";
import { openWorkspace } from "@/lib/store";
import { noteSchema, savedSummarySchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context) {
  const { notes, headers } = openWorkspace(request);
  const note = notes.get((await params).id);
  return note ? Response.json(note, { headers }) : Response.json({ error: "Note not found." }, { status: 404, headers });
}

export async function PUT(request: Request, { params }: Context) {
  try {
    const parsed = noteSchema.partial().extend({ summary: savedSummarySchema.nullable().optional() }).safeParse(await readJson(request));
    if (!parsed.success) return Response.json({ error: parsed.error.issues[0].message }, { status: 400 });
    const { notes, headers } = openWorkspace(request);
    const { id } = await params;
    const existing = notes.get(id);
    if (!existing) return Response.json({ error: "Note not found." }, { status: 404, headers });
    const { summary, ...changes } = parsed.data;
    const next = { ...existing, ...changes, updatedAt: new Date().toISOString() };
    if (summary !== undefined || (changes.content !== undefined && changes.content !== existing.content) ||
        (changes.title !== undefined && changes.title !== existing.title) ||
        (changes.subject !== undefined && changes.subject !== existing.subject)) next.summary = summary ?? undefined;
    notes.set(id, next);
    return Response.json(next, { headers });
  } catch (error) { return failure(error); }
}

export async function DELETE(request: Request, { params }: Context) {
  const { notes, headers } = openWorkspace(request);
  if (!notes.delete((await params).id)) return Response.json({ error: "Note not found." }, { status: 404, headers });
  return new Response(null, { status: 204, headers });
}
