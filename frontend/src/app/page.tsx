"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert, Button, Card, Field, inputCls, Logo, Spinner, TopBar } from "@/components/ui";
import { api, session, type Role } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

const HOME: Record<Role, string> = { participant: "/p", admin: "/admin", expert: "/expert" };

export default function Home() {
  const { t } = useI18n();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const role = session.role();
    if (session.token() && role) window.location.href = HOME[role];
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await api<{ token: string; role: Role }>("/auth/participant-login/", { body: { code } });
      session.set(r.token, r.role);
      window.location.href = "/p";
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <TopBar />
      <main className="mx-auto grid max-w-5xl gap-10 px-4 py-16 md:grid-cols-2 md:items-center">
        <section className="space-y-4">
          <div className="text-brand">
            <Logo />
          </div>
          <h1 className="text-4xl font-bold leading-tight">{t.appName}</h1>
          <p className="text-lg text-muted">{t.tagline}</p>
        </section>
        <Card className="p-6">
          <form onSubmit={submit} className="space-y-4">
            <Field label={t.inviteCode} hint={t.inviteHelp}>
              <input
                className={`${inputCls} text-center font-mono text-lg tracking-widest uppercase`}
                dir="ltr"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="MS-XXXXXX"
                autoComplete="off"
                required
              />
            </Field>
            {error && <Alert>{error}</Alert>}
            <Button className="w-full" disabled={busy || code.length < 4}>
              {busy && <Spinner />} {t.signIn}
            </Button>
          </form>
          <p className="mt-5 text-center text-sm">
            <Link href="/staff" className="text-brand hover:underline">
              {t.staffLogin}
            </Link>
          </p>
        </Card>
      </main>
    </>
  );
}
