import { demoSummary } from "@/lib/demo";
import { generate } from "@/lib/gemini";
import { failure, readJson } from "@/lib/http";
import { noteSchema, summarySchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const input = noteSchema.pick({ title: true, subject: true, content: true }).safeParse(await readJson(request));
    if (!input.success) return Response.json({ error: input.error.issues[0].message }, { status: 400 });
    const { title, subject, content } = input.data;
    const result = await generate(
      "Write a concise engineering exam revision sheet strictly from this note. Include a plain-language TL;DR, 3–6 key points, important formulas or definitions when documented, and 3–5 likely exam questions.",
      input.data, summarySchema,
    );
    return Response.json(result ? { ...result, source: "live" } : demoSummary(title, subject, content));
  } catch (error) { return failure(error); }
}
