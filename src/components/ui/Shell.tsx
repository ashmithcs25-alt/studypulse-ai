"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BookOpen, CalendarDays, ChevronRight, LayoutDashboard, Menu, Plus, Sparkles, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { StudyProvider, useStudyContext } from "@/context/StudyContext";
import { Button, ButtonLink, ErrorBanner, ToastContainer } from "./Primitives";

const links = [
  { href: "/", title: "Overview", icon: LayoutDashboard },
  { href: "/notes", title: "My Notes", icon: BookOpen },
  { href: "/planner", title: "Revision Planner", icon: CalendarDays },
];

function Sidebar({ open, close }: { open: boolean; close: () => void }) {
  const pathname = usePathname();
  return <>
    {open && <button className="nav-overlay" aria-label="Close navigation" onClick={close} />}
    <aside id="workspace-navigation" className={"sidebar " + (open ? "sidebar-open" : "")}>
      <div className="flex items-center justify-between">
        <Link href="/" className="brand" onClick={close}><span className="brand-icon"><Activity size={22} strokeWidth={2.5} /></span><span>StudyPulse<span className="brand-ai"> AI</span></span></Link>
        <Button className="close-mobile" variant="ghost" aria-label="Close menu" onClick={close}><X size={21} /></Button>
      </div>
      <nav aria-label="Workspace" className="side-nav">
        <div className="nav-label">WORKSPACE</div>
        {links.map(({ href, title, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return <Link key={href} href={href} onClick={close} aria-current={active ? "page" : undefined} className={"nav-link " + (active ? "nav-active" : "")}><Icon size={18} /><span>{title}</span>{active && <ChevronRight size={14} className="ml-auto" />}</Link>;
        })}
      </nav>
      <div className="side-footer">
        <div className="side-rule" />
        <div className="side-caption"><Sparkles size={15} /><span>Your study workspace</span></div>
      </div>
    </aside>
  </>;
}

function Navbar({ onMenu, open }: { onMenu: () => void; open: boolean }) {
  const pathname = usePathname();
  const section = pathname === "/" ? "Overview" : pathname.startsWith("/notes") ? "My Notes" : "Revision Planner";
  return <header className="topbar">
    <div className="flex items-center gap-3">
      <Button className="menu-toggle" variant="ghost" onClick={onMenu} aria-label="Open menu" aria-expanded={open} aria-controls="workspace-navigation"><Menu size={22} /></Button>
      <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><strong>{section}</strong></div>
    </div>
    <ButtonLink href="/notes/new"><Plus size={17} /> <span>New note</span></ButtonLink>
  </header>;
}

function Workspace({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { error, reload } = useStudyContext();
  return <div className="workspace">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <Sidebar open={open} close={() => setOpen(false)} />
    <div className="main-shell">
      <Navbar open={open} onMenu={() => setOpen(!open)} />
      <main id="main-content" className="main-content">
        {error && <ErrorBanner message={error} retry={() => void reload()} />}
        {children}
      </main>
    </div>
    <ToastContainer />
  </div>;
}

export function Shell({ children }: { children: ReactNode }) {
  return <StudyProvider><Workspace>{children}</Workspace></StudyProvider>;
}
