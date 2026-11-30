"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { logout, session, type Role } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Button({
  variant = "primary",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" | "ghost" }) {
  const styles = {
    primary: "bg-brand text-white hover:bg-brand-dark disabled:bg-slate-300",
    secondary: "bg-white text-ink border border-line hover:bg-slate-50 disabled:text-slate-400",
    danger: "bg-white text-red-700 border border-red-200 hover:bg-red-50",
    ghost: "text-brand hover:bg-brand-soft",
  }[variant];
  return (
    <button
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed",
        styles,
        className,
      )}
      {...props}
    />
  );
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cx("rounded-xl border border-line bg-white p-5 shadow-sm", className)}>{children}</div>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

export function Alert({ kind = "error", children }: { kind?: "error" | "info" | "success"; children: React.ReactNode }) {
  const styles = {
    error: "bg-red-50 text-red-800 border-red-200",
    info: "bg-brand-soft text-brand-dark border-brand/20",
    success: "bg-emerald-50 text-emerald-800 border-emerald-200",
  }[kind];
  return <div className={cx("rounded-lg border px-4 py-3 text-sm", styles)}>{children}</div>;
}

export function Badge({ children, tone = "slate" }: { children: React.ReactNode; tone?: "slate" | "brand" | "amber" | "red" | "green" }) {
  const styles = {
    slate: "bg-slate-100 text-slate-700",
    brand: "bg-brand-soft text-brand-dark",
    amber: "bg-amber-100 text-amber-800",
    red: "bg-red-100 text-red-800",
    green: "bg-emerald-100 text-emerald-800",
  }[tone];
  return <span className={cx("inline-block rounded-full px-2 py-0.5 text-xs font-medium", styles)}>{children}</span>;
}

export function Spinner() {
  return <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />;
}

export function LangToggle() {
  const { t, toggle } = useI18n();
  return (
    <Button variant="ghost" onClick={toggle} className="px-3">
      {t.langSwitch}
    </Button>
  );
}

export function TopBar({ title, children }: { title?: string; children?: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold text-brand">
          <Logo />
          <span>{t.appName}</span>
        </Link>
        {title && <span className="text-sm text-muted">/ {title}</span>}
        <div className="ms-auto flex items-center gap-1">
          {children}
          <LangToggle />
          {session.token() && (
            <Button variant="ghost" onClick={logout}>
              {t.signOut}
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}

export function Logo() {
  return (
    <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="8" fill="currentColor" />
      <path d="M8 22c4 0 5-12 9-12s3 8 7 8" stroke="white" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <circle cx="24" cy="18" r="2.2" fill="white" />
    </svg>
  );
}

/** Client-side guard: only render children for the given role. */
export function RequireRole({ role, children }: { role: Role; children: React.ReactNode }) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if (!session.token() || session.role() !== role) {
      window.location.href = role === "participant" ? "/" : "/staff";
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- auth check reads localStorage after mount
      setOk(true);
    }
  }, [role]);
  if (!ok) return null;
  return <>{children}</>;
}

export function ScoreRing({ score }: { score: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <svg width="88" height="88" viewBox="0 0 88 88" className="shrink-0">
      <circle cx="44" cy="44" r={r} stroke="#e6ecef" strokeWidth="9" fill="none" />
      <circle
        cx="44"
        cy="44"
        r={r}
        stroke="var(--color-brand)"
        strokeWidth="9"
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${(score / 100) * c} ${c}`}
        transform="rotate(-90 44 44)"
      />
      <text x="44" y="50" textAnchor="middle" fontSize="19" fontWeight="700" fill="var(--color-ink)">
        {Math.round(score)}%
      </text>
    </svg>
  );
}
