"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./api";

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

export function fmtDate(s: string | null | undefined) {
  return s ? new Date(s).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "—";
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
