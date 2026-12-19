"use client";

import Link from "next/link";
import { useEffect, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, LoaderCircle, X, type LucideIcon } from "lucide-react";
import { useStudyContext } from "@/context/StudyContext";

export function Button({ children, variant = "primary", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" | "ghost" }) {
  return <button type="button" className={"btn btn-" + variant + " " + className} {...props}>{children}</button>;
}

export function ButtonLink({ href, children, variant = "primary", className = "" }: { href: string; children: ReactNode; variant?: "primary" | "secondary" | "ghost"; className?: string }) {
  return <Link href={href} className={"btn btn-" + variant + " " + className}>{children}</Link>;
}

export function Badge({ children, tone = "neutral", dot = false }: { children: ReactNode; tone?: string; dot?: boolean }) {
  return <span className={"badge badge-" + tone}>{dot && <i aria-hidden="true" />}{children}</span>;
}

export function FormInput({ label, error, id, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; id: string }) {
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    <input id={id} aria-invalid={!!error} aria-describedby={error ? id + "-error" : undefined} {...props} />
    {error && <p id={id + "-error"} className="field-error">{error}</p>}
  </div>;
}

export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description: string; action?: ReactNode }) {
  return <div className="empty-state">
    <span className="icon-tile violet"><Icon size={23} /></span>
    <h3>{title}</h3><p>{description}</p>{action}
  </div>;
}

export function LoadingSkeleton({ count = 3 }: { count?: number }) {
  return <div role="status" aria-label="Loading notes" className="grid gap-3">
    {Array.from({ length: count }, (_, index) => <div key={index} className="skeleton" />)}
  </div>;
}

export function StatCard({ icon: Icon, tone, label, value, detail }: { icon: LucideIcon; tone: string; label: string; value: number; detail: string }) {
  return <article className="stat-card">
    <div className={"icon-tile " + tone}><Icon size={19} strokeWidth={1.9} /></div>
    <p className="stat-label">{label}</p>
    <strong>{value}</strong>
    <p className="stat-detail">{detail}</p>
  </article>;
}

export function Modal({ open, title, children, onClose }: { open: boolean; title: string; children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);
  return <dialog ref={ref} className="modal" aria-label={title} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="modal-content">
      <div className="flex items-center justify-between gap-4"><h2>{title}</h2><Button aria-label="Close dialog" variant="ghost" onClick={onClose}><X size={18} /></Button></div>
      {children}
    </div>
  </dialog>;
}

export function ToastContainer() {
  const { toasts, dismiss } = useStudyContext();
  return <div className="toast-container" aria-live="polite">
    {toasts.map(({ id, text, type }) => <div className="toast" key={id}>
      {type === "error" ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
      <span>{text}</span><button type="button" aria-label="Dismiss notification" onClick={() => dismiss(id)}><X size={16} /></button>
    </div>)}
  </div>;
}

export function Spinner() { return <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />; }

export function ErrorBanner({ message, retry }: { message: string; retry?: () => void }) {
  return <div className="error-banner" role="alert"><AlertCircle size={18} /><span>{message}</span>{retry && <Button variant="secondary" onClick={retry}>Retry</Button>}</div>;
}
