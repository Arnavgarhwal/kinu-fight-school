import { useEffect, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { UserPlus, UserRound, UserX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { inviteTeamMember, listTeamMembers, STAFF_PERMISSIONS, updateTeamMemberState, type TeamRole } from "@/lib/admin-auth.functions";

const permissionNames: Record<(typeof STAFF_PERMISSIONS)[number], string> = {
  view_inquiries: "View inquiries", update_inquiries: "Update inquiry status", view_waivers: "View waivers",
  view_complaints: "View complaints", export_csv: "Export records", delete_inquiries: "Delete inquiries",
};
type TeamData = Awaited<ReturnType<ReturnType<typeof listTeamMembers>>>;

export function AdminTeamPanel({ role, onChanged }: { role: TeamRole; onChanged?: () => void }) {
  const load = useServerFn(listTeamMembers);
  const invite = useServerFn(inviteTeamMember);
  const updateState = useServerFn(updateTeamMemberState);
  const [team, setTeam] = useState<TeamData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [permissions, setPermissions] = useState<(typeof STAFF_PERMISSIONS)[number][]>([]);
  const allowAdminInvites = role === "super_admin";

  async function refresh() {
    try { setTeam(await load()); } catch (error) { toast.error(error instanceof Error ? error.message : "Team accounts couldn't be loaded."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void refresh(); }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const targetRole = String(form.get("role")) as "admin" | "staff";
    setSending(true);
    try {
      await invite({ data: { email: String(form.get("email") ?? ""), displayName: String(form.get("displayName") ?? ""), username: String(form.get("username") ?? ""), role: targetRole, permissions: targetRole === "staff" ? permissions : [] } });
      event.currentTarget.reset(); setPermissions([]); toast.success("A private setup invitation has been sent."); await refresh(); onChanged?.();
    } catch (error) { toast.error(error instanceof Error ? error.message : "The invitation couldn't be sent."); }
    finally { setSending(false); }
  }

  async function setDisabled(userId: string, disabled: boolean) {
    try { await updateState({ data: { userId, disabled } }); toast.success(disabled ? "Account disabled." : "Account re-enabled."); await refresh(); }
    catch (error) { toast.error(error instanceof Error ? error.message : "This account couldn't be updated."); }
  }

  return <section className="space-y-8" aria-labelledby="team-title">
    <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-kinu-gold">Private accounts</p><h2 id="team-title" className="kinu-display mt-2 text-4xl sm:text-5xl">Team.</h2></div>
    <form onSubmit={submit} className="grid gap-4 border-y border-border py-6 sm:grid-cols-2">
      <h3 className="text-sm font-semibold sm:col-span-2">Invite a team member</h3>
      <label className="grid gap-2 text-xs font-semibold text-muted-foreground">Display name<input required name="displayName" minLength={2} maxLength={80} className="h-11 rounded-sm border border-input bg-background px-3 text-sm text-foreground" /></label>
      <label className="grid gap-2 text-xs font-semibold text-muted-foreground">Username<input required name="username" minLength={3} maxLength={40} pattern="[a-zA-Z0-9._-]+" className="h-11 rounded-sm border border-input bg-background px-3 text-sm text-foreground" /></label>
      <label className="grid gap-2 text-xs font-semibold text-muted-foreground">Email<input required name="email" type="email" autoComplete="email" className="h-11 rounded-sm border border-input bg-background px-3 text-sm text-foreground" /></label>
      <label className="grid gap-2 text-xs font-semibold text-muted-foreground">Access level<select name="role" className="h-11 rounded-sm border border-input bg-background px-3 text-sm text-foreground"><option value="staff">Staff</option>{allowAdminInvites && <option value="admin">Admin</option>}</select></label>
      <fieldset className="grid gap-3 sm:col-span-2"><legend className="mb-2 text-xs font-bold uppercase tracking-[0.1em] text-kinu-gold">Staff permissions</legend><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{STAFF_PERMISSIONS.map((permission) => <label key={permission} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={permissions.includes(permission)} onChange={(event) => setPermissions((current) => event.target.checked ? [...current, permission] : current.filter((item) => item !== permission))} />{permissionNames[permission]}</label>)}</div></fieldset>
      <div className="sm:col-span-2"><Button type="submit" disabled={sending} className="rounded-sm"><UserPlus size={15} /> {sending ? "Sending…" : "Send setup invitation"}</Button><p className="mt-2 text-xs text-muted-foreground">The recipient creates a private password from a one-time email link.</p></div>
    </form>
    <div className="space-y-7">
      {loading ? <p className="py-8 text-sm text-muted-foreground">Loading team accounts…</p> : <>
        <div><h3 className="font-semibold">Active accounts</h3><div className="mt-3 divide-y divide-border border-y border-border">{team?.members.map((member) => <article key={member.userId} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="flex min-w-0 items-center gap-3"><UserRound size={18} className="shrink-0 text-kinu-gold" /><div className="min-w-0"><p className="truncate text-sm font-semibold">{member.displayName} <span className="font-normal text-muted-foreground">· {member.role === "super_admin" ? "Owner" : member.role}</span></p><p className="truncate text-xs text-muted-foreground">{member.email || member.username}{member.lastLoginAt ? ` · Last signed in ${new Date(member.lastLoginAt).toLocaleDateString()}` : ""}</p></div></div><Button type="button" variant="outline" size="sm" disabled={member.disabled} onClick={() => void setDisabled(member.userId, true)} aria-label={`Disable ${member.displayName}`} className="rounded-sm"><UserX size={14} /> Disable</Button></article>)}{team?.members.length === 0 && <p className="py-6 text-sm text-muted-foreground">No team accounts yet.</p>}</div></div>
        <div><h3 className="font-semibold">Pending invitations</h3><div className="mt-3 divide-y divide-border border-y border-border">{team?.pendingInvitations.map((invite) => <p key={invite.id} className="py-4 text-sm">{invite.displayName} <span className="text-muted-foreground">· {invite.email} · {invite.role} · expires {new Date(invite.expiresAt).toLocaleDateString()}</span></p>)}{team?.pendingInvitations.length === 0 && <p className="py-6 text-sm text-muted-foreground">No pending invitations.</p>}</div></div>
      </>}
    </div>
  </section>;
}