"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Badge, Button, Card, cx, Field, inputCls, RequireRole, ScoreRing, Spinner, TopBar } from "@/components/ui";
import { api, download, type Job, type MatchResult, type SkillRef } from "@/lib/api";
import { pick, useI18n } from "@/lib/i18n";

type Me = {
  code: string;
  group: "A" | "B";
  consent_at: string | null;
  preferred_language: "ar" | "en";
  target_jobs: Job[];
  cv: { id: number; status: "uploaded" | "queued" | "processing" | "done" | "error"; step: string } | null;
  report_released: boolean;
  report_release_at: string | null;
};

type Report =
  | { available: true; code: string; matches: MatchResult[] }
  | { available: false; reason: "processing" | "no_cv" | "locked" | "error"; release_at?: string | null };

export default function ParticipantPage() {
  return (
    <RequireRole role="participant">
      <ParticipantFlow />
    </RequireRole>
  );
}

function ParticipantFlow() {
  const { t } = useI18n();
  const [me, setMe] = useState<Me | null>(null);
  const [editJobs, setEditJobs] = useState(false);
  const [newUpload, setNewUpload] = useState(false);

  const load = useCallback(async () => setMe(await api<Me>("/p/me/")), []);
  useEffect(() => {
    api<Me>("/p/me/").then(setMe);
  }, []);

  // Poll while the CV is being analysed
  const busy = me?.cv && ["uploaded", "queued", "processing"].includes(me.cv.status);
  useEffect(() => {
    if (!busy) return;
    const id = setInterval(load, 2500);
    return () => clearInterval(id);
  }, [busy, load]);

  if (!me) return <Loading />;

  let step: 0 | 1 | 2 | 3;
  if (!me.consent_at) step = 0;
  else if (!me.target_jobs.length || editJobs) step = 1;
  else if (!me.cv || newUpload || me.cv.status === "error") step = 2;
  else step = 3;

  const steps = [t.stepConsent, t.stepJobs, t.stepUpload, t.stepReport];

  return (
    <>
      <TopBar>
        <span className="me-2 font-mono text-xs text-muted" dir="ltr">
          {me.code}
        </span>
      </TopBar>
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        <ol className="flex items-center gap-2 text-sm">
          {steps.map((s, i) => (
            <li key={s} className="flex flex-1 items-center gap-2">
              <span
                className={cx(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  i < step ? "bg-brand text-white" : i === step ? "border-2 border-brand text-brand" : "bg-slate-200 text-slate-500",
                )}
              >
                {i < step ? "✓" : i + 1}
              </span>
              <span className={cx("hidden sm:inline", i === step ? "font-semibold" : "text-muted")}>{s}</span>
              {i < steps.length - 1 && <span className="h-px flex-1 bg-line" />}
            </li>
          ))}
        </ol>

        {step === 0 && <ConsentStep onDone={load} />}
        {step === 1 && (
          <JobsStep
            initial={me.target_jobs.map((j) => j.id)}
            onDone={async () => {
              setEditJobs(false);
              await load();
            }}
          />
        )}
        {step === 2 && (
          <UploadStep
            error={me.cv?.status === "error"}
            jobs={me.target_jobs}
            onChangeJobs={() => setEditJobs(true)}
            onDone={async () => {
              setNewUpload(false);
              await load();
            }}
          />
        )}
        {step === 3 && me.cv && busy && <Processing step={me.cv.step} />}
        {step === 3 && me.cv?.status === "done" && <ReportStep me={me} onNewCv={() => setNewUpload(true)} />}
      </main>
    </>
  );
}

function Loading() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-screen items-center justify-center gap-2 text-muted">
      <Spinner /> {t.loading}
    </div>
  );
}

function ConsentStep({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const [agree, setAgree] = useState(false);
  const [gender, setGender] = useState("");
  const [field, setField] = useState("");
  const [qualification, setQualification] = useState("");
  const [error, setError] = useState("");

  async function submit() {
    try {
      await api("/p/consent/", { body: { agree, gender, field, qualification } });
      onDone();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Card className="space-y-5">
      <h1 className="text-2xl font-semibold">{t.consentTitle}</h1>
      <div className="space-y-3 leading-relaxed text-ink">
        {t.consentBody.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={`${t.gender} (${t.optional})`}>
          <select className={inputCls} value={gender} onChange={(e) => setGender(e.target.value)}>
            <option value="">—</option>
            <option value="male">{t.genderMale}</option>
            <option value="female">{t.genderFemale}</option>
            <option value="undisclosed">{t.genderNone}</option>
          </select>
        </Field>
        <Field label={`${t.field} (${t.optional})`}>
          <input className={inputCls} value={field} onChange={(e) => setField(e.target.value)} />
        </Field>
        <Field label={`${t.qualification} (${t.optional})`}>
          <select className={inputCls} value={qualification} onChange={(e) => setQualification(e.target.value)}>
            <option value="">—</option>
            <option value="school">{t.qualSchool}</option>
            <option value="diploma">{t.qualDiploma}</option>
            <option value="bachelor">{t.qualBachelor}</option>
            <option value="master_plus">{t.qualMaster}</option>
          </select>
        </Field>
      </div>
      <label className="flex items-start gap-3 rounded-lg border border-line bg-canvas p-3">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--color-brand)]" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        <span className="font-medium">{t.consentAgree}</span>
      </label>
      {error && <Alert>{error}</Alert>}
      <Button disabled={!agree} onClick={submit}>
        {t.continue}
      </Button>
    </Card>
  );
}

function JobsStep({ initial, onDone }: { initial: number[]; onDone: () => void }) {
  const { t, lang } = useI18n();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selected, setSelected] = useState<number[]>(initial);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api<Job[]>("/p/jobs/").then(setJobs);
  }, []);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return jobs.filter((j) => !s || j.title_en.toLowerCase().includes(s) || j.title_ar.includes(s) || j.sector.toLowerCase().includes(s));
  }, [jobs, q]);

  function toggle(id: number) {
    setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length < 2 ? [...cur, id] : [cur[1], id]));
  }

  async function submit() {
    try {
      await api("/p/target-jobs/", { body: { job_ids: selected } });
      onDone();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Card className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">{t.jobsTitle}</h1>
        <p className="text-muted">{t.jobsHelp}</p>
      </div>
      <input className={inputCls} placeholder={t.searchJobs} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="grid max-h-[26rem] gap-2 overflow-y-auto sm:grid-cols-2">
        {filtered.map((j) => {
          const on = selected.includes(j.id);
          return (
            <button
              key={j.id}
              type="button"
              onClick={() => toggle(j.id)}
              className={cx(
                "rounded-lg border p-3 text-start transition-colors",
                on ? "border-brand bg-brand-soft" : "border-line bg-white hover:border-brand/50",
              )}
            >
              <div className="font-medium">{pick(lang, j.title_en, j.title_ar)}</div>
              <div className="text-xs text-muted">{j.sector}</div>
            </button>
          );
        })}
      </div>
      {error && <Alert>{error}</Alert>}
      <div className="flex items-center gap-3">
        <Button disabled={!selected.length} onClick={submit}>
          {t.continue}
        </Button>
        <span className="text-sm text-muted">
          {selected.length}/2 {t.jobsSelected}
        </span>
      </div>
    </Card>
  );
}

function UploadStep({ error, jobs, onDone, onChangeJobs }: { error: boolean; jobs: Job[]; onDone: () => void; onChangeJobs: () => void }) {
  const { t, lang } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function submit() {
    if (!file) return;
    setBusy(true);
    setMsg("");
    const form = new FormData();
    form.append("file", file);
    try {
      await api("/p/cv/", { form });
      onDone();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">{t.uploadTitle}</h1>
        <p className="text-muted">{t.uploadHelp}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted">{t.stepJobs}:</span>
        {jobs.map((j) => (
          <Badge key={j.id} tone="brand">
            {pick(lang, j.title_en, j.title_ar)}
          </Badge>
        ))}
        <Button variant="ghost" className="px-2 py-1 text-xs" onClick={onChangeJobs}>
          ✎
        </Button>
      </div>
      {error && <Alert>{t.cvError}</Alert>}
      <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line bg-canvas px-4 py-10 text-center hover:border-brand/60">
        <span className="text-3xl">📄</span>
        <span className="font-medium">{file ? file.name : t.chooseFile}</span>
        <input
          type="file"
          className="hidden"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </label>
      {msg && <Alert>{msg}</Alert>}
      <Button disabled={!file || busy} onClick={submit}>
        {busy && <Spinner />} {busy ? t.uploading : t.upload}
      </Button>
    </Card>
  );
}

function Processing({ step }: { step: string }) {
  const { t } = useI18n();
  const order = ["extract_text", "anonymise", "extract_skills", "normalise", "match"];
  const current = order.indexOf(step);
  return (
    <Card className="space-y-4">
      <p className="flex items-center gap-2 font-medium">
        <Spinner /> {t.processing}
      </p>
      <ul className="space-y-2 text-sm">
        {order.map((s, i) => (
          <li key={s} className={cx("flex items-center gap-2", i < current ? "text-brand" : i === current ? "font-semibold" : "text-muted")}>
            <span className="w-4">{i < current ? "✓" : i === current ? "•" : ""}</span>
            {t.stepNames[s]}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function ReportStep({ me, onNewCv }: { me: Me; onNewCv: () => void }) {
  const { t, lang } = useI18n();
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Report>("/p/report/").then(setReport);
  }, [me.cv?.id]);

  if (!report) return <Loading />;

  if (!report.available) {
    const date = report.release_at
      ? new Date(report.release_at).toLocaleDateString(lang === "ar" ? "ar-OM" : "en-GB", { dateStyle: "long" })
      : null;
    return (
      <Card className="space-y-2 py-10 text-center">
        <div className="text-4xl">🗓️</div>
        <p className="text-lg font-medium">{date ? `${t.reportLocked} ${date}` : t.reportLockedNoDate}</p>
      </Card>
    );
  }

  const name = (s: SkillRef) => pick(lang, s.name_en, s.name_ar);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{t.reportTitle}</h1>
        <div className="ms-auto flex gap-2">
          <Button variant="secondary" onClick={onNewCv}>
            {t.replaceCv}
          </Button>
          <Button
            onClick={() =>
              download(`/p/report.pdf?lang=${lang}`, `masar-report-${me.code}.pdf`).catch((e) => setError((e as Error).message))
            }
          >
            ⬇ {t.downloadPdf}
          </Button>
        </div>
      </div>
      {error && <Alert>{error}</Alert>}
      {report.matches.map((m) => (
        <Card key={m.job} className="space-y-5">
          <div className="flex items-center gap-4">
            <ScoreRing score={m.score} />
            <div>
              <div className="text-sm text-muted">{t.matchScore}</div>
              <h2 className="text-xl font-semibold">{pick(lang, m.job_title_en, m.job_title_ar)}</h2>
            </div>
          </div>

          <section className="rounded-lg bg-brand-soft p-4">
            <h3 className="mb-2 font-semibold text-brand-dark">{t.priorities}</h3>
            {m.priority_skills.length ? (
              <ol className="space-y-1">
                {m.priority_skills.map((s, i) => (
                  <li key={s.id} className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">{i + 1}</span>
                    <span className="font-medium">{name(s)}</span>
                    <Badge tone={s.weight === 3 ? "amber" : "slate"}>{t.weight[s.weight]}</Badge>
                  </li>
                ))}
              </ol>
            ) : (
              <p>{t.none}</p>
            )}
          </section>

          <div className="grid gap-5 sm:grid-cols-2">
            <SkillList title={t.found} skills={m.found_skills} name={name} tone="green" />
            <SkillList title={t.missing} skills={m.missing_skills} name={name} tone="slate" />
          </div>
        </Card>
      ))}
      <p className="text-xs text-muted">{t.reportNote}</p>
    </div>
  );
}

function SkillList({ title, skills, name, tone }: { title: string; skills: SkillRef[]; name: (s: SkillRef) => string; tone: "green" | "slate" }) {
  const { t } = useI18n();
  return (
    <section>
      <h3 className="mb-2 font-semibold">{title}</h3>
      {skills.length ? (
        <ul className="flex flex-wrap gap-2">
          {skills.map((s) => (
            <li key={s.id}>
              <Badge tone={tone}>
                {tone === "green" ? "✓ " : ""}
                {name(s)} · {t.weight[s.weight]}
              </Badge>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">{t.none}</p>
      )}
    </section>
  );
}
