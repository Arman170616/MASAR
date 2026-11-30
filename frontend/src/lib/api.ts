// Small client for the Django REST API (proxied at /api by next.config.ts).

const TOKEN_KEY = "masar_token";
const ROLE_KEY = "masar_role";

export type Role = "admin" | "expert" | "participant";

export class ApiError extends Error {
  status: number;
  data: unknown;
  constructor(status: number, data: unknown) {
    const detail =
      data && typeof data === "object" && "detail" in data
        ? String((data as { detail: unknown }).detail)
        : data && typeof data === "object"
          ? Object.entries(data as Record<string, unknown>)
              .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(" ") : String(v)}`)
              .join("; ")
          : `Request failed (${status})`;
    super(detail);
    this.status = status;
    this.data = data;
  }
}

export const session = {
  token: () => (typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY)),
  role: () => (typeof window === "undefined" ? null : (localStorage.getItem(ROLE_KEY) as Role | null)),
  set(token: string, role: Role) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(ROLE_KEY, role);
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
  },
};

type Options = { method?: string; body?: unknown; form?: FormData };

export async function api<T = unknown>(path: string, opts: Options = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const token = session.token();
  if (token) headers.Authorization = `Token ${token}`;
  let body: BodyInit | undefined;
  if (opts.form) body = opts.form;
  else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }
  const res = await fetch(`/api${path}`, { method: opts.method ?? (body ? "POST" : "GET"), headers, body });
  if (res.status === 401 && token) {
    session.clear();
    if (typeof window !== "undefined") window.location.href = "/";
  }
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { detail: text.slice(0, 200) };
  }
  if (!res.ok) throw new ApiError(res.status, data);
  return data as T;
}

/** Download a file (PDF/CSV) that needs the auth header. */
export async function download(path: string, filename: string) {
  const res = await fetch(`/api${path}`, { headers: { Authorization: `Token ${session.token()}` } });
  if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => null));
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function logout() {
  try {
    await api("/auth/logout/", { method: "POST" });
  } catch {
    /* token may already be invalid */
  }
  session.clear();
  window.location.href = "/";
}

// ---- Shared types ----
export type Job = { id: number; title_en: string; title_ar: string; sector: string };
export type SkillRef = { id: number; name_en: string; name_ar: string; weight: number };
export type MatchResult = {
  job: number;
  job_title_en: string;
  job_title_ar: string;
  score: number;
  found_skills: SkillRef[];
  missing_skills: SkillRef[];
  priority_skills: SkillRef[];
};
export type Skill = { id: number; name_en: string; name_ar: string; synonyms: string[]; category: string };
