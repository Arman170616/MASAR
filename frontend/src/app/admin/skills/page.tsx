"use client";

import { Fragment, useState } from "react";
import { Alert, Button, Card, inputCls } from "@/components/ui";
import { api, type Skill } from "@/lib/api";
import { PageTitle, td, th, useApi } from "@/lib/admin";

type Draft = Omit<Skill, "id" | "synonyms"> & { id?: number; synonyms: string };
const EMPTY: Draft = { name_en: "", name_ar: "", synonyms: "", category: "" };

export default function Skills() {
  const [q, setQ] = useState("");
  const skills = useApi<Skill[]>(`/admin/skills/${q ? `?q=${encodeURIComponent(q)}` : ""}`);
  const [edit, setEdit] = useState<Draft | null>(null);
  const [msg, setMsg] = useState("");

  async function save() {
    if (!edit) return;
    const body = { ...edit, synonyms: edit.synonyms.split(",").map((s) => s.trim()).filter(Boolean) };
    try {
      if (edit.id) await api(`/admin/skills/${edit.id}/`, { method: "PUT", body });
      else await api("/admin/skills/", { body });
      setEdit(null);
      setMsg("");
      skills.reload();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  async function remove(s: Skill) {
    if (!confirm(`Delete skill "${s.name_en}"? It will also be removed from job profiles.`)) return;
    try {
      await api(`/admin/skills/${s.id}/`, { method: "DELETE" });
      skills.reload();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  const row = (d: Draft, set: (d: Draft) => void) => (
    <tr className="bg-brand-soft">
      <td className={td}>
        <input className={inputCls} placeholder="English name" value={d.name_en} onChange={(e) => set({ ...d, name_en: e.target.value })} />
      </td>
      <td className={td}>
        <input className={inputCls} dir="rtl" placeholder="الاسم بالعربية" value={d.name_ar} onChange={(e) => set({ ...d, name_ar: e.target.value })} />
      </td>
      <td className={td}>
        <input className={inputCls} placeholder="comma, separated" value={d.synonyms} onChange={(e) => set({ ...d, synonyms: e.target.value })} />
      </td>
      <td className={td}>
        <input className={inputCls} value={d.category} onChange={(e) => set({ ...d, category: e.target.value })} />
      </td>
      <td className={`${td} whitespace-nowrap`}>
        <Button className="px-3 py-1" onClick={save} disabled={!d.name_en}>
          Save
        </Button>{" "}
        <Button variant="ghost" className="px-2 py-1" onClick={() => setEdit(null)}>
          Cancel
        </Button>
      </td>
    </tr>
  );

  return (
    <>
      <PageTitle title={`Skill taxonomy (${skills.data?.length ?? 0})`}>
        <input className={`${inputCls} w-64`} placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button onClick={() => setEdit({ ...EMPTY })}>+ New skill</Button>
      </PageTitle>
      <p className="text-sm text-muted">Target: about 300 skills with Arabic and English names and synonyms. Synonyms drive the exact-match step of normalisation.</p>
      {msg && <Alert>{msg}</Alert>}
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="border-b border-line bg-canvas">
            <tr>
              {["English", "Arabic", "Synonyms", "Category", ""].map((h) => (
                <th key={h} className={th}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {edit && !edit.id && row(edit, setEdit)}
            {skills.data?.map((s) =>
              edit?.id === s.id ? (
                <Fragment key={s.id}>{row(edit, setEdit)}</Fragment>
              ) : (
                <tr key={s.id}>
                  <td className={`${td} font-medium`}>{s.name_en}</td>
                  <td className={td} dir="rtl">
                    {s.name_ar}
                  </td>
                  <td className={`${td} text-xs text-muted`}>{s.synonyms.join(", ")}</td>
                  <td className={td}>{s.category}</td>
                  <td className={`${td} whitespace-nowrap`}>
                    <Button variant="ghost" className="px-2 py-1" onClick={() => setEdit({ ...s, synonyms: s.synonyms.join(", ") })}>
                      Edit
                    </Button>
                    <Button variant="ghost" className="px-2 py-1 text-red-700" onClick={() => remove(s)}>
                      Delete
                    </Button>
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </Card>
    </>
  );
}
