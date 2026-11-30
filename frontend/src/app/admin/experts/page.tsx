"use client";

import { useState } from "react";
import { Alert, Badge, Button, Card, Field, inputCls } from "@/components/ui";
import { api } from "@/lib/api";
import { fmtDate, PageTitle, td, th, useApi } from "@/lib/admin";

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
      <PageTitle title="Experts & blind audit" />
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="font-semibold">Experts ({experts.data?.length ?? 0})</h2>
          <ul className="divide-y divide-line text-sm">
            {experts.data?.map((e) => (
              <li key={e.id} className="flex items-center gap-2 py-2">
                <span className="font-medium">{e.username}</span>
                <span className="text-muted">{e.open_assignments} open</span>
                {!e.is_active && <Badge tone="red">inactive</Badge>}
              </li>
            ))}
          </ul>
          <div className="grid grid-cols-2 gap-2">
            <input className={inputCls} placeholder="username" value={newExpert.username} onChange={(e) => setNewExpert({ ...newExpert, username: e.target.value })} />
            <input
              className={inputCls}
              type="password"
              placeholder="password (10+ chars)"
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
              }, "Expert account created.")
            }
          >
            Add expert
          </Button>
        </Card>

        <Card className="space-y-3">
          <h2 className="font-semibold">Assign CVs for blind rating (round 1)</h2>
          <p className="text-sm text-muted">Each CV should be rated by two experts independently. Experts only see the anonymised CV text.</p>
          <Field label="Expert">
            <select className={inputCls} value={assign.expert} onChange={(e) => setAssign({ ...assign, expert: e.target.value })}>
              <option value="">Choose…</option>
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
                  onChange={(e) =>
                    setAssign({ ...assign, cvIds: e.target.checked ? [...assign.cvIds, c.id] : assign.cvIds.filter((x) => x !== c.id) })
                  }
                />
                <span className="font-mono">{c.participant_code}</span>
                <span className="text-muted">group {c.group}</span>
                <Badge tone={(perCv.get(c.id) ?? 0) >= 2 ? "green" : "slate"}>{perCv.get(c.id) ?? 0} experts</Badge>
              </label>
            ))}
            {cvs.data?.length === 0 && <p className="text-muted">No processed CVs yet.</p>}
          </div>
          <Button
            disabled={!assign.expert || !assign.cvIds.length}
            onClick={() =>
              run(async () => {
                await api("/admin/assignments/", { body: { expert: Number(assign.expert), cv_ids: assign.cvIds, round: 1 } });
                setAssign({ ...assign, cvIds: [] });
              }, "Assigned.")
            }
          >
            Assign {assign.cvIds.length || ""} CVs
          </Button>
        </Card>
      </div>

      <Card className="space-y-3">
        <h2 className="font-semibold">Disagreements (rating gap ≥ {dis.data?.threshold})</h2>
        <p className="text-sm text-muted">Assign a third expert to adjudicate. The adjudicator sees both round-1 ratings, still without any AI output.</p>
        {dis.data?.items.length === 0 && <p className="text-sm text-muted">No disagreements.</p>}
        {dis.data?.items.map((d) => (
          <div key={`${d.cv_id}-${d.job_id}`} className="flex flex-wrap items-center gap-3 rounded-lg border border-line p-3 text-sm">
            <span className="font-mono">{d.participant_code}</span>
            <span>{d.job_title}</span>
            <span className="text-muted">{d.ratings.map((r) => `${r.expert}: ${r.match_rating}`).join(" · ")}</span>
            <Badge>skill agreement {Math.round(d.skill_agreement * 100)}%</Badge>
            {d.adjudicated ? (
              <Badge tone="green">adjudicated</Badge>
            ) : d.adjudication_assigned ? (
              <Badge tone="amber">adjudicator assigned</Badge>
            ) : (
              <span className="ms-auto flex gap-2">
                <select className="rounded border border-line px-2 py-1" value={adjExpert[d.cv_id] ?? ""} onChange={(e) => setAdjExpert({ ...adjExpert, [d.cv_id]: e.target.value })}>
                  <option value="">Third expert…</option>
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
                  onClick={() => run(() => api("/admin/assignments/", { body: { expert: Number(adjExpert[d.cv_id]), cv_ids: [d.cv_id], round: 2 } }), "Adjudicator assigned.")}
                >
                  Assign
                </Button>
              </span>
            )}
          </div>
        ))}
      </Card>

      <Card className="overflow-x-auto p-0">
        <h2 className="p-4 font-semibold">All assignments</h2>
        <table className="w-full text-sm">
          <thead className="border-y border-line bg-canvas">
            <tr>
              {["Expert", "Participant", "Round", "Completed", ""].map((h) => (
                <th key={h} className={th}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {assignments.data?.map((a) => (
              <tr key={a.id}>
                <td className={td}>{a.expert_username}</td>
                <td className={`${td} font-mono`}>{a.participant_code}</td>
                <td className={td}>{a.round === 2 ? <Badge tone="amber">adjudication</Badge> : "1"}</td>
                <td className={td}>{a.completed_at ? fmtDate(a.completed_at) : <Badge>open</Badge>}</td>
                <td className={td}>
                  {!a.completed_at && (
                    <Button variant="ghost" className="px-2 py-1 text-red-700" onClick={() => run(() => api(`/admin/assignments/${a.id}/`, { method: "DELETE" }), "Removed.")}>
                      Remove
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
