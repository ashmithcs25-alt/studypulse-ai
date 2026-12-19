import type { Metadata } from "next";
import { Planner } from "@/components/notes/Planner";

export const metadata: Metadata = { title: "Revision Planner" };
export default async function PlannerPage({ searchParams }: { searchParams: Promise<{ generate?: string }> }) {
  return <Planner autoGenerate={(await searchParams).generate === "1"} />;
}
