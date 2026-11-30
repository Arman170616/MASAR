"use client";

import { useState } from "react";
import { Alert, Badge, Button, Card, Field, inputCls } from "@/components/ui";
import { api } from "@/lib/api";
import { fmtDate, PageTitle, td, th, useApi, useTr } from "@/lib/admin";
import { useI18n } from "@/lib/i18n";

type Expert = { id: number; username: string; is_active: boolean; open_assignments: number };
type Assignment = { id: number; expert: number; expert_username: string; cv: number; participant_code: string; round: number; completed_at: string | null };
type CV = { id: number; participant_code: string; group: string; status: string };
type Disagreement = {
  cv_id: number;
  participant_code: string;
  job_id: number;
  job_title: string;
  ratings: { expert: string; match_rating: number }[];
  skill_agreement: number;
  adjudication_assigned: boolean;
  adjudicated: boolean;
};

export default function Experts() {
  const tr = useTr();
  const { lang } = useI18n();
  const experts = useApi<Expert[]>("/admin/experts/");
  const assignments = useApi<Assignment[]>("/admin/assignments/");
  const cvs = useApi<CV[]>("/admin/cvs/?status=done");
  const dis = useApi<{ threshold: number; items: Disagreement[] }>("/admin/disagreements/");
  const [newExpert, setNewExpert] = useState({ username: "", password: "" });
  const [assign, setAssign] = useState<{ expert: string; cvIds: number[] }>({ expert: "", cvIds: [] });
  const [adjExpert, setAdjExpert] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  const reloadAll = () => {
    experts.reload();
    assignments.reload();
    dis.reload();
  };
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn();
      setMsg({ kind: "success", text: ok });
      reloadAll();
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
    }
  };

  // How many round-1 experts each CV already has
  const perCv = new Map<number, number>();
  assignments.data?.filter((a) => a.round === 1).forEach((a) => perCv.set(a.cv, (perCv.get(a.cv) ?? 0) + 1));

  return (
    <>
      <PageTitle title={tr("Experts & blind audit")} />
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="font-semibold">{tr("Experts ({n})", { n: experts.data?.length ?? 0 })}</h2>
          <ul className="divide-y divide-line text-sm">
            {experts.data?.map((e) => (
              <li key={e.id} className="flex items-center gap-2 py-2">
                <span className="font-medium" dir="ltr">
                  {e.username}
                </span>
                <span className="text-muted">{tr("{n} open", { n: e.open_assignments })}</span>
                {!e.is_active && <Badge tone="red">{tr("inactive")}</Badge>}
              </li>
            ))}
          </ul>
          <div className="grid grid-cols-2 gap-2">
            <input
              className={inputCls}
              dir="ltr"
              placeholder={tr("username")}
              value={newExpert.username}
              onChange={(e) => setNewExpert({ ...newExpert, username: e.target.value })}
            />
            <input
              className={inputCls}
              dir="ltr"
              type="password"
              placeholder={tr("password (10+ chars)")}
              value={newExpert.password}
              onChange={(e) => setNewExpert({ ...newExpert, password: e.target.value })}
            />
          </div>
          <Button
            variant="secondary"
            disabled={!newExpert.username || newExpert.password.length < 10}
            onClick={() =>
              run(async () => {
                await api("/admin/experts/", { body: newExpert });
                setNewExpert({ username: "", password: "" });
              }, tr("Expert account created."))
            }
          >
            {tr("Add expert")}
          </Button>
        </Card>

        <Card className="space-y-3">
          <h2 className="font-semibold">{tr("Assign CVs for blind rating (round 1)")}</h2>
          <p className="text-sm text-muted">{tr("Each CV should be rated by two experts independently. Experts only see the anonymised CV text.")}</p>
          <Field label={tr("Expert")}>
            <select className={inputCls} value={assign.expert} onChange={(e) => setAssign({ ...assign, expert: e.target.value })}>
              <option value="">{tr("Choose…")}</option>
              {experts.data?.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.username}
                </option>
              ))}
            </select>
          </Field>
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-line p-2 text-sm">
            {cvs.data?.map((c) => (
              <label key={c.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={assign.cvIds.includes(c.id)}
                  onChange={(e) => setAssign({ ...assign, cvIds: e.target.checked ? [...assign.cvIds, c.id] : assign.cvIds.filter((x) => x !== c.id) })}
                />
                <span className="font-mono" dir="ltr">
                  {c.participant_code}
                </span>
                <span className="text-muted">{tr("group {g}", { g: c.group })}</span>
                <Badge tone={(perCv.get(c.id) ?? 0) >= 2 ? "green" : "slate"}>{tr("{n} experts", { n: perCv.get(c.id) ?? 0 })}</Badge>
              </label>
            ))}
            {cvs.data?.length === 0 && <p className="text-muted">{tr("No processed CVs yet.")}</p>}
          </div>
          <Button
            disabled={!assign.expert || !assign.cvIds.length}
            onClick={() =>
              run(async () => {
                await api("/admin/assignments/", { body: { expert: Number(assign.expert), cv_ids: assign.cvIds, round: 1 } });
                setAssign({ ...assign, cvIds: [] });
              }, tr("Assigned."))
            }
          >
            {tr("Assign {n} CVs", { n: assign.cvIds.length || "" })}
          </Button>
        </Card>
      </div>

      <Card className="space-y-3">
        <h2 className="font-semibold">{tr("Disagreements (rating gap ≥ {n})", { n: dis.data?.threshold ?? 2 })}</h2>
        <p className="text-sm text-muted">{tr("Assign a third expert to adjudicate. The adjudicator sees both round-1 ratings, still without any AI output.")}</p>
        {dis.data?.items.length === 0 && <p className="text-sm text-muted">{tr("No disagreements.")}</p>}
        {dis.data?.items.map((d) => (
          <div key={`${d.cv_id}-${d.job_id}`} className="flex flex-wrap items-center gap-3 rounded-lg border border-line p-3 text-sm">
            <span className="font-mono" dir="ltr">
              {d.participant_code}
            </span>
            <span>{d.job_title}</span>
            <span className="text-muted">{d.ratings.map((r) => `${r.expert}: ${r.match_rating}`).join(" · ")}</span>
            <Badge>{tr("skill agreement {n}%", { n: Math.round(d.skill_agreement * 100) })}</Badge>
            {d.adjudicated ? (
              <Badge tone="green">{tr("adjudicated")}</Badge>
            ) : d.adjudication_assigned ? (
              <Badge tone="amber">{tr("adjudicator assigned")}</Badge>
            ) : (
              <span className="ms-auto flex gap-2">
                <select className="rounded border border-line px-2 py-1" value={adjExpert[d.cv_id] ?? ""} onChange={(e) => setAdjExpert({ ...adjExpert, [d.cv_id]: e.target.value })}>
                  <option value="">{tr("Third expert…")}</option>
                  {experts.data
                    ?.filter((e) => !d.ratings.some((r) => r.expert === e.username))
                    .map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.username}
                      </option>
                    ))}
                </select>
                <Button
                  className="px-3 py-1"
                  disabled={!adjExpert[d.cv_id]}
                  onClick={() =>
                    run(() => api("/admin/assignments/", { body: { expert: Number(adjExpert[d.cv_id]), cv_ids: [d.cv_id], round: 2 } }), tr("Adjudicator assigned."))
                  }
                >
                  {tr("Assign")}
                </Button>
              </span>
            )}
          </div>
        ))}
      </Card>

      <Card className="overflow-x-auto p-0">
        <h2 className="p-4 font-semibold">{tr("All assignments")}</h2>
        <table className="w-full text-sm">
          <thead className="border-y border-line bg-canvas">
            <tr>
              {["Expert", "Participant", "Round", "Completed", ""].map((h) => (
                <th key={h} className={th}>
                  {h && tr(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {assignments.data?.map((a) => (
              <tr key={a.id}>
                <td className={td} dir="ltr">
                  {a.expert_username}
                </td>
                <td className={`${td} font-mono`} dir="ltr">
                  {a.participant_code}
                </td>
                <td className={td}>{a.round === 2 ? <Badge tone="amber">{tr("adjudication")}</Badge> : "1"}</td>
                <td className={td}>{a.completed_at ? fmtDate(a.completed_at, lang) : <Badge>{tr("open")}</Badge>}</td>
                <td className={td}>
                  {!a.completed_at && (
                    <Button variant="ghost" className="px-2 py-1 text-red-700" onClick={() => run(() => api(`/admin/assignments/${a.id}/`, { method: "DELETE" }), tr("Removed."))}>
                      {tr("Remove")}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
