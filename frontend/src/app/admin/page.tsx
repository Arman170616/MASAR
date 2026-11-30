"use client";

import { useState } from "react";
import { Alert, Badge, Button, Card } from "@/components/ui";
import { api, download } from "@/lib/api";
import { fmtDate, PageTitle, useApi } from "@/lib/admin";

type Stats = {
  participants: { A: number; B: number };
  consented: number;
  cvs: Record<string, number>;
  skills: number;
  jobs: number;
  unmatched: number;
  experts: number;
  assignments_open: number;
  frozen: boolean;
};
type Study = {
  frozen: boolean;
  frozen_at: string | null;
  frozen_model: string;
  frozen_prompt_hash: string;
  current_model: string;
  current_prompt_hash: string;
  prompt_version: string;
  fallback_enabled: boolean;
  disagreement_threshold: number;
};

export default function Dashboard() {
  const stats = useApi<Stats>("/admin/stats/");
  const study = useApi<Study>("/admin/study/");
  const [err, setErr] = useState("");

  async function studyAction(body: Record<string, unknown>) {
    try {
      study.setData(await api<Study>("/admin/study/", { body }));
      stats.reload();
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  const s = stats.data;
  const st = study.data;
  const tiles = s
    ? [
        ["Group A", s.participants.A],
        ["Group B", s.participants.B],
        ["Consented", s.consented],
        ["CVs done", s.cvs.done ?? 0],
        ["CVs in progress", (s.cvs.queued ?? 0) + (s.cvs.processing ?? 0) + (s.cvs.uploaded ?? 0)],
        ["CVs failed", s.cvs.error ?? 0],
        ["Skills", s.skills],
        ["Job profiles", s.jobs],
        ["Unmatched to review", s.unmatched],
        ["Experts", s.experts],
        ["Open expert tasks", s.assignments_open],
      ]
    : [];

  return (
    <>
      <PageTitle title="Dashboard" />
      {(stats.error || err) && <Alert>{stats.error || err}</Alert>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {tiles.map(([label, value]) => (
          <Card key={label as string} className="p-4">
            <div className="text-xs text-muted">{label}</div>
            <div className="text-2xl font-semibold">{value}</div>
          </Card>
        ))}
      </div>

      {st && (
        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold">Study freeze</h2>
            {st.frozen ? <Badge tone="amber">Frozen {fmtDate(st.frozen_at)}</Badge> : <Badge>Not frozen</Badge>}
          </div>
          <p className="text-sm text-muted">
            Once the study starts, lock the prompt, model version, taxonomy and job profiles. Any change after that breaks the
            comparison between participants. While frozen, taxonomy and job edits are blocked and CVs are only processed if the
            model and prompt still match the frozen values. Also tag the repository in Git at the same moment.
          </p>
          <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            <dt className="text-muted">Model (current)</dt>
            <dd className="font-mono">{st.current_model}</dd>
            <dt className="text-muted">Prompt version / hash</dt>
            <dd className="font-mono">
              {st.prompt_version} · {st.current_prompt_hash.slice(0, 12)}
            </dd>
            {st.frozen && (
              <>
                <dt className="text-muted">Frozen model / hash</dt>
                <dd className="font-mono">
                  {st.frozen_model} · {st.frozen_prompt_hash.slice(0, 12)}
                </dd>
              </>
            )}
            <dt className="text-muted">Refusal fallback model</dt>
            <dd>{st.fallback_enabled ? <Badge tone="amber">on: set ANTHROPIC_FALLBACK=0 before the study</Badge> : <Badge tone="green">off</Badge>}</dd>
            <dt className="text-muted">Adjudication threshold</dt>
            <dd className="flex items-center gap-2">
              rating gap ≥
              <select
                className="rounded border border-line px-2 py-1"
                value={st.disagreement_threshold}
                onChange={(e) => studyAction({ disagreement_threshold: Number(e.target.value) })}
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </dd>
          </dl>
          {st.frozen ? (
            <Button variant="danger" onClick={() => confirm("Unfreeze the study? Only do this before data collection starts.") && studyAction({ action: "unfreeze" })}>
              Unfreeze
            </Button>
          ) : (
            <Button onClick={() => confirm("Freeze prompt, model, taxonomy and job profiles now?") && studyAction({ action: "freeze" })}>
              Freeze study
            </Button>
          )}
        </Card>
      )}

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold">Research export (CSV)</h2>
        <p className="text-sm text-muted">Participants appear by code only. Every export is written to the audit log.</p>
        <div className="flex flex-wrap gap-2">
          {["participants", "extractions", "matches", "ratings"].map((k) => (
            <Button key={k} variant="secondary" onClick={() => download(`/admin/export/${k}.csv`, `masar-${k}.csv`).catch((e) => setErr(e.message))}>
              ⬇ {k}.csv
            </Button>
          ))}
        </div>
      </Card>
    </>
  );
}
