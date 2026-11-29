import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  completeInitialOwnerInvitation,
  getOwnerSetupStatus,
  markOwnerPasswordSetup,
} from "@/lib/admin-auth.functions";

const inputClass = "h-12 w-full rounded-sm border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring";
const setupStorageKey = "kinu-owner-setup-token";
type SetupStep = "checking" | "invalid" | "password" | "authenticator" | "complete";

export const Route = createFileRoute("/admin/accept-invite")({
  head: () => ({
    meta: [
      { title: "Keeayo Academy | Owner Setup" },
      { name: "description", content: "Private one-time setup for the first Keeayo Academy owner." },
      { property: "og:title", content: "Keeayo Academy | Owner Setup" },
      { property: "og:description", content: "Complete the private one-time Keeayo Academy owner setup." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: OwnerSetupPage,
});

function OwnerSetupPage() {
  const validateInvitation = useServerFn(getOwnerSetupStatus);
  const recordPasswordSetup = useServerFn(markOwnerPasswordSetup);
  const completeSetup = useServerFn(completeInitialOwnerInvitation);
  const [step, setStep] = useState<SetupStep>("checking");
  const [token, setToken] = useState("");
  const [username, setUsername] = useState("");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [authenticatorError, setAuthenticatorError] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    const tokenFromLink = url.searchParams.get("setup");
    const savedToken = tokenFromLink ?? window.sessionStorage.getItem(setupStorageKey) ?? "";
    if (tokenFromLink) {
      window.sessionStorage.setItem(setupStorageKey, tokenFromLink);
      url.searchParams.delete("setup");
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    }
    if (!savedToken) {
      setStep("invalid");
      return;
    }
    setToken(savedToken);
    void validateInvitation({ data: { token: savedToken } })
      .then((result) => {
        setUsername(result.username);
        setStep("password");
      })
      .catch(() => setStep("invalid"));
  }, [validateInvitation]);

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
    const { error: passwordError } = await supabase.auth.updateUser({ password });
    if (passwordError) {
      setBusy(false);
      toast.error("The password couldn't be saved. Choose a different password and try again.");
      return;
    }
    try {
      await recordPasswordSetup({ data: { token } });
    } catch {
      setBusy(false);
      toast.error("The password was saved, but setup couldn't be verified. Submit it again to continue.");
      return;
    }
    setBusy(false);
    setPassword("");
    setPasswordConfirmation("");
    setStep("authenticator");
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
      await completeSetup({ data: { token } });
      window.sessionStorage.removeItem(setupStorageKey);
      setStep("complete");
    } catch {
      toast.error("Owner access couldn't be enabled. Check the invitation and try again.");
    } finally {
      setBusy(false);
    }
  }

  return <SetupShell>
    <a href="/" className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground transition hover:text-foreground">Keeayo Academy</a>
    <p className="mt-10 text-xs font-bold uppercase tracking-[0.14em] text-kinu-gold">Private owner setup</p>
    <h1 className="kinu-display mt-3 text-5xl">{step === "complete" ? "You're set." : "Set up owner access."}</h1>

    {step === "checking" && <p className="mt-5 text-sm text-muted-foreground">Checking your one-time invitation…</p>}
    {step === "invalid" && <div className="mt-5 space-y-5"><p className="text-sm leading-6 text-muted-foreground">This invitation is invalid, expired, or has already been used.</p><Button asChild className="h-11 w-full rounded-sm"><a href="/admin">Return to admin sign in</a></Button></div>}
    {step === "password" && <>
      <p className="mt-3 text-sm text-muted-foreground">Choose a private password for <span className="font-semibold text-foreground">{username}</span>. It is sent directly to the sign-in service.</p>
      <form onSubmit={(event) => void savePassword(event)} className="mt-7 space-y-5">
        <label className="grid gap-2 text-xs font-semibold text-muted-foreground">New password<input required minLength={12} maxLength={128} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} /></label>
        <label className="grid gap-2 text-xs font-semibold text-muted-foreground">Confirm password<input required minLength={12} maxLength={128} type="password" autoComplete="new-password" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} className={inputClass} /></label>
        <Button type="submit" disabled={busy} className="h-12 w-full rounded-sm bg-kinu-red text-xs font-bold uppercase tracking-[0.1em] text-primary-foreground hover:bg-kinu-red/90">{busy ? "Saving…" : "Save password"}</Button>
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
    {step === "complete" && <div className="mt-5 space-y-5"><p className="text-sm leading-6 text-muted-foreground">Your password and authenticator are set. Owner access is enabled.</p><Button asChild className="h-11 w-full rounded-sm"><a href="/admin">Continue to admin</a></Button></div>}
  </SetupShell>;
}

function SetupShell({ children }: { children: ReactNode }) {
  return <main className="kinu-grid-lines flex min-h-screen items-center justify-center bg-background px-4 py-16 text-foreground"><section className="w-full max-w-md border border-border bg-card p-6 sm:p-9">{children}</section></main>;
}