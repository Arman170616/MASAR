"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { Alert, Badge, Button, Card } from "@/components/ui";
import { api, download, type MatchResult } from "@/lib/api";
import { fmtDate, PageTitle, td, th, useApi } from "@/lib/admin";

type Detail = {
  id: number;
  participant_code: string;
  group: string;
  status: string;
  original_ext: string;
  error: string;
  language: string;
  used_ocr: boolean;
  anonymisation_log: Record<string, number>;
  model_version: string;
  prompt_hash: string;
  processed_at: string | null;
  anon_text: string;
  extractions: { id: number; skill_name: string | null; raw_name: string; evidence_text: string; confidence: number; match_method: string }[];
  matches: MatchResult[];
};

export default function CVDetail() {
  const { id } = useParams<{ id: string }>();
  const cv = useApi<Detail>(`/admin/cvs/${id}/`);
  const d = cv.data;
  const [dlError, setDlError] = useState("");

  async function reprocess() {
    await api(`/admin/cvs/${id}/reprocess/`, { method: "POST" });
    cv.reload();
  }

  if (!d) return cv.error ? <Alert>{cv.error}</Alert> : null;

  return (
    <>
      <PageTitle title={`CV #${d.id} · ${d.participant_code}`}>
        <Button
          variant="secondary"
          title="Contains personal data. Every download is recorded in the audit log."
          onClick={() =>
            confirm("The original CV contains the participant's name and contact details. This download will be recorded in the audit log. Continue?") &&
            download(`/admin/cvs/${d.id}/original/`, `cv-${d.participant_code}-${d.id}.${d.original_ext}`).catch((e) => setDlError((e as Error).message))
          }
        >
          ⬇ Original CV
        </Button>
        <Button variant="secondary" onClick={reprocess}>
          Re-run pipeline
        </Button>
      </PageTitle>
      <div className="flex flex-wrap gap-2 text-sm">
        <Badge tone={d.status === "done" ? "green" : d.status === "error" ? "red" : "amber"}>{d.status}</Badge>
        <Badge>group {d.group}</Badge>
        <Badge>lang {d.language || "?"}</Badge>
        {d.used_ocr && <Badge>OCR used</Badge>}
        <Badge>model {d.model_version || "—"}</Badge>
        <Badge>prompt {d.prompt_hash.slice(0, 10) || "—"}</Badge>
        <Badge>processed {fmtDate(d.processed_at)}</Badge>
      </div>
      {d.error && <Alert>{d.error}</Alert>}
      {dlError && <Alert>{dlError}</Alert>}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <h2 className="mb-1 font-semibold">Anonymised text (what the AI saw)</h2>
          <p className="mb-3 text-xs text-muted">
            Removed:{" "}
            {Object.entries(d.anonymisation_log)
              .map(([k, v]) => `${k} ×${v}`)
              .join(", ") || "nothing"}
          </p>
          <div className="cv-text max-h-[36rem] overflow-y-auto rounded bg-canvas p-3 text-sm">{d.anon_text}</div>
        </Card>
        <div className="space-y-6">
          {d.matches.map((m) => (
            <Card key={m.job}>
              <div className="flex items-center gap-2">
                <h2 className="font-semibold">{m.job_title_en}</h2>
                <span className="ms-auto text-2xl font-semibold text-brand">{m.score}%</span>
              </div>
              <p className="mt-2 text-sm">
                <b>Priorities:</b> {m.priority_skills.map((s) => s.name_en).join(", ") || "—"}
              </p>
              <p className="text-sm text-muted">
                <b>Missing:</b> {m.missing_skills.map((s) => `${s.name_en} (w${s.weight})`).join(", ") || "—"}
              </p>
            </Card>
          ))}
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-line bg-canvas">
                <tr>
                  {["Skill (taxonomy)", "Model said", "Method", "Conf.", "Evidence"].map((h) => (
                    <th key={h} className={th}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {d.extractions.map((e) => (
                  <tr key={e.id}>
                    <td className={td}>{e.skill_name ?? <Badge tone="red">unmatched</Badge>}</td>
                    <td className={td}>{e.raw_name}</td>
                    <td className={td}>
                      <Badge>{e.match_method}</Badge>
                    </td>
                    <td className={td}>{e.confidence.toFixed(2)}</td>
                    <td className={`${td} text-xs text-muted`} style={{ unicodeBidi: "plaintext" }}>
                      {e.evidence_text}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      </div>
    </>
  );
}
