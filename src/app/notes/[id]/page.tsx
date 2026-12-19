import { NoteDetail } from "@/components/notes/NoteDetail";

export default async function NotePage({ params }: { params: Promise<{ id: string }> }) {
  return <NoteDetail id={(await params).id} />;
}
