export class RequestError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function readJson(request: Request, limit = 240_000): Promise<unknown> {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    throw new RequestError("Send a JSON request body.", 415);
  }
  if (Number(request.headers.get("content-length")) > limit) throw new RequestError("The request is too large.", 413);
  const reader = request.body?.getReader();
  if (!reader) throw new RequestError("The request body is empty.", 400);
  const decoder = new TextDecoder();
  let bytes = 0;
  let body = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > limit) {
      await reader.cancel();
      throw new RequestError("The request is too large.", 413);
    }
    body += decoder.decode(value, { stream: true });
  }
  try { return JSON.parse(body + decoder.decode()); }
  catch { throw new RequestError("The request body contains invalid JSON.", 400); }
}

export function failure(error: unknown) {
  if (error instanceof RequestError) return Response.json({ error: error.message }, { status: error.status });
  console.error("StudyPulse request failed", error instanceof Error ? error.name : "Unknown error");
  return Response.json({ error: "The request could not be completed. Please try again." }, { status: 500 });
}

export async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...init, cache: "no-store" });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new RequestError(data?.error || "The request failed. Please try again.", response.status);
  if (data === null) throw new Error("The server returned an empty response.");
  return data as T;
}

export function messageOf(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
