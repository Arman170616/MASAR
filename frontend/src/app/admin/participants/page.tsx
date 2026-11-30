"use client";

import { useState } from "react";
import { Alert, Badge, Button, Card, Field, inputCls } from "@/components/ui";
import { api } from "@/lib/api";
import { fmtDate, PageTitle, td, th, useApi, useTr } from "@/lib/admin";
import { useI18n } from "@/lib/i18n";

type Participant = {
  id: number;
  code: string;
  group: "A" | "B";
  consent_at: string | null;
  report_release_at: string | null;
  gender: string;
  field: string;
  qualification: string;
  target_job_ids: number[];
  cv_status: string | null;
  cv_id: number | null;
};

const toLocalInput = (s: string | null) => (s ? new Date(s).toISOString().slice(0, 16) : "");

export default function Participants() {
  const tr = useTr();
  const { lang } = useI18n();
  const [group, setGroup] = useState("");
  const list = useApi<Participant[]>(`/admin/participants/${group ? `?group=${group}` : ""}`);
  const [count, setCount] = useState(10);
  const [newGroup, setNewGroup] = useState<"A" | "B">("A");
  const [release, setRelease] = useState("");
  const [codes, setCodes] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [relGroup, setRelGroup] = useState<"A" | "B">("B");
  const [relDate, setRelDate] = useState("");

  async function bulk() {
    try {
      const r = await api<{ codes: string[] }>("/admin/participants/bulk/", {
        body: { count, group: newGroup, report_release_at: release ? new Date(release).toISOString() : null },
      });
      setCodes(r.codes);
      list.reload();
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
    }
  }

  async function setGroupRelease() {
    try {
      const r = await api<{ updated: number }>("/admin/participants/set-release/", {
        body: { group: relGroup, report_release_at: new Date(relDate).toISOString() },
      });
      setMsg({ kind: "success", text: tr("Release date set for {n} participants in group {g}.", { n: r.updated, g: relGroup }) });
      list.reload();
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
    }
  }

  async function update(p: Participant, patch: Partial<Participant>) {
    await api(`/admin/participants/${p.id}/`, { method: "PATCH", body: patch });
    list.reload();
  }

  async function remove(p: Participant) {
    if (!confirm(tr("Delete participant {code} and all their data? This cannot be undone.", { code: p.code }))) return;
    await api(`/admin/participants/${p.id}/`, { method: "DELETE" });
    list.reload();
  }

  return (
    <>
      <PageTitle title={tr("Participants")} />
      {list.error && <Alert>{list.error}</Alert>}
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="font-semibold">{tr("Create invite codes")}</h2>
          <div className="grid grid-cols-3 gap-3">
            <Field label={tr("How many")}>
              <input type="number" min={1} max={500} className={inputCls} value={count} onChange={(e) => setCount(Number(e.target.value))} />
            </Field>
            <Field label={tr("Group")}>
              <select className={inputCls} value={newGroup} onChange={(e) => setNewGroup(e.target.value as "A" | "B")}>
                <option value="A">{tr("A (immediate)")}</option>
                <option value="B">{tr("B (delayed)")}</option>
              </select>
            </Field>
            <Field label={tr("Report release (B)")}>
              <input type="datetime-local" className={inputCls} value={release} onChange={(e) => setRelease(e.target.value)} />
            </Field>
          </div>
          <Button onClick={bulk}>{tr("Create codes")}</Button>
          {codes.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm text-muted">
                {tr("New codes. Copy them to the offline code-to-name list kept by Research Assistant 1; names are never entered here.")}
              </p>
              <textarea readOnly dir="ltr" className={`${inputCls} h-32 font-mono`} value={codes.join("\n")} />
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <h2 className="font-semibold">{tr("Report release date for a whole group")}</h2>
          <p className="text-sm text-muted">{tr("Group B sees “Your report will be available on [date]” until this date.")}</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label={tr("Group")}>
              <select className={inputCls} value={relGroup} onChange={(e) => setRelGroup(e.target.value as "A" | "B")}>
                <option>A</option>
                <option>B</option>
              </select>
            </Field>
            <Field label={tr("Release date")}>
              <input type="datetime-local" className={inputCls} value={relDate} onChange={(e) => setRelDate(e.target.value)} />
            </Field>
          </div>
          <Button variant="secondary" disabled={!relDate} onClick={setGroupRelease}>
            {tr("Apply to group {g}", { g: relGroup })}
          </Button>
        </Card>
      </div>

      <Card className="overflow-x-auto p-0">
        <div className="flex items-center gap-2 p-3">
          <span className="text-sm text-muted">{tr("Filter:")}</span>
          {["", "A", "B"].map((g) => (
            <Button key={g} variant={group === g ? "primary" : "secondary"} className="px-3 py-1" onClick={() => setGroup(g)}>
              {g || tr("All")}
            </Button>
          ))}
          <span className="ms-auto text-sm text-muted">{tr("{n} participants", { n: list.data?.length ?? 0 })}</span>
        </div>
        <table className="w-full text-sm">
          <thead className="border-y border-line bg-canvas">
            <tr>
              {["Code", "Group", "Consent", "Release date", "Profile", "CV", ""].map((h) => (
                <th key={h} className={th}>
                  {h && tr(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.data?.map((p) => (
              <tr key={p.id}>
                <td className={`${td} font-mono`} dir="ltr">
                  {p.code}
                </td>
                <td className={td}>
                  <select className="rounded border border-line px-1" value={p.group} onChange={(e) => update(p, { group: e.target.value as "A" | "B" })}>
                    <option>A</option>
                    <option>B</option>
                  </select>
                </td>
                <td className={td}>{p.consent_at ? fmtDate(p.consent_at, lang) : <Badge>{tr("no")}</Badge>}</td>
                <td className={td}>
                  <input
                    type="datetime-local"
                    className="rounded border border-line px-1"
                    defaultValue={toLocalInput(p.report_release_at)}
                    onBlur={(e) => e.target.value && update(p, { report_release_at: new Date(e.target.value).toISOString() })}
                  />
                </td>
                <td className={`${td} text-xs text-muted`}>{[p.gender, p.field, p.qualification].filter(Boolean).map((x) => tr(x)).join(" · ") || "—"}</td>
                <td className={td}>
                  {p.cv_status ? (
                    <a href={`/admin/cvs/${p.cv_id}`}>
                      <Badge tone={p.cv_status === "done" ? "green" : p.cv_status === "error" ? "red" : "amber"}>{tr(p.cv_status)}</Badge>
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td className={td}>
                  <Button variant="ghost" className="px-2 py-1 text-red-700" onClick={() => remove(p)}>
                    {tr("Delete")}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
