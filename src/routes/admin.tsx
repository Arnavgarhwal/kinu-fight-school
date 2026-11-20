import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Check, Clock3, LogOut, MessageCircle, RefreshCw, Search, ShieldCheck, Trash2, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { authenticateTeamMember, getAdminIdentity } from "@/lib/admin-auth.functions";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CoachesManager } from "@/components/admin/CoachesManager";
import { OwnerPanel } from "@/components/admin/OwnerPanel";
import { AdminTeamPanel } from "@/components/admin/AdminTeamPanel";
import { listKinuInquiries, updateKinuInquiryStatus, deleteKinuInquiry } from "@/lib/kinu-admin.functions";
import type { Tables } from "@/integrations/supabase/types";

type Inquiry = Tables<"kinu_inquiries">;

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Keeayo Academy | Admin" },
      { name: "description", content: "Private Keeayo Academy inquiry management." },
      { property: "og:title", content: "Keeayo Academy | Admin" },
      { property: "og:description", content: "Private inquiry management for Keeayo Academy." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const checkSession = useServerFn(getKinuAdminSession);
  const login = useServerFn(loginKinuAdmin);
  const logout = useServerFn(logoutKinuAdmin);
  const fetchInquiries = useServerFn(listKinuInquiries);
  const updateStatus = useServerFn(updateKinuInquiryStatus);
  const removeInquiry = useServerFn(deleteKinuInquiry);
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [entries, setEntries] = useState<Inquiry[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    try {
      const rows = await fetchInquiries();
      setEntries(rows);
    } catch {
      setAuthenticated(false);
      setEntries([]);
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    let active = true;
    void checkSession().then((result) => {
      if (!active) return;
      setAuthenticated(result.authenticated);
      setChecking(false);
    }).catch(() => {
      if (active) setChecking(false);
    });
    return () => { active = false; };
  }, [checkSession]);

  useEffect(() => {
    if (!authenticated) return;
    void refresh();
    const intervalId = window.setInterval(() => { void refresh(); }, 15_000);
    return () => window.clearInterval(intervalId);
  }, [authenticated]);

  const visibleEntries = useMemo(() => entries.filter((entry) => {
    const matchesFilter = filter === "all" || entry.status === filter;
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || [entry.name, entry.phone, entry.email ?? "", entry.program].some((value) => value.toLowerCase().includes(query));
    return matchesFilter && matchesSearch;
  }), [entries, filter, search]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setSigningIn(true);
    try {
      const result = await login({ data: { username: String(formData.get("username") ?? ""), password: String(formData.get("password") ?? "") } });
      if (!result.ok) {
        toast.error("Those sign-in details didn’t match.");
        return;
      }
      setAuthenticated(true);
      toast.success("Signed in to Keeayo Academy.");
    } catch {
      toast.error("Sign-in is unavailable. Try again in a moment.");
    } finally {
      setSigningIn(false);
    }
  }

  async function changeStatus(entry: Inquiry, status: "new" | "contacted" | "archived") {
    try {
      await updateStatus({ data: { id: entry.id, status } });
      setEntries((current) => current.map((item) => item.id === entry.id ? { ...item, status } : item));
      toast.success("Inquiry updated.");
    } catch {
      toast.error("Couldn’t update that inquiry.");
    }
  }

  async function handleDelete(entry: Inquiry) {
    if (!window.confirm(`Delete the inquiry from ${entry.name}? This can’t be undone.`)) return;
    try {
      await removeInquiry({ data: { id: entry.id } });
      setEntries((current) => current.filter((item) => item.id !== entry.id));
      toast.success("Inquiry deleted.");
    } catch {
      toast.error("Couldn’t delete that inquiry.");
    }
  }

  async function handleLogout() {
    await logout();
    setAuthenticated(false);
    setEntries([]);
  }

  if (checking) return <main className="grid min-h-screen place-items-center bg-background text-foreground"><p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">Loading secure sign-in…</p></main>;

  if (!authenticated) return <main className="kinu-grid-lines flex min-h-screen items-center justify-center bg-background px-4 py-16 text-foreground">
    <div className="w-full max-w-md border border-border bg-card p-6 sm:p-9">
    <a href="/" className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground transition hover:text-foreground"><ArrowLeft size={15} /> Keeayo Academy</a>
      <div className="mt-10 grid size-12 place-items-center bg-kinu-red text-primary-foreground"><ShieldCheck size={23} /></div>
      <p className="mt-7 text-xs font-bold uppercase tracking-[0.14em] text-kinu-gold">Team access</p>
      <h1 className="kinu-display mt-3 text-5xl">Admin sign in.</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">Sign in to view and manage academy inquiries.</p>
      <form onSubmit={handleLogin} className="mt-8 space-y-5">
        <label className="grid gap-2 text-xs font-semibold text-muted-foreground">Username<input required name="username" autoComplete="username" className="h-12 rounded-sm border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label>
        <label className="grid gap-2 text-xs font-semibold text-muted-foreground">Password<input required name="password" type="password" autoComplete="current-password" className="h-12 rounded-sm border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label>
        <Button type="submit" disabled={signingIn} className="h-12 w-full rounded-sm bg-kinu-red text-xs font-bold uppercase tracking-[0.1em] text-primary-foreground hover:bg-kinu-red/90">{signingIn ? "Signing in…" : "Sign in securely"}</Button>
      </form>
    </div>
  </main>;

  const newCount = entries.filter((entry) => entry.status === "new").length;
  return <main className="min-h-screen bg-background text-foreground">
    <header className="border-b border-border bg-card/60">
      <div className="kinu-container flex min-h-[4.5rem] items-center justify-between gap-3">
        <a href="/" className="font-display text-xl font-bold uppercase">Keeayo <span className="text-kinu-gold">Academy</span><span className="ml-2 border-l border-border pl-3 text-sm font-medium text-muted-foreground">Admin</span></a>
        <div className="flex items-center gap-2"><Button variant="ghost" size="icon" aria-label="Refresh inquiries" title="Refresh inquiries" onClick={() => void refresh()} disabled={refreshing}><RefreshCw className={refreshing ? "animate-spin" : ""} size={17} /></Button><Button variant="outline" className="h-9 rounded-sm text-xs" onClick={() => void handleLogout()}><LogOut size={15} /> <span className="hidden sm:inline">Sign out</span></Button></div>
      </div>
    </header>
    <div className="kinu-container py-10 sm:py-14">
      <div className="mb-9 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-kinu-gold">Private academy workspace</p><h1 className="kinu-display mt-2 text-5xl sm:text-6xl">Inquiries.</h1><p className="mt-3 text-sm text-muted-foreground">New requests refresh automatically every 15 seconds.</p></div>
        <div className="flex gap-3"><div className="border border-border px-4 py-3"><p className="font-display text-3xl font-bold text-kinu-red">{entries.length}</p><p className="text-[0.63rem] font-bold uppercase tracking-[0.08em] text-muted-foreground">All inquiries</p></div><div className="border border-border px-4 py-3"><p className="font-display text-3xl font-bold text-kinu-gold">{newCount}</p><p className="text-[0.63rem] font-bold uppercase tracking-[0.08em] text-muted-foreground">New requests</p></div></div>
      </div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, phone, email, or class" aria-label="Search inquiries" className="h-11 w-full rounded-sm border border-input bg-card pl-10 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" /></div>
        <div className="flex gap-2" aria-label="Filter inquiries">{["all", "new", "contacted", "archived"].map((status) => <Button key={status} variant={filter === status ? "default" : "outline"} size="sm" onClick={() => setFilter(status)} className="h-9 rounded-sm px-3 text-[0.65rem] font-bold uppercase">{status}</Button>)}</div>
      </div>
      <div className="divide-y divide-border border-y border-border">
        {visibleEntries.map((entry) => <article key={entry.id} className="grid gap-4 py-6 lg:grid-cols-[1fr_1.15fr_auto] lg:items-center lg:gap-8">
          <div><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{entry.name}</h2><span className={`inline-flex items-center gap-1 border px-2 py-1 text-[0.6rem] font-bold uppercase tracking-[0.06em] ${entry.status === "new" ? "border-kinu-red/50 text-kinu-red" : "border-border text-muted-foreground"}`}>{entry.status === "new" ? <Clock3 size={11} /> : entry.status === "contacted" ? <Check size={11} /> : <X size={11} />}{entry.status}</span></div><p className="mt-2 text-sm text-muted-foreground">{entry.phone}{entry.email ? ` · ${entry.email}` : ""}</p><p className="mt-1 text-xs text-muted-foreground">{new Date(entry.created_at).toLocaleString()}</p></div>
          <div><p className="text-xs font-bold uppercase tracking-[0.08em] text-kinu-gold">{entry.program}{entry.dojo_name ? ` · ${entry.dojo_name}` : ""}</p>{(entry.pt_timing || entry.pt_goal || entry.pt_discipline) && <p className="mt-1 text-xs text-muted-foreground">{[entry.pt_timing, entry.pt_goal, entry.pt_discipline].filter(Boolean).join(" · ")}</p>}{entry.message && <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">{entry.message}</p>}</div>
          <div className="flex flex-wrap items-center gap-2"><a href={`https://wa.me/${entry.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi ${entry.name}, thanks for contacting Keeayo Academy about ${entry.program}. How can we help you get started?`)}`} target="_blank" rel="noreferrer" aria-label={`Reply to ${entry.name} on WhatsApp`} className="inline-flex h-9 items-center gap-2 border border-kinu-gold/50 px-3 text-xs font-bold uppercase tracking-[0.06em] text-kinu-gold transition-colors hover:bg-kinu-gold hover:text-background"><MessageCircle size={15} /> WhatsApp</a><select aria-label={`Update status for ${entry.name}`} value={entry.status} onChange={(event) => void changeStatus(entry, event.target.value as "new" | "contacted" | "archived")} className="h-9 rounded-sm border border-input bg-card px-2 text-xs"><option value="new">New</option><option value="contacted">Contacted</option><option value="archived">Archived</option></select><Button variant="ghost" size="icon" aria-label={`Delete inquiry from ${entry.name}`} title="Delete inquiry" onClick={() => void handleDelete(entry)} className="text-muted-foreground hover:text-destructive"><Trash2 size={16} /></Button></div>
        </article>)}
        {visibleEntries.length === 0 && <div className="py-20 text-center"><UserRound className="mx-auto size-8 text-muted-foreground" /><p className="mt-4 font-display text-2xl font-bold uppercase">No inquiries found</p><p className="mt-2 text-sm text-muted-foreground">{entries.length ? "Try a different search or filter." : "New trial requests will appear here."}</p></div>}
      </div>
    </div>
  </main>;
}