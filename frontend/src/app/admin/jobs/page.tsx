"use client";

import { useMemo, useState } from "react";
import { Alert, Badge, Button, Card, Field, inputCls } from "@/components/ui";
import { api, type Skill } from "@/lib/api";
import { PageTitle, useApi, useTr } from "@/lib/admin";
import { pick, useI18n } from "@/lib/i18n";

type JobSkill = { skill_id: number; name_en?: string; name_ar?: string; weight: number };
type Job = { id?: number; title_en: string; title_ar: string; sector: string; source: string; skills: JobSkill[] };

const EMPTY: Job = { title_en: "", title_ar: "", sector: "", source: "", skills: [] };

export default function Jobs() {
  const tr = useTr();
  const { lang } = useI18n();
  const jobs = useApi<Job[]>("/admin/jobs/");
  const skills = useApi<Skill[]>("/admin/skills/");
  const [edit, setEdit] = useState<Job | null>(null);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");

  const byId = useMemo(() => new Map((skills.data ?? []).map((s) => [s.id, s])), [skills.data]);
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s || !edit) return [];
    const have = new Set(edit.skills.map((x) => x.skill_id));
    return (skills.data ?? []).filter((k) => !have.has(k.id) && (k.name_en.toLowerCase().includes(s) || k.name_ar.includes(s))).slice(0, 10);
  }, [q, skills.data, edit]);

  async function save() {
    if (!edit) return;
    try {
      const body = { ...edit, skills: edit.skills.map(({ skill_id, weight }) => ({ skill_id, weight })) };
      if (edit.id) await api(`/admin/jobs/${edit.id}/`, { method: "PUT", body });
      else await api("/admin/jobs/", { body });
      setEdit(null);
      setMsg("");
      jobs.reload();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  async function remove(j: Job) {
    if (!confirm(tr("Delete job profile “{name}”?", { name: pick(lang, j.title_en, j.title_ar) }))) return;
    try {
      await api(`/admin/jobs/${j.id}/`, { method: "DELETE" });
      jobs.reload();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  const drafts = jobs.data?.filter((j) => j.source.startsWith("DRAFT")).length ?? 0;
  const skillLabel = (id: number) => {
    const s = byId.get(id);
    return s ? pick(lang, s.name_en, s.name_ar) : `#${id}`;
  };

  return (
    <>
      <PageTitle title={tr("Job profiles ({n})", { n: jobs.data?.length ?? 0 })}>
        <Button onClick={() => setEdit({ ...EMPTY })}>{tr("+ New job profile")}</Button>
      </PageTitle>
      {drafts > 0 && (
        <Alert kind="info">
          {tr("{n} profiles still have a DRAFT source. Replace each with the job ad or occupational standard before the freeze.", { n: drafts })}
        </Alert>
      )}
      {msg && <Alert>{msg}</Alert>}

      {edit && (
        <Card className="space-y-4 border-brand">
          <h2 className="font-semibold">{edit.id ? tr("Edit job profile") : tr("New job profile")}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={tr("Title (English)")}>
              <input className={inputCls} dir="ltr" value={edit.title_en} onChange={(e) => setEdit({ ...edit, title_en: e.target.value })} />
            </Field>
            <Field label={tr("Title (Arabic)")}>
              <input className={inputCls} dir="rtl" value={edit.title_ar} onChange={(e) => setEdit({ ...edit, title_ar: e.target.value })} />
            </Field>
            <Field label={tr("Sector")}>
              <input className={inputCls} value={edit.sector} onChange={(e) => setEdit({ ...edit, sector: e.target.value })} />
            </Field>
            <Field label={tr("Source (job ad URL or occupational standard)")}>
              <input className={inputCls} value={edit.source} onChange={(e) => setEdit({ ...edit, source: e.target.value })} />
            </Field>
          </div>
          <div className="space-y-2">
            <div className="text-sm font-medium">{tr("Skills and weights (1 useful · 2 important · 3 essential) — aim for 10–15")}</div>
            <input className={inputCls} placeholder={tr("Add a skill from the taxonomy…")} value={q} onChange={(e) => setQ(e.target.value)} />
            {results.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {results.map((s) => (
                  <Button
                    key={s.id}
                    variant="secondary"
                    className="px-2 py-1 text-xs"
                    onClick={() => {
                      setEdit({ ...edit, skills: [...edit.skills, { skill_id: s.id, weight: 2 }] });
                      setQ("");
                    }}
                  >
                    + {pick(lang, s.name_en, s.name_ar)}
                  </Button>
                ))}
              </div>
            )}
            <ul className="divide-y divide-line rounded-lg border border-line">
              {edit.skills.map((js, i) => (
                <li key={js.skill_id} className="flex items-center gap-3 px-3 py-2 text-sm">
                  <span className="flex-1">
                    {byId.get(js.skill_id)?.name_en} <span className="text-muted">· {byId.get(js.skill_id)?.name_ar}</span>
                  </span>
                  <select
                    className="rounded border border-line px-2 py-1"
                    value={js.weight}
                    onChange={(e) => {
                      const s = [...edit.skills];
                      s[i] = { ...js, weight: Number(e.target.value) };
                      setEdit({ ...edit, skills: s });
                    }}
                  >
                    <option value={1}>1 · {tr("useful")}</option>
                    <option value={2}>2 · {tr("important")}</option>
                    <option value={3}>3 · {tr("essential")}</option>
                  </select>
                  <button className="text-red-700" onClick={() => setEdit({ ...edit, skills: edit.skills.filter((x) => x.skill_id !== js.skill_id) })}>
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex gap-2">
            <Button onClick={save} disabled={!edit.title_en || !edit.skills.length}>
              {tr("Save")}
            </Button>
            <Button variant="secondary" onClick={() => setEdit(null)}>
              {tr("Cancel")}
            </Button>
          </div>
        </Card>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        {jobs.data?.map((j) => (
          <Card key={j.id} className="space-y-2">
            <div className="flex items-start gap-2">
              <div>
                <div className="font-semibold">{pick(lang, j.title_en, j.title_ar)}</div>
                <div className="text-sm text-muted">{lang === "ar" ? j.title_en : j.title_ar}</div>
              </div>
              <Badge>{tr(j.sector)}</Badge>
              <div className="ms-auto flex gap-1">
                <Button variant="ghost" className="px-2 py-1" onClick={() => setEdit(j)}>
                  {tr("Edit")}
                </Button>
                <Button variant="ghost" className="px-2 py-1 text-red-700" onClick={() => remove(j)}>
                  {tr("Delete")}
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {j.skills.map((s) => (
                <Badge key={s.skill_id} tone={s.weight === 3 ? "brand" : "slate"}>
                  {skillLabel(s.skill_id)} ·{s.weight}
                </Badge>
              ))}
            </div>
            <div className={`text-xs ${j.source.startsWith("DRAFT") ? "text-amber-700" : "text-muted"}`}>
              {tr("Source")}: {j.source.startsWith("DRAFT") ? tr("DRAFT - replace with job ad or occupational standard") : j.source || "—"}
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
