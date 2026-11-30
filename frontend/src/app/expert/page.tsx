"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge, Card, RequireRole, TopBar } from "@/components/ui";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

type Assignment = { id: number; code: string; round: number; completed_at: string | null };

export default function ExpertHome() {
  return (
    <RequireRole role="expert">
      <List />
    </RequireRole>
  );
}

function List() {
  const { t } = useI18n();
  const [items, setItems] = useState<Assignment[] | null>(null);
  useEffect(() => {
    api<Assignment[]>("/expert/assignments/").then(setItems);
  }, []);
  const open = items?.filter((a) => !a.completed_at).length ?? 0;

  return (
    <>
      <TopBar />
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-8">
        <div>
          <h1 className="text-2xl font-semibold">{t.expertTitle}</h1>
          <p className="text-muted">{t.expertHelp}</p>
        </div>
        {items && (
          <p className="text-sm text-muted">
            {items.length - open}/{items.length} {t.done}
          </p>
        )}
        <Card className="divide-y divide-line p-0">
          {items?.length === 0 && <p className="p-5 text-muted">{t.noAssignments}</p>}
          {items?.map((a) => (
            <Link key={a.id} href={`/expert/${a.id}`} className="flex items-center gap-3 p-4 hover:bg-canvas">
              <span className="font-mono" dir="ltr">
                {a.code}
              </span>
              <Badge tone={a.round === 2 ? "amber" : "slate"}>{a.round === 2 ? t.round2 : t.round1}</Badge>
              <span className="ms-auto">{a.completed_at ? <Badge tone="green">✓ {t.done}</Badge> : <Badge tone="brand">{t.open}</Badge>}</span>
            </Link>
          ))}
        </Card>
      </main>
    </>
  );
}
