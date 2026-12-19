"use client";

import { FileQuestion } from "lucide-react";
import { ButtonLink, EmptyState } from "@/components/ui/Primitives";
export default function NotFound() {
  return <section className="panel"><EmptyState icon={FileQuestion} title="Page not found" description="This page is unavailable." action={<ButtonLink href="/">Back to overview</ButtonLink>} /></section>;
}
