import type { Metadata } from "next";
import { Shell } from "@/components/ui/Shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "StudyPulse AI", template: "%s | StudyPulse AI" },
  description: "Organize your notes, practice active recall, and plan revision for your next exam.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><Shell>{children}</Shell></body></html>;
}
