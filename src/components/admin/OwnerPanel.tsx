import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Clock3, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { AdminTeamPanel } from "@/components/admin/AdminTeamPanel";
import { listOwnerAuditLog, type TeamRole } from "@/lib/admin-auth.functions";

type AuditRows = Awaited<ReturnType<ReturnType<typeof listOwnerAuditLog>>>;

export function OwnerPanel() {
  const loadHistory = useServerFn(listOwnerAuditLog);
  const [rows, setRows] = useState<AuditRows>([]);
  useEffect(() => { void loadHistory().then(setRows).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Activity history couldn't be loaded.")); }, [loadHistory]);
  return <section className="space-y-10" aria-label="Owner controls">
    <div className="flex items-center gap-3 border-b border-border pb-6"><ShieldCheck className="size-6 text-kinu-gold" /><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-kinu-gold">Account security</p><p className="mt-1 text-sm text-muted-foreground">Authenticator verification is required for owner controls.</p></div></div>
    <AdminTeamPanel role={"super_admin" satisfies TeamRole} />
    <div><div className="flex items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-kinu-gold">Protected history</p><h2 className="kinu-display mt-2 text-4xl">Activity.</h2></div><Clock3 className="size-5 text-muted-foreground" /></div><div className="mt-5 divide-y divide-border border-y border-border">{rows.map((row) => <article key={row.id} className="grid gap-2 py-4 sm:grid-cols-[1fr_auto]"><div><p className="text-sm font-semibold">{row.action}</p><p className="mt-1 text-xs text-muted-foreground">{row.target_type ?? "Account"}{row.target_id ? ` · ${row.target_id}` : ""}</p></div><time className="text-xs text-muted-foreground">{new Date(row.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</time></article>)}{rows.length === 0 && <p className="py-8 text-sm text-muted-foreground">No activity has been recorded yet.</p>}</div></div>
  </section>;
}