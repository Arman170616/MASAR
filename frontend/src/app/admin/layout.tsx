"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx, RequireRole, TopBar } from "@/components/ui";

const NAV = [
  ["/admin", "Dashboard"],
  ["/admin/participants", "Participants"],
  ["/admin/cvs", "CVs & batch runs"],
  ["/admin/jobs", "Job profiles"],
  ["/admin/skills", "Skill taxonomy"],
  ["/admin/unmatched", "Unmatched skills"],
  ["/admin/experts", "Experts & audit"],
  ["/admin/audit", "Audit log"],
] as const;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <RequireRole role="admin">
      <div dir="ltr" lang="en">
        <TopBar title="Research admin" />
        <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6">
          <nav className="hidden w-52 shrink-0 md:block">
            <ul className="sticky top-20 space-y-1 text-sm">
              {NAV.map(([href, label]) => {
                const active = href === "/admin" ? path === href : path.startsWith(href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      className={cx("block rounded-lg px-3 py-2", active ? "bg-brand text-white" : "text-ink hover:bg-white")}
                    >
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <main className="min-w-0 flex-1 space-y-6">{children}</main>
        </div>
      </div>
    </RequireRole>
  );
}
