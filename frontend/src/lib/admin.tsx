"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import { useI18n, type Lang } from "./i18n";
import { AR } from "./admin-ar";

/** Load JSON from the API and expose a reload function. */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const reload = useCallback(async () => {
    if (!path) return;
    try {
      setData(await api<T>(path));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [path]);
  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    api<T>(path)
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setError("");
      })
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [path]);
  return { data, error, reload, setData };
}

/** English labels for internal codes (statuses, methods, audit actions). */
const EN: Record<string, string> = {
  lang_en: "English",
  lang_ar: "Arabic",
  lang_mixed: "Mixed",
  lang_unknown: "Unknown",
  method_llm_id: "AI taxonomy ID",
  method_exact: "Exact name",
  method_synonym: "Synonym",
  method_fuzzy: "Fuzzy match",
  method_none: "No match",
  method_admin: "Admin",
  extract_text: "reading text",
  anonymise: "anonymising",
  extract_skills: "extracting skills",
  normalise: "matching skills",
  match: "comparing with jobs",
  email: "email",
  url: "link",
  phone: "phone",
  id_number: "ID number",
  date_of_birth: "date of birth",
  address: "address",
  name_label: "name",
  name_header: "name (header)",
  name_pattern: "name (pattern)",
  name_list: "name (list)",
  personal_attribute: "personal detail",
  "action_auth.login": "Sign-in",
  "action_cv.view": "CV viewed",
  "action_cv.reprocess": "CV re-run",
  "action_cv.download_original": "Original CV downloaded",
  action_export: "Data export",
  "action_batch.start": "Batch started",
  "action_participant.create": "Participant created",
  "action_participant.bulk_create": "Invite codes created",
  "action_participant.update": "Participant edited",
  "action_participant.delete": "Participant deleted",
  "action_participant.set_release": "Release date set",
  "action_skill.create": "Skill added",
  "action_skill.update": "Skill edited",
  "action_skill.delete": "Skill deleted",
  "action_job_profile.create": "Job profile added",
  "action_job_profile.update": "Job profile edited",
  "action_job_profile.delete": "Job profile deleted",
  "action_unmatched.resolve": "Unmatched skill resolved",
  "action_expert.create": "Expert added",
  "action_expert.update": "Expert edited",
  "action_expert.delete": "Expert deleted",
  "action_expert.view": "Expert opened CV",
  "action_expert.submit": "Expert rating submitted",
  "action_assignment.create": "CVs assigned",
  "action_assignment.delete": "Assignment removed",
  "action_study.freeze": "Study frozen",
  "action_study.unfreeze": "Study unfrozen",
  "action_study.update": "Study settings changed",
  "action_study.data_deleted": "Study data deleted",
};

/**
 * Admin translation: tr("English text", {var: value}). English text is the key;
 * Arabic comes from admin-ar.ts. Missing keys fall back to English.
 */
export function useTr() {
  const { lang } = useI18n();
  return useCallback(
    (s: string, vars?: Record<string, string | number>) => {
      let out = lang === "ar" ? (AR[s] ?? EN[s] ?? s) : (EN[s] ?? s);
      if (vars) for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v));
      return out;
    },
    [lang],
  );
}

export function fmtDate(s: string | null | undefined, lang: Lang = "en") {
  if (!s) return "—";
  const locale = lang === "ar" ? "ar-OM-u-nu-latn" : "en-GB";
  return new Date(s).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <div className="ms-auto flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export const th = "px-3 py-2 text-start text-xs font-semibold uppercase tracking-wide text-muted";
export const td = "px-3 py-2 align-top";
