import type { Note } from "@/types";
import { seedNotes } from "./seed";

interface Workspace { notes: Map<string, Note>; touched: number }
const environment = globalThis as typeof globalThis & { studyWorkspaces?: Map<string, Workspace> };
const workspaces = environment.studyWorkspaces ??= new Map();
const workspacePattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function openWorkspace(request: Request) {
  const cookie = request.headers.get("cookie")?.match(/(?:^|;\s*)study-workspace=([^;]+)/)?.[1];
  const requested = request.headers.get("x-study-workspace") ?? cookie;
  const id = requested && workspacePattern.test(requested) ? requested : crypto.randomUUID();
  const now = Date.now();

  let workspace = workspaces.get(id);
  if (!workspace) {
    for (const [key, candidate] of workspaces) {
      if (now - candidate.touched > 24 * 60 * 60 * 1000) workspaces.delete(key);
    }
    if (workspaces.size >= 128) {
      const oldest = Array.from(workspaces).reduce((left, right) => left[1].touched <= right[1].touched ? left : right);
      workspaces.delete(oldest[0]);
    }
    workspace = { notes: new Map(seedNotes().map((note) => [note.id, note])), touched: now };
    workspaces.set(id, workspace);
  }
  workspace.touched = now;
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (id !== cookie && !request.headers.has("x-study-workspace")) {
    const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
    headers.set("Set-Cookie", `study-workspace=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secure}`);
  }
  return { notes: workspace.notes, headers };
}
