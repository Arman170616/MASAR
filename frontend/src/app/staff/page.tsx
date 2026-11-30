"use client";

import { useState } from "react";
import { Alert, Button, Card, Field, inputCls, Spinner, TopBar } from "@/components/ui";
import { api, session, type Role } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

export default function StaffLogin() {
  const { t } = useI18n();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await api<{ token: string; role: Role }>("/auth/staff-login/", { body: { username, password } });
      session.set(r.token, r.role);
      window.location.href = r.role === "admin" ? "/admin" : "/expert";
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <TopBar />
      <main className="mx-auto max-w-md px-4 py-16">
        <Card className="p-6">
          <form onSubmit={submit} className="space-y-4">
            <h1 className="text-xl font-semibold">{t.signIn}</h1>
            <Field label={t.username}>
              <input className={inputCls} dir="ltr" value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete="username" />
            </Field>
            <Field label={t.password}>
              <input className={inputCls} dir="ltr" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
            </Field>
            {error && <Alert>{error}</Alert>}
            <Button className="w-full" disabled={busy}>
              {busy && <Spinner />} {t.signIn}
            </Button>
          </form>
        </Card>
      </main>
    </>
  );
}
