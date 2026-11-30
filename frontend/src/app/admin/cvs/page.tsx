"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert, Badge, Button, Card, Field, inputCls } from "@/components/ui";
import { api } from "@/lib/api";
import { fmtDate, PageTitle, td, th, useApi, useTr } from "@/lib/admin";
import { useI18n } from "@/lib/i18n";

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
  const tr = useTr();
  const { lang } = useI18n();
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
      <PageTitle title={tr("CVs & batch processing")} />
      {(cvs.error || msg) && <Alert>{cvs.error || msg}</Alert>}

      <Card className="space-y-3">
        <h2 className="font-semibold">{tr("Run a batch")}</h2>
        <p className="text-sm text-muted">{tr("Runs the full pipeline for the latest CV of every participant in a group. CVs are processed three at a time.")}</p>
        <div className="flex flex-wrap items-end gap-3">
          <Field label={tr("Group")}>
            <select className={inputCls} value={group} onChange={(e) => setGroup(e.target.value)}>
              <option value="A">A</option>
              <option value="B">B</option>
              <option value="">{tr("Both")}</option>
            </select>
          </Field>
          <Field label={tr("Which CVs")}>
            <select className={inputCls} value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="pending">{tr("Not yet processed or failed")}</option>
              <option value="all">{tr("All (re-run everything)")}</option>
            </select>
          </Field>
          <Button onClick={startBatch}>{tr("Start batch")}</Button>
        </div>
        {batches.data?.slice(0, 5).map((b) => {
          const pct = b.total ? Math.round(((b.done + b.failed) / b.total) * 100) : 0;
          return (
            <div key={b.id} className="space-y-1 rounded-lg border border-line p-3 text-sm">
              <div className="flex items-center gap-2">
                <span className="font-medium">{tr("Batch #{id}", { id: b.id })}</span>
                <span className="text-muted">{tr("group {g}", { g: b.group || "A+B" })}</span>
                <Badge tone={b.status === "done" ? "green" : "amber"}>{tr(b.status)}</Badge>
                <span className="ms-auto text-muted">{tr("{done} done · {failed} failed · {total} total", { done: b.done, failed: b.failed, total: b.total })}</span>
              </div>
              <div className="h-2 overflow-hidden rounded bg-slate-200">
                <div className="h-full bg-brand transition-all" style={{ width: `${pct}%` }} />
              </div>
              <div className="text-xs text-muted">
                {tr("started {date}", { date: fmtDate(b.started_at, lang) })}
                {b.finished_at && ` · ${tr("finished {date}", { date: fmtDate(b.finished_at, lang) })}`}
              </div>
            </div>
          );
        })}
      </Card>

      <Card className="overflow-x-auto p-0">
        <div className="flex items-center gap-2 p-3">
          {["", "done", "queued", "processing", "error"].map((s) => (
            <Button key={s} variant={status === s ? "primary" : "secondary"} className="px-3 py-1" onClick={() => setStatus(s)}>
              {tr(s || "All")}
            </Button>
          ))}
        </div>
        <table className="w-full text-sm">
          <thead className="border-y border-line bg-canvas">
            <tr>
              {["#", "Participant", "Group", "Status", "Language", "Model", "Uploaded", ""].map((h) => (
                <th key={h} className={th}>
                  {h && tr(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {cvs.data?.map((c) => (
              <tr key={c.id}>
                <td className={td}>{c.id}</td>
                <td className={`${td} font-mono`} dir="ltr">
                  {c.participant_code}
                </td>
                <td className={td}>{c.group}</td>
                <td className={td}>
                  <Badge tone={tone(c.status)}>
                    {tr(c.status)}
                    {c.current_step && ` · ${tr(c.current_step)}`}
                  </Badge>
                  {c.error && (
                    <div className="mt-1 max-w-xs truncate text-xs text-red-700" title={c.error} dir="ltr">
                      {c.error}
                    </div>
                  )}
                </td>
                <td className={td}>
                  {c.language ? tr(`lang_${c.language}`) : "—"} {c.used_ocr && <Badge>OCR</Badge>}
                </td>
                <td className={`${td} font-mono text-xs`} dir="ltr">
                  {c.model_version || "—"}
                </td>
                <td className={td}>{fmtDate(c.uploaded_at, lang)}</td>
                <td className={td}>
                  <Link href={`/admin/cvs/${c.id}`} className="text-brand hover:underline">
                    {tr("Details")}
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
