import { z } from "zod";
import { demoQuiz } from "@/lib/demo";
import { generate } from "@/lib/gemini";
import { failure, readJson } from "@/lib/http";
import { noteSchema, questionShape, quizSchema } from "@/lib/validation";

const groundedSchema = z.object({
  questions: z.array(questionShape.extend({ evidence: z.string().min(5).max(800) })).length(5),
});
const normalize = (value: string) => value.trim().toLowerCase().replace(/\s+/g, " ");

export async function POST(request: Request) {
  try {
    const input = noteSchema.pick({ content: true }).safeParse(await readJson(request));
    if (!input.success) return Response.json({ error: input.error.issues[0].message }, { status: 400 });
    const result = await generate(
      "Write exactly five distinct multiple-choice questions, with four unique options and one correct answer each. Base each question and answer strictly on the note. For each question, include a verbatim evidence quote from the note that supports the correct answer. Explain the answer and vary the correct option positions.",
      input.data, groundedSchema,
    );
    if (result && result.questions.every(({ evidence }) => normalize(input.data.content).includes(normalize(evidence)))) {
      const checked = quizSchema.safeParse(result);
      if (checked.success) return Response.json({ ...checked.data, source: "live" });
    }
    return Response.json(demoQuiz(input.data.content));
  } catch (error) { return failure(error); }
}
