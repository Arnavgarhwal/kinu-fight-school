import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, LogOut, MessageCircle, RefreshCw, Search, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  authenticateTeamMember,
  getAdminIdentity,
  getInitialOwnerInvitationStatus,
  noteMfaFailure,
  sendInitialOwnerInvitation,
  type AdminIdentity,
} from "@/lib/admin-auth.functions";
import { CoachesManager } from "@/components/admin/CoachesManager";
import { OwnerPanel } from "@/components/admin/OwnerPanel";
import { AdminTeamPanel } from "@/components/admin/AdminTeamPanel";
import { deleteKinuInquiry, listKinuInquiries, updateKinuInquiryStatus } from "@/lib/kinu-admin.functions";
import type { Tables } from "@/integrations/supabase/types";

type Inquiry = Tables<"kinu_inquiries">;
type Tab = "inquiries" | "coaches" | "team" | "owner";
const inputClass = "h-12 rounded-sm border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring";
const IDLE_LIMIT_MS = 30 * 60_000;

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Keeayo Academy | Admin" },
      { name: "description", content: "Private Keeayo Academy team workspace." },
      { property: "og:title", content: "Keeayo Academy | Admin" },
      { property: "og:description", content: "Private team workspace for Keeayo Academy." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const loadIdentity = useServerFn(getAdminIdentity);
  const signIn = useServerFn(authenticateTeamMember);
  const [identity, setIdentity] = useState<AdminIdentity | null>(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);

  async function refreshIdentity() {
    try {
      const result = await loadIdentity();
      setIdentity(result.authenticated ? result : null);
    } catch { setIdentity(null); } finally { setChecking(false); }
  }
  useEffect(() => { void refreshIdentity(); }, []);

  // Sign out after 30 minutes without activity.
  useEffect(() => {
    if (!identity) return;
    let timer = window.setTimeout(() => void signOut(), IDLE_LIMIT_MS);
    const reset = () => { window.clearTimeout(timer); timer = window.setTimeout(() => void signOut(), IDLE_LIMIT_MS); };
    const events = ["mousemove", "keydown", "click", "touchstart"] as const;
    events.forEach((name) => window.addEventListener(name, reset));
    return () => { window.clearTimeout(timer); events.forEach((name) => window.removeEventListener(name, reset)); };
  }, [identity]);

  async function signOut() {
    await supabase.auth.signOut();
    setIdentity(null);
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const result = await signIn({ data: { username: String(form.get("username") ?? ""), password: String(form.get("password") ?? "") } });
      if (!result.ok) { toast.error("Incorrect username or password."); return; }
      await supabase.auth.setSession({ access_token: result.accessToken, refresh_token: result.refreshToken });
      await refreshIdentity();
    } catch { toast.error("Sign-in is unavailable. Try again in a moment."); }
    finally { setBusy(false); }
  }

  if (checking) return <main className="grid min-h-screen place-items-center bg-background text-foreground"><p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">Loading secure sign-in…</p></main>;

  if (!identity) return <Shell>
    <h1 className="kinu-display mt-3 text-5xl">Admin sign in.</h1>
    <form onSubmit={handleLogin} className="mt-8 space-y-5">
      <label className="grid gap-2 text-xs font-semibold text-muted-foreground">Username<input required name="username" autoComplete="username" className={inputClass} /></label>
      <label className="grid gap-2 text-xs font-semibold text-muted-foreground">Password<input required name="password" type="password" autoComplete="current-password" className={inputClass} /></label>
      <Button type="submit" disabled={busy} className="h-12 w-full rounded-sm bg-kinu-red text-xs font-bold uppercase tracking-[0.1em] text-primary-foreground hover:bg-kinu-red/90">{busy ? "Signing in…" : "Sign in securely"}</Button>
    </form>
    <InitialOwnerSetupInvitation />
  </Shell>;

  if (identity.requiresMfa && !identity.mfaVerified) return <TwoStep identity={identity} onDone={refreshIdentity} onCancel={signOut} />;

  return <Workspace identity={identity} onSignOut={signOut} />;
}

function InitialOwnerSetupInvitation() {
  const loadStatus = useServerFn(getInitialOwnerInvitationStatus);
  const sendInvitation = useServerFn(sendInitialOwnerInvitation);
  const [status, setStatus] = useState<"loading" | "available" | "sent" | "completed" | "unavailable">("loading");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    void loadStatus().then((result) => setStatus(result.status)).catch(() => setStatus("unavailable"));
  }, [loadStatus]);

  async function send() {
    setSending(true);
    try {
      const result = await sendInvitation();
      if (!result.sent) {
        setStatus("unavailable");
        toast.error("The owner setup email couldn't be sent.");
        return;
      }
      setStatus("sent");
      toast.success("The one-time owner setup email was sent.");
    } catch {
      toast.error("The owner setup email couldn't be sent.");
    } finally {
      setSending(false);
    }
  }

  if (status === "loading" || status === "unavailable" || status === "completed") return null;

  return <div className="mt-8 border-t border-border pt-6">
    <p className="text-xs font-bold uppercase tracking-[0.14em] text-kinu-gold">First owner setup</p>
    {status === "available" || status === "sent" ? <>
      {status === "sent" && <p className="mt-2 text-sm text-muted-foreground">A setup email was already sent. If the link expired, send a new one; the old link stops working.</p>}
      <p className="mt-2 text-sm text-muted-foreground">Send the approved owner a single-use link to create a password and enroll Google Authenticator.</p>
      <Button type="button" variant="outline" disabled={sending} onClick={() => void send()} className="mt-4 h-11 w-full rounded-sm text-xs font-bold uppercase tracking-[0.1em]">
        {sending ? "Sending…" : status === "sent" ? "Send a new setup link" : "Email one-time setup link"}
      </Button>
    </> : null}
  </div>;
}

function Shell({ children }: { children: React.ReactNode }) {
  return <main className="kinu-grid-lines flex min-h-screen items-center justify-center bg-background px-4 py-16 text-foreground">
    <div className="w-full max-w-md border border-border bg-card p-6 sm:p-9">
      <a href="/" className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground transition hover:text-foreground"><ArrowLeft size={15} /> Keeayo Academy</a>
      <div className="mt-10 grid size-12 place-items-center bg-kinu-red text-primary-foreground"><ShieldCheck size={23} /></div>
      <p className="mt-7 text-xs font-bold uppercase tracking-[0.14em] text-kinu-gold">Team access</p>
      {children}
    </div>
  </main>;
}

/** Authenticator-app verification: first-time setup with a QR code, then a 6-digit code on every sign-in. */
function TwoStep({ identity, onDone, onCancel }: { identity: AdminIdentity; onDone: () => Promise<void>; onCancel: () => Promise<void> }) {
  const reportFailure = useServerFn(noteMfaFailure);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      const { data } = await supabase.auth.mfa.listFactors();
      const verified = data?.totp.find((factor) => factor.status === "verified");
      if (verified) { setFactorId(verified.id); return; }
      const { data: enrolled, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `Keeayo ${Date.now()}` });
      if (error || !enrolled) { toast.error("Two-step verification couldn't be started."); return; }
      setFactorId(enrolled.id); setQr(enrolled.totp.qr_code); setSecret(enrolled.totp.secret);
    })();
  }, [identity.userId]);

  async function verify(event: FormEvent) {
    event.preventDefault();
    if (!factorId) return;
    setBusy(true);
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
      if (error) { await reportFailure().catch(() => undefined); toast.error("That code is not valid."); return; }
      await onDone();
    } finally { setBusy(false); }
  }

  return <Shell>
    <h1 className="kinu-display mt-3 text-5xl">Two-step verification.</h1>
    {qr && <div className="mt-6 space-y-3"><p className="text-sm text-muted-foreground">Scan this code with Google Authenticator, then enter the 6-digit code.</p><img src={qr} alt="Authenticator setup code" className="size-48 bg-background p-2" />{secret && <p className="break-all text-xs text-muted-foreground">Manual key: {secret}</p>}</div>}
    {!qr && <p className="mt-3 text-sm text-muted-foreground">Enter the 6-digit code from your authenticator app.</p>}
    <form onSubmit={verify} className="mt-6 space-y-5">
      <input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value)} aria-label="6-digit code" className={`${inputClass} w-full tracking-[0.4em]`} />
      <Button type="submit" disabled={busy || !factorId} className="h-12 w-full rounded-sm bg-kinu-red text-xs font-bold uppercase tracking-[0.1em] text-primary-foreground hover:bg-kinu-red/90">{busy ? "Checking…" : "Verify"}</Button>
      <Button type="button" variant="ghost" className="w-full" onClick={() => void onCancel()}>Cancel</Button>
    </form>
  </Shell>;
}

function Workspace({ identity, onSignOut }: { identity: AdminIdentity; onSignOut: () => Promise<void> }) {
  const isManager = identity.role === "admin" || identity.role === "super_admin";
  const tabs: Array<{ id: Tab; label: string }> = [
    { id: "inquiries", label: "Inquiries" },
    ...(isManager ? [{ id: "coaches" as const, label: "Coaches" }] : []),
    ...(identity.role === "admin" ? [{ id: "team" as const, label: "Team" }] : []),
    ...(identity.role === "super_admin" ? [{ id: "owner" as const, label: "Team & security" }] : []),
  ];
  const [tab, setTab] = useState<Tab>("inquiries");

  return <main className="min-h-screen bg-background text-foreground">
    <header className="border-b border-border bg-card/60">
      <div className="kinu-container flex min-h-[4.5rem] flex-wrap items-center justify-between gap-3 py-3">
        <a href="/" className="font-display text-xl font-bold uppercase">Keeayo <span className="text-kinu-gold">Academy</span></a>
        <nav className="flex flex-wrap gap-2" aria-label="Admin sections">{tabs.map((item) => <Button key={item.id} size="sm" variant={tab === item.id ? "default" : "outline"} onClick={() => setTab(item.id)} className="rounded-sm text-xs">{item.label}</Button>)}</nav>
        <div className="flex items-center gap-3"><span className="hidden text-xs text-muted-foreground sm:inline">{identity.displayName}</span><Button variant="outline" className="h-9 rounded-sm text-xs" onClick={() => void onSignOut()}><LogOut size={15} /> Sign out</Button></div>
      </div>
    </header>
    <div className="kinu-container py-10 sm:py-14">
      {tab === "inquiries" && <InquiriesPanel />}
      {tab === "coaches" && isManager && <CoachesManager />}
      {tab === "team" && identity.role === "admin" && <AdminTeamPanel role="admin" />}
      {tab === "owner" && identity.role === "super_admin" && <OwnerPanel />}
    </div>
  </main>;
}

function InquiriesPanel() {
  const fetchInquiries = useServerFn(listKinuInquiries);
  const updateStatus = useServerFn(updateKinuInquiryStatus);
  const removeInquiry = useServerFn(deleteKinuInquiry);
  const [entries, setEntries] = useState<Inquiry[]>([]);
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    try { setEntries(await fetchInquiries() as Inquiry[]); } catch (error) { toast.error(error instanceof Error ? error.message : "Inquiries couldn't be loaded."); }
    finally { setRefreshing(false); }
  }
  useEffect(() => { void refresh(); const id = window.setInterval(() => void refresh(), 15_000); return () => window.clearInterval(id); }, []);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return entries.filter((entry) => !query || [entry.name, entry.phone, entry.email ?? "", entry.program].some((value) => value.toLowerCase().includes(query)));
  }, [entries, search]);

  async function changeStatus(entry: Inquiry, status: "new" | "contacted" | "archived") {
    try { await updateStatus({ data: { id: entry.id, status } }); setEntries((current) => current.map((item) => item.id === entry.id ? { ...item, status } : item)); }
    catch { toast.error("Couldn't update that inquiry."); }
  }
  async function handleDelete(entry: Inquiry) {
    if (!window.confirm(`Delete the inquiry from ${entry.name}? This can't be undone.`)) return;
    try { await removeInquiry({ data: { id: entry.id } }); setEntries((current) => current.filter((item) => item.id !== entry.id)); }
    catch { toast.error("Couldn't delete that inquiry."); }
  }

  return <section>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><h1 className="kinu-display text-5xl">Inquiries.</h1><Button variant="ghost" size="icon" aria-label="Refresh inquiries" onClick={() => void refresh()} disabled={refreshing}><RefreshCw className={refreshing ? "animate-spin" : ""} size={17} /></Button></div>
    <div className="relative mb-6 max-w-sm"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, phone, email, or class" aria-label="Search inquiries" className="h-11 w-full rounded-sm border border-input bg-card pl-10 pr-3 text-sm" /></div>
    <div className="divide-y divide-border border-y border-border">
      {visible.map((entry) => <article key={entry.id} className="grid gap-4 py-6 lg:grid-cols-[1fr_1fr_auto] lg:items-center">
        <div><h2 className="font-semibold">{entry.name}</h2><p className="mt-1 text-sm text-muted-foreground">{entry.phone}{entry.email ? ` · ${entry.email}` : ""}</p><p className="text-xs text-muted-foreground">{new Date(entry.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</p></div>
        <div><p className="text-xs font-bold uppercase text-kinu-gold">{entry.program}{entry.dojo_name ? ` · ${entry.dojo_name}` : ""}</p>{entry.message && <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{entry.message}</p>}</div>
        <div className="flex flex-wrap items-center gap-2"><a href={`https://wa.me/${entry.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 border border-kinu-gold/50 px-3 text-xs font-bold uppercase text-kinu-gold"><MessageCircle size={15} /> WhatsApp</a><select aria-label={`Status for ${entry.name}`} value={entry.status} onChange={(event) => void changeStatus(entry, event.target.value as "new" | "contacted" | "archived")} className="h-9 rounded-sm border border-input bg-card px-2 text-xs"><option value="new">New</option><option value="contacted">Contacted</option><option value="archived">Archived</option></select><Button variant="ghost" size="icon" aria-label={`Delete inquiry from ${entry.name}`} onClick={() => void handleDelete(entry)}><Trash2 size={16} /></Button></div>
      </article>)}
      {visible.length === 0 && <div className="py-20 text-center"><UserRound className="mx-auto size-8 text-muted-foreground" /><p className="mt-4 font-display text-2xl font-bold uppercase">No inquiries yet</p></div>}
    </div>
  </section>;
}
