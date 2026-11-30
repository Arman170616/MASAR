"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert, Badge, Button, Card, Field, inputCls } from "@/components/ui";
import { api } from "@/lib/api";
import { fmtDate, PageTitle, td, th, useApi } from "@/lib/admin";

type CV = {
  id: number;
  participant_code: string;
  group: string;
  language: string;
  status: string;
  current_step: string;
  error: string;
  used_ocr: boolean;
  model_version: string;
  uploaded_at: string;
  processed_at: string | null;
};
type Batch = { id: number; group: string; status: string; total: number; done: number; failed: number; started_at: string; finished_at: string | null };

const tone = (s: string) => (s === "done" ? "green" : s === "error" ? "red" : "amber") as "green" | "red" | "amber";

export default function CVs() {
  const [status, setStatus] = useState("");
  const cvs = useApi<CV[]>(`/admin/cvs/${status ? `?status=${status}` : ""}`);
  const batches = useApi<Batch[]>("/admin/batches/");
  const [group, setGroup] = useState("A");
  const [mode, setMode] = useState("pending");
  const [msg, setMsg] = useState("");

  const running = batches.data?.some((b) => b.status === "running") || cvs.data?.some((c) => ["queued", "processing"].includes(c.status));
  const { reload: reloadBatches } = batches;
  const { reload: reloadCvs } = cvs;
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      reloadBatches();
      reloadCvs();
    }, 3000);
    return () => clearInterval(id);
  }, [running, reloadBatches, reloadCvs]);

  async function startBatch() {
    try {
      await api("/admin/batches/", { body: { group, mode } });
      setMsg("");
      batches.reload();
      cvs.reload();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <>
      <PageTitle title="CVs & batch processing" />
      {(cvs.error || msg) && <Alert>{cvs.error || msg}</Alert>}

      <Card className="space-y-3">
        <h2 className="font-semibold">Run a batch</h2>
        <p className="text-sm text-muted">Runs the full pipeline for the latest CV of every participant in a group. CVs are processed three at a time.</p>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Group">
            <select className={inputCls} value={group} onChange={(e) => setGroup(e.target.value)}>
              <option value="A">A</option>
              <option value="B">B</option>
              <option value="">Both</option>
            </select>
          </Field>
          <Field label="Which CVs">
            <select className={inputCls} value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="pending">Not yet processed or failed</option>
              <option value="all">All (re-run everything)</option>
            </select>
          </Field>
          <Button onClick={startBatch}>Start batch</Button>
        </div>
        {batches.data?.slice(0, 5).map((b) => {
          const pct = b.total ? Math.round(((b.done + b.failed) / b.total) * 100) : 0;
          return (
            <div key={b.id} className="space-y-1 rounded-lg border border-line p-3 text-sm">
              <div className="flex items-center gap-2">
                <span className="font-medium">Batch #{b.id}</span>
                <span className="text-muted">group {b.group || "A+B"}</span>
                <Badge tone={b.status === "done" ? "green" : "amber"}>{b.status}</Badge>
                <span className="ms-auto text-muted">
                  {b.done} done · {b.failed} failed · {b.total} total
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded bg-slate-200">
                <div className="h-full bg-brand transition-all" style={{ width: `${pct}%` }} />
              </div>
              <div className="text-xs text-muted">
                started {fmtDate(b.started_at)} {b.finished_at && `· finished ${fmtDate(b.finished_at)}`}
              </div>
            </div>
          );
        })}
      </Card>

      <Card className="overflow-x-auto p-0">
        <div className="flex items-center gap-2 p-3">
          {["", "done", "queued", "processing", "error"].map((s) => (
            <Button key={s} variant={status === s ? "primary" : "secondary"} className="px-3 py-1" onClick={() => setStatus(s)}>
              {s || "All"}
            </Button>
          ))}
        </div>
        <table className="w-full text-sm">
          <thead className="border-y border-line bg-canvas">
            <tr>
              {["#", "Participant", "Group", "Status", "Lang", "Model", "Uploaded", ""].map((h) => (
                <th key={h} className={th}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {cvs.data?.map((c) => (
              <tr key={c.id}>
                <td className={td}>{c.id}</td>
                <td className={`${td} font-mono`}>{c.participant_code}</td>
                <td className={td}>{c.group}</td>
                <td className={td}>
                  <Badge tone={tone(c.status)}>
                    {c.status}
                    {c.current_step && ` · ${c.current_step}`}
                  </Badge>
                  {c.error && <div className="mt-1 max-w-xs truncate text-xs text-red-700" title={c.error}>{c.error}</div>}
                </td>
                <td className={td}>
                  {c.language || "—"} {c.used_ocr && <Badge>OCR</Badge>}
                </td>
                <td className={`${td} font-mono text-xs`}>{c.model_version || "—"}</td>
                <td className={td}>{fmtDate(c.uploaded_at)}</td>
                <td className={td}>
                  <Link href={`/admin/cvs/${c.id}`} className="text-brand hover:underline">
                    Details
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
