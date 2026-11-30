"use client";

import { useState } from "react";
import { Alert, Button, Card, inputCls } from "@/components/ui";
import { api, type Skill } from "@/lib/api";
import { fmtDate, PageTitle, useApi, useTr } from "@/lib/admin";
import { pick, useI18n } from "@/lib/i18n";

type Item = { id: number; raw_name: string; evidence: string; cv_id: number; created_at: string };

export default function Unmatched() {
  const tr = useTr();
  const { lang } = useI18n();
  const items = useApi<Item[]>("/admin/unmatched/");
  const skills = useApi<Skill[]>("/admin/skills/");
  const [choice, setChoice] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState<{ kind: "error" | "info"; text: string } | null>(null);

  async function resolve(item: Item, alsoSynonym: boolean, dismiss = false) {
    try {
      const skill_id = !dismiss && choice[item.id] ? Number(choice[item.id]) : null;
      await api(`/admin/unmatched/${item.id}/resolve/`, { body: { skill_id, also_synonym: alsoSynonym } });
      setMsg({ kind: "info", text: skill_id ? tr("Mapped. Re-run CV #{id} to update its match scores.", { id: item.cv_id }) : tr("Dismissed.") });
      items.reload();
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
    }
  }

  return (
    <>
      <PageTitle title={tr("Unmatched skills ({n})", { n: items.data?.length ?? 0 })} />
      <p className="text-sm text-muted">
        {tr(
          "Skills the AI found that could not be mapped to the taxonomy. Map each one to an existing skill (optionally adding the wording as a synonym so future CVs match), or dismiss it. If many CVs share a missing skill, add it to the taxonomy.",
        )}
      </p>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      {items.data?.length === 0 && <Card>{tr("Nothing to review.")}</Card>}
      {items.data?.map((it) => (
        <Card key={it.id} className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold">{it.raw_name}</span>
            <span className="text-xs text-muted">
              {tr("CV")} #{it.cv_id} · {fmtDate(it.created_at, lang)}
            </span>
          </div>
          <p className="text-sm text-muted" style={{ unicodeBidi: "plaintext" }}>
            “{it.evidence}”
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <select className={`${inputCls} max-w-sm`} value={choice[it.id] ?? ""} onChange={(e) => setChoice({ ...choice, [it.id]: e.target.value })}>
              <option value="">{tr("Map to skill…")}</option>
              {skills.data?.map((s) => (
                <option key={s.id} value={s.id}>
                  {pick(lang, s.name_en, s.name_ar)} · {lang === "ar" ? s.name_en : s.name_ar}
                </option>
              ))}
            </select>
            <Button disabled={!choice[it.id]} onClick={() => resolve(it, true)}>
              {tr("Map + add synonym")}
            </Button>
            <Button variant="secondary" disabled={!choice[it.id]} onClick={() => resolve(it, false)}>
              {tr("Map only")}
            </Button>
            <Button variant="ghost" onClick={() => resolve(it, false, true)}>
              {tr("Dismiss")}
            </Button>
          </div>
        </Card>
      ))}
    </>
  );
}
