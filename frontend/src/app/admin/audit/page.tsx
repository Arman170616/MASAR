"use client";

import { Card } from "@/components/ui";
import { fmtDate, PageTitle, td, th, useApi } from "@/lib/admin";

type Entry = { id: number; username: string; action: string; target: string; details: Record<string, unknown>; timestamp: string };

export default function Audit() {
  const log = useApi<Entry[]>("/admin/audit/");
  return (
    <>
      <PageTitle title="Audit log" />
      <p className="text-sm text-muted">Every admin action, export, sign-in and expert submission. Entries cannot be edited.</p>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="border-b border-line bg-canvas">
            <tr>
              {["When", "User", "Action", "Target", "Details"].map((h) => (
                <th key={h} className={th}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {log.data?.map((e) => (
              <tr key={e.id}>
                <td className={`${td} whitespace-nowrap`}>{fmtDate(e.timestamp)}</td>
                <td className={td}>{e.username || "—"}</td>
                <td className={`${td} font-mono text-xs`}>{e.action}</td>
                <td className={`${td} font-mono text-xs`}>{e.target}</td>
                <td className={`${td} max-w-md truncate font-mono text-xs text-muted`} title={JSON.stringify(e.details)}>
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
