"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Alert, Badge, Button, Card, cx, inputCls, RequireRole, Spinner, TopBar } from "@/components/ui";
import { api, type Skill } from "@/lib/api";
import { pick, useI18n } from "@/lib/i18n";

type Detail = {
  id: number;
  code: string;
  round: number;
  completed_at: string | null;
  anon_text: string;
  jobs: { id: number; title_en: string; title_ar: string; my_rating: number | null }[];
  my_skill_ids: number[];
  round1?: { expert: string; job_id: number; match_rating: number; skill_ids: number[] }[];
};

export default function ExpertRate() {
  return (
    <RequireRole role="expert">
      <Rate />
    </RequireRole>
  );
}

function Rate() {
  const { t, lang } = useI18n();
  const { id } = useParams<{ id: string }>();
  const [d, setD] = useState<Detail | null>(null);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const [ratings, setRatings] = useState<Record<number, number>>({});
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Detail>(`/expert/assignments/${id}/`).then((x) => {
      setD(x);
      setPicked(x.my_skill_ids);
      setRatings(Object.fromEntries(x.jobs.filter((j) => j.my_rating).map((j) => [j.id, j.my_rating as number])));
    });
    api<Skill[]>("/expert/skills/").then(setSkills);
  }, [id]);

  const byId = useMemo(() => new Map(skills.map((s) => [s.id, s])), [skills]);
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return skills
      .filter(
        (k) =>
          !picked.includes(k.id) &&
          (k.name_en.toLowerCase().includes(s) || k.name_ar.includes(s) || k.synonyms.some((x) => x.toLowerCase().includes(s))),
      )
      .slice(0, 12);
  }, [q, skills, picked]);

  if (!d) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-muted">
        <Spinner /> {t.loading}
      </div>
    );
  }

  const skillName = (sid: number) => {
    const s = byId.get(sid);
    return s ? pick(lang, s.name_en, s.name_ar) : `#${sid}`;
  };

  async function submit() {
    if (!d) return;
    if (d.jobs.some((j) => !ratings[j.id])) {
      setMsg({ kind: "error", text: t.rateAll });
      return;
    }
    setBusy(true);
    try {
      await api(`/expert/assignments/${d.id}/submit/`, {
        body: { skill_ids: picked, ratings: d.jobs.map((j) => ({ job_id: j.id, match_rating: ratings[j.id] })) },
      });
      setMsg({ kind: "success", text: t.submitted });
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <TopBar>
        <Link href="/expert" className="text-sm text-brand hover:underline">
          ← {t.expertTitle}
        </Link>
      </TopBar>
      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[1fr_26rem]">
        <Card className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
          <div className="mb-3 flex items-center gap-2">
            <h1 className="font-semibold">{t.cvText}</h1>
            <span className="font-mono text-sm text-muted" dir="ltr">
              {d.code}
            </span>
            <Badge tone={d.round === 2 ? "amber" : "slate"}>{d.round === 2 ? t.round2 : t.round1}</Badge>
          </div>
          <div className="cv-text text-sm leading-relaxed">{d.anon_text}</div>
        </Card>

        <div className="space-y-5">
          {d.round1 && (
            <Card className="space-y-2">
              <h2 className="font-semibold">{t.otherRatings}</h2>
              {d.jobs.map((j) => (
                <div key={j.id} className="text-sm">
                  <div className="font-medium">{pick(lang, j.title_en, j.title_ar)}</div>
                  {d.round1!
                    .filter((r) => r.job_id === j.id)
                    .map((r) => (
                      <div key={r.expert} className="text-muted">
                        {r.expert}: <b className="text-ink">{r.match_rating}</b>/5 · {r.skill_ids.map(skillName).join("، ")}
                      </div>
                    ))}
                </div>
              ))}
            </Card>
          )}

          <Card className="space-y-3">
            <h2 className="font-semibold">{t.skillsPresent}</h2>
            <p className="text-sm text-muted">{t.pickSkills}</p>
            <input className={inputCls} placeholder={t.searchSkills} value={q} onChange={(e) => setQ(e.target.value)} />
            {results.length > 0 && (
              <ul className="max-h-56 divide-y divide-line overflow-y-auto rounded-lg border border-line">
                {results.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      className="w-full px-3 py-2 text-start text-sm hover:bg-brand-soft"
                      onClick={() => {
                        setPicked((p) => [...p, s.id]);
                        setQ("");
                      }}
                    >
                      {pick(lang, s.name_en, s.name_ar)} <span className="text-xs text-muted">· {s.category}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div>
              <div className="mb-1 text-xs text-muted">
                {t.selected} ({picked.length})
              </div>
              <div className="flex flex-wrap gap-2">
                {picked.map((sid) => (
                  <button
                    key={sid}
                    onClick={() => setPicked((p) => p.filter((x) => x !== sid))}
                    className="rounded-full bg-brand-soft px-3 py-1 text-xs text-brand-dark hover:bg-red-50 hover:text-red-700"
                  >
                    {skillName(sid)} ✕
                  </button>
                ))}
              </div>
            </div>
          </Card>

          {d.jobs.map((j) => (
            <Card key={j.id} className="space-y-3">
              <div>
                <h2 className="font-semibold">{pick(lang, j.title_en, j.title_ar)}</h2>
                <p className="text-sm text-muted">{t.rateMatch}</p>
              </div>
              <div className="flex gap-2" dir="ltr">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => setRatings((r) => ({ ...r, [j.id]: n }))}
                    className={cx(
                      "h-11 flex-1 rounded-lg border text-lg font-semibold",
                      ratings[j.id] === n ? "border-brand bg-brand text-white" : "border-line bg-white hover:border-brand/50",
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted">{t.rateScale}</p>
            </Card>
          ))}

          {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
          <Button className="w-full" onClick={submit} disabled={busy}>
            {busy && <Spinner />} {t.submit}
          </Button>
        </div>
      </main>
    </>
  );
}
