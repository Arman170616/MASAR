"use client";

import { Card } from "@/components/ui";
import { fmtDate, PageTitle, td, th, useApi, useTr } from "@/lib/admin";
import { useI18n } from "@/lib/i18n";

type Entry = { id: number; username: string; action: string; target: string; details: Record<string, unknown>; timestamp: string };

export default function Audit() {
  const tr = useTr();
  const { lang } = useI18n();
  const log = useApi<Entry[]>("/admin/audit/");
  return (
    <>
      <PageTitle title={tr("Audit log")} />
      <p className="text-sm text-muted">{tr("Every admin action, export, sign-in and expert submission. Entries cannot be edited.")}</p>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="border-b border-line bg-canvas">
            <tr>
              {["When", "User", "Action", "Target", "Details"].map((h) => (
                <th key={h} className={th}>
                  {tr(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {log.data?.map((e) => (
              <tr key={e.id}>
                <td className={`${td} whitespace-nowrap`}>{fmtDate(e.timestamp, lang)}</td>
                <td className={td} dir="ltr">
                  {e.username || "—"}
                </td>
                <td className={td}>
                  {tr(`action_${e.action}`) !== `action_${e.action}` ? tr(`action_${e.action}`) : e.action}
                  <div className="font-mono text-[10px] text-muted" dir="ltr">
                    {e.action}
                  </div>
                </td>
                <td className={`${td} font-mono text-xs`} dir="ltr">
                  {e.target}
                </td>
                <td className={`${td} max-w-md truncate font-mono text-xs text-muted`} dir="ltr" title={JSON.stringify(e.details)}>
                  {Object.keys(e.details).length ? JSON.stringify(e.details) : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
