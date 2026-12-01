import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  completeInitialOwnerInvitation,
  completeTeamInvitation,
  getOwnerSetupStatus,
  getTeamInvitationStatus,
  markOwnerPasswordSetup,
} from "@/lib/admin-auth.functions";

const inputClass = "h-12 w-full rounded-sm border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring";
const ownerTokenKey = "kinu-owner-setup-token";
const teamTokenKey = "kinu-team-setup-token";
type SetupStep = "checking" | "invalid" | "password" | "authenticator" | "complete" | "team-password" | "team-complete";
type InvitationMode = "owner" | "team" | null;

export const Route = createFileRoute("/admin_/accept-invite")({
  head: () => ({
    meta: [
      { title: "Keeayo Academy | Owner Setup" },
      { name: "description", content: "Private one-time setup for Keeayo Academy team access." },
      { property: "og:title", content: "Keeayo Academy | Owner Setup" },
      { property: "og:description", content: "Complete the private one-time Keeayo Academy account setup." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: InvitationSetupPage,
});

function InvitationSetupPage() {
  const validateOwnerInvitation = useServerFn(getOwnerSetupStatus);
  const validateTeamInvitation = useServerFn(getTeamInvitationStatus);
  const recordPasswordSetup = useServerFn(markOwnerPasswordSetup);
  const completeOwnerSetup = useServerFn(completeInitialOwnerInvitation);
  const completeTeamSetup = useServerFn(completeTeamInvitation);
  const [step, setStep] = useState<SetupStep>("checking");
  const [mode, setMode] = useState<InvitationMode>(null);
  const [token, setToken] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [authenticatorError, setAuthenticatorError] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const url = new URL(window.location.href);
    const ownerTokenFromLink = url.searchParams.get("setup");
    const teamTokenFromLink = url.searchParams.get("invite");
    const ownerToken = ownerTokenFromLink ?? window.sessionStorage.getItem(ownerTokenKey);
    const teamToken = teamTokenFromLink ?? window.sessionStorage.getItem(teamTokenKey);

    if ((ownerToken && teamToken) || (ownerTokenFromLink && teamTokenFromLink)) {
      setStep("invalid");
      return () => { active = false; };
    }

    const invitationMode: InvitationMode = ownerToken ? "owner" : teamToken ? "team" : null;
    const invitationToken = ownerToken ?? teamToken ?? "";
    if (!invitationMode || !invitationToken) {
      setStep("invalid");
      return () => { active = false; };
    }

    setMode(invitationMode);
    setToken(invitationToken);
    if (ownerTokenFromLink) window.sessionStorage.setItem(ownerTokenKey, ownerTokenFromLink);
    if (teamTokenFromLink) window.sessionStorage.setItem(teamTokenKey, teamTokenFromLink);

    void (async () => {
      try {
        // Wait for Supabase to finish reading the sign-in session from the email link before
        // invoking protected setup checks or removing any callback information from the URL.
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        const cleanUrl = new URL(window.location.href);
        if (ownerTokenFromLink) cleanUrl.searchParams.delete("setup");
        if (teamTokenFromLink) cleanUrl.searchParams.delete("invite");
        window.history.replaceState(window.history.state, "", `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
        if (!active) return;
        if (sessionError || !sessionData.session) {
          setStep("invalid");
          return;
        }

        if (invitationMode === "owner") {
          const result = await validateOwnerInvitation({ data: { token: invitationToken } });
          if (!active) return;
          setUsername(result.username);
          setStep("password");
          return;
        }

        const result = await validateTeamInvitation({ data: { token: invitationToken } });
        if (!active) return;
        setUsername(result.username);
        setDisplayName(result.displayName);
        setStep("team-password");
      } catch {
        if (active) setStep("invalid");
      }
    })();

    return () => { active = false; };
  }, [validateOwnerInvitation, validateTeamInvitation]);

  useEffect(() => {
    if (step !== "authenticator") return;
    let active = true;

    async function prepareAuthenticator() {
      const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
      if (listError) {
        if (active) setAuthenticatorError(true);
        return;
      }
      const verified = factors?.totp.find((factor) => factor.status === "verified");
      if (verified) {
        if (active) setFactorId(verified.id);
        return;
      }

      const { data: enrolled, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Keeayo Owner Google Authenticator",
      });
      if (enrollError || !enrolled) {
        if (active) setAuthenticatorError(true);
        return;
      }
      if (active) {
        setFactorId(enrolled.id);
        setQrCode(enrolled.totp.qr_code);
      }
    }

    void prepareAuthenticator();
    return () => { active = false; };
  }, [step]);

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== passwordConfirmation) {
      toast.error("The passwords don't match.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "team") {
        await completeTeamSetup({ data: { token, password } });
        window.sessionStorage.removeItem(teamTokenKey);
        setPassword("");
        setPasswordConfirmation("");
        setStep("team-complete");
        return;
      }

      const { error: passwordError } = await supabase.auth.updateUser({ password });
      if (passwordError) {
        toast.error("The password couldn't be saved. Choose a different password and try again.");
        return;
      }
      await recordPasswordSetup({ data: { token } });
      setPassword("");
      setPasswordConfirmation("");
      setStep("authenticator");
    } catch {
      toast.error(mode === "team"
        ? "The team account couldn't be completed. Check the invitation and try again."
        : "The password was saved, but setup couldn't be verified. Submit it again to continue.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyAuthenticator(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!factorId || !token) return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
    if (error) {
      setBusy(false);
      toast.error("That Google Authenticator code isn't valid.");
      return;
    }
    try {
      await completeOwnerSetup({ data: { token } });
      window.sessionStorage.removeItem(ownerTokenKey);
      setStep("complete");
    } catch {
      toast.error("Owner access couldn't be enabled. Check the invitation and try again.");
    } finally {
      setBusy(false);
    }
  }

  const isPasswordStep = step === "password" || step === "team-password";
  const completed = step === "complete" || step === "team-complete";

  return <SetupShell>
    <a href="/" className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground transition hover:text-foreground">Keeayo Academy</a>
    <p className="mt-10 text-xs font-bold uppercase tracking-[0.14em] text-kinu-gold">{mode === "team" ? "Team account setup" : "Private owner setup"}</p>
    <h1 className="kinu-display mt-3 text-5xl">{completed ? "You're set." : mode === "team" ? "Set up your account." : "Set up owner access."}</h1>

    {step === "checking" && <p className="mt-5 text-sm text-muted-foreground">Checking your one-time invitation…</p>}
    {step === "invalid" && <div className="mt-5 space-y-5"><p className="text-sm leading-6 text-muted-foreground">This invitation could not be verified. It may have expired, already been used, or opened without a valid email sign-in.</p><Button asChild className="h-11 w-full rounded-sm"><a href="/admin">Return to admin sign in</a></Button></div>}
    {isPasswordStep && <>
      <p className="mt-3 text-sm text-muted-foreground">{step === "team-password" ? `Create a private password for ${displayName || username}.` : `Choose a private password for ${username}.`} Use at least 12 characters.</p>
      <form onSubmit={(event) => void savePassword(event)} className="mt-7 space-y-5">
        <label className="grid gap-2 text-xs font-semibold text-muted-foreground">New password<input required minLength={12} maxLength={128} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} /></label>
        <label className="grid gap-2 text-xs font-semibold text-muted-foreground">Confirm password<input required minLength={12} maxLength={128} type="password" autoComplete="new-password" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} className={inputClass} /></label>
        <Button type="submit" disabled={busy} className="h-12 w-full rounded-sm bg-kinu-red text-xs font-bold uppercase tracking-[0.1em] text-primary-foreground hover:bg-kinu-red/90">{busy ? "Saving…" : step === "team-password" ? "Create password" : "Save password"}</Button>
      </form>
    </>}
    {step === "authenticator" && <>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">Enroll Google Authenticator and verify a six-digit code before owner access is enabled.</p>
      {authenticatorError && <p role="alert" className="mt-5 border border-destructive/40 p-3 text-sm text-destructive">Authenticator setup couldn't be started. Refresh this page and try again.</p>}
      {qrCode && <div className="mt-6 space-y-3"><p className="text-sm text-muted-foreground">Scan this code in Google Authenticator.</p><img src={qrCode} alt="Google Authenticator setup QR code" className="size-48 bg-background p-2" /><p className="text-xs text-muted-foreground">Keep the authenticator entry private.</p></div>}
      <form onSubmit={(event) => void verifyAuthenticator(event)} className="mt-6 space-y-5">
        <label className="grid gap-2 text-xs font-semibold text-muted-foreground">6-digit authenticator code<input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value)} className={`${inputClass} tracking-[0.4em]`} /></label>
        <Button type="submit" disabled={busy || !factorId || authenticatorError} className="h-12 w-full rounded-sm bg-kinu-red text-xs font-bold uppercase tracking-[0.1em] text-primary-foreground hover:bg-kinu-red/90">{busy ? "Verifying…" : "Verify and enable owner access"}</Button>
      </form>
    </>}
    {step === "team-complete" && <div className="mt-5 space-y-5"><p className="text-sm leading-6 text-muted-foreground">Your team account is ready. Continue to admin sign in.</p><Button asChild className="h-11 w-full rounded-sm"><a href="/admin">Continue to admin</a></Button></div>}
    {step === "complete" && <div className="mt-5 space-y-5"><p className="text-sm leading-6 text-muted-foreground">Your password and authenticator are set. Owner access is enabled.</p><Button asChild className="h-11 w-full rounded-sm"><a href="/admin">Continue to admin</a></Button></div>}
  </SetupShell>;
}

function SetupShell({ children }: { children: ReactNode }) {
  return <main className="kinu-grid-lines flex min-h-screen items-center justify-center bg-background px-4 py-16 text-foreground"><section className="w-full max-w-md border border-border bg-card p-6 sm:p-9">{children}</section></main>;
}