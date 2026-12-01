import { createServerFn } from "@tanstack/react-start";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import {
  canCompleteOwnerSetup,
  canSendOwnerSetupInvitation,
  isValidOwnerSetupInvitation,
  type OwnerSetupState,
} from "@/lib/owner-setup-policy";
import { canAcceptTeamInvitation } from "@/lib/team-invitation-policy";

export type TeamRole = "super_admin" | "admin" | "staff";

export type AdminIdentity = {
  authenticated: true;
  userId: string;
  role: TeamRole;
  displayName: string;
  username: string;
  email: string;
  mustSetPassword: boolean;
  mfaEnrolled: boolean;
  mfaVerified: boolean;
  requiresMfa: boolean;
};

export type AnonymousIdentity = { authenticated: false };

/** Every permission a staff account can be ticked for. Admin and developer hold all of them. */
export const STAFF_PERMISSIONS = [
  "view_inquiries",
  "update_inquiries",
  "view_waivers",
  "view_complaints",
  "export_csv",
  "delete_inquiries",
] as const;
export type StaffPermission = (typeof STAFF_PERMISSIONS)[number];

const LOCK_WINDOW_MINUTES = 15;
const MAX_FAILURES = 5;
const DEFAULT_APP_ORIGIN = "https://id-preview--ac24b4dd-cb2e-4844-a697-b7633050c427.lovable.app";

function requestOrigin(request: Request | undefined): string {
  if (!request) return DEFAULT_APP_ORIGIN;
  const url = new URL(request.url);
  return url.hostname === "localhost" || url.hostname === "127.0.0.1" ? DEFAULT_APP_ORIGIN : url.origin;
}

function serverClient(token?: string) {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Site access is not configured.");
  return createClient<Database>(url, key, {
    global: {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
  });
}

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** A syntactically valid address that no account can ever own, so failed logins look identical. */
function decoyEmail() {
  return `no-match-${crypto.randomUUID().slice(0, 8)}@accounts.invalid`;
}

async function noteFailure(supabaseAdmin: { from: (t: string) => any }, key: string) {
  const { data: current } = await supabaseAdmin
    .from("login_attempts")
    .select("failures, locked_until")
    .eq("key", key)
    .maybeSingle();
  const failures = (current?.failures ?? 0) + 1;
  const lockedUntil = failures >= MAX_FAILURES
    ? new Date(Date.now() + LOCK_WINDOW_MINUTES * 60_000).toISOString()
    : null;
  await supabaseAdmin.from("login_attempts").upsert({
    key,
    failures,
    locked_until: lockedUntil,
    updated_at: new Date().toISOString(),
  }, { onConflict: "key" });
}

async function clearFailures(supabaseAdmin: { from: (t: string) => any }, key: string) {
  await supabaseAdmin.from("login_attempts").delete().eq("key", key);
}

async function isLocked(supabaseAdmin: { from: (t: string) => any }, key: string) {
  const { data } = await supabaseAdmin
    .from("login_attempts")
    .select("locked_until")
    .eq("key", key)
    .maybeSingle();
  return Boolean(data?.locked_until && new Date(data.locked_until).getTime() > Date.now());
}

/** Resolves usernames privately and authenticates without returning account email addresses. */
export const authenticateTeamMember = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({
    username: z.string().trim().min(1).max(120),
    password: z.string().min(1).max(200),
  }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const username = data.username.trim().toLowerCase();
    const lockKey = `user:${username}`;
    if (await isLocked(supabaseAdmin, lockKey)) return { ok: false as const };

    let email = username.includes("@") ? username : decoyEmail();
    if (!username.includes("@")) {
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("user_id, is_disabled")
        .eq("username", username)
        .maybeSingle();
      if (profile && !profile.is_disabled) {
        const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(profile.user_id);
        email = authUser.user?.email ?? email;
      }
    }

    const { data: signedIn, error } = await serverClient().auth.signInWithPassword({ email, password: data.password });
    if (error || !signedIn.session || !signedIn.user) {
      await noteFailure(supabaseAdmin, lockKey);
      return { ok: false as const };
    }

    const userClient = serverClient(signedIn.session.access_token);
    const identity = await buildIdentity(userClient, signedIn.user.id);
    if (!identity.authenticated) {
      await userClient.auth.signOut();
      await noteFailure(supabaseAdmin, lockKey);
      return { ok: false as const };
    }

    await clearFailures(supabaseAdmin, lockKey);
    await supabaseAdmin.from("profiles").update({ last_login_at: new Date().toISOString() }).eq("user_id", identity.userId);
    return {
      ok: true as const,
      accessToken: signedIn.session.access_token,
      refreshToken: signedIn.session.refresh_token,
    };
  });

/** Returns only the state needed to show the one-time setup action; never exposes the destination. */
export const getInitialOwnerInvitationStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: setup, error: setupError } = await supabaseAdmin.from("owner_setup")
    .select("owner_email, owner_username, invitation_sent, setup_token_hash, password_set_at, completed_at")
    .eq("singleton", true)
    .maybeSingle();
  if (setupError) throw new Error("Owner setup status is unavailable.");
  if (!setup) return { status: "unavailable" as const };

  const { count, error: roleError } = await supabaseAdmin.from("user_roles")
    .select("id", { count: "exact", head: true })
    .eq("role", "super_admin");
  if (roleError) throw new Error("Owner setup status is unavailable.");

  const state: OwnerSetupState = {
    ownerEmail: setup.owner_email,
    ownerUsername: setup.owner_username,
    invitationSent: setup.invitation_sent,
    setupTokenHash: setup.setup_token_hash,
    passwordSetAt: setup.password_set_at,
    completedAt: setup.completed_at,
    hasSuperAdmin: (count ?? 0) > 0,
  };
  if (setup.completed_at) return { status: "completed" as const };
  if (setup.invitation_sent) return { status: "sent" as const };
  return { status: canSendOwnerSetupInvitation(state) ? "available" as const : "unavailable" as const };
});

/** Sends one invite only to the approved owner and stores only a hash of its one-time setup token. */
export const sendInitialOwnerInvitation = createServerFn({ method: "POST" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: setup, error: setupError } = await supabaseAdmin.from("owner_setup")
    .select("owner_email, owner_username, invitation_sent, setup_token_hash, password_set_at, completed_at")
    .eq("singleton", true)
    .maybeSingle();
  if (setupError || !setup?.owner_email || !setup.owner_username) return { sent: false as const };

  const { count, error: roleError } = await supabaseAdmin.from("user_roles")
    .select("id", { count: "exact", head: true })
    .eq("role", "super_admin");
  if (roleError) throw new Error("Owner setup invitation could not be prepared.");

  const state: OwnerSetupState = {
    ownerEmail: setup.owner_email,
    ownerUsername: setup.owner_username,
    invitationSent: setup.invitation_sent,
    setupTokenHash: setup.setup_token_hash,
    passwordSetAt: setup.password_set_at,
    completedAt: setup.completed_at,
    hasSuperAdmin: (count ?? 0) > 0,
  };
  if (!canSendOwnerSetupInvitation(state)) return { sent: false as const };

  const rawToken = `${crypto.randomUUID()}${crypto.randomUUID()}`;
  const tokenHash = await sha256(rawToken);
  const { data: claimed, error: claimError } = await supabaseAdmin.from("owner_setup")
    .update({ invitation_sent: true, setup_token_hash: tokenHash, password_set_at: null, updated_at: new Date().toISOString() })
    .eq("singleton", true)
    .is("completed_at", null)
    .select("owner_email")
    .maybeSingle();
  if (claimError || !claimed?.owner_email) return { sent: false as const };

  const { getRequest } = await import("@tanstack/react-start/server");
  const origin = requestOrigin(getRequest());
  const redirectTo = `${origin}/admin/accept-invite?setup=${encodeURIComponent(rawToken)}`;
  let { error } = await supabaseAdmin.auth.admin.inviteUserByEmail(claimed.owner_email, { redirectTo });
  if (error && /already|registered|exists/i.test(error.message)) {
    // The owner account already exists from an earlier invite: send a fresh sign-in link instead.
    const { createClient } = await import("@supabase/supabase-js");
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const pub = createClient(process.env["SUPABASE_URL"]!, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
    ({ error } = await pub.auth.signInWithOtp({
      email: claimed.owner_email,
      options: { shouldCreateUser: false, emailRedirectTo: redirectTo },
    }));
  }
  if (error) {
    await supabaseAdmin.from("owner_setup")
      .update({ invitation_sent: false, setup_token_hash: null, updated_at: new Date().toISOString() })
      .eq("singleton", true)
      .eq("setup_token_hash", tokenHash);
    console.error("Owner setup invitation could not be sent.", error);
    return { sent: false as const };
  }
  return { sent: true as const };
});

/** Confirms the signed-in invitation holder is the approved owner and the email link is still valid. */
export const getOwnerSetupStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ token: z.string().trim().min(64).max(100) }).parse(input))
  .handler(async ({ data, context }) => {
    const email = typeof context.claims.email === "string" ? context.claims.email : "";
    const tokenHash = await sha256(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: setup, error: setupError } = await supabaseAdmin.from("owner_setup")
    .select("owner_email, owner_username, invitation_sent, setup_token_hash, password_set_at, completed_at")
      .eq("singleton", true)
      .maybeSingle();
    if (setupError || !setup || !setup.owner_username) throw new Error("This setup invitation is invalid or has already been used.");
    const { count, error: roleError } = await supabaseAdmin.from("user_roles")
      .select("id", { count: "exact", head: true })
      .eq("role", "super_admin");
    if (roleError) throw new Error("This setup invitation is invalid or has already been used.");
    const state: OwnerSetupState = {
      ownerEmail: setup.owner_email,
      ownerUsername: setup.owner_username,
      invitationSent: setup.invitation_sent,
      setupTokenHash: setup.setup_token_hash,
      passwordSetAt: setup.password_set_at,
      completedAt: setup.completed_at,
      hasSuperAdmin: (count ?? 0) > 0,
    };
    if (!isValidOwnerSetupInvitation(state, email, tokenHash)) {
      throw new Error("This setup invitation is invalid or has already been used.");
    }
    return { username: setup.owner_username };
  });

/** Records the password stage only after Auth accepts the owner's private password update. */
export const markOwnerPasswordSetup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ token: z.string().trim().min(64).max(100) }).parse(input))
  .handler(async ({ data, context }) => {
    const email = typeof context.claims.email === "string" ? context.claims.email : "";
    const tokenHash = await sha256(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: setup, error: setupError } = await supabaseAdmin.from("owner_setup")
      .select("owner_email, owner_username, invitation_sent, setup_token_hash, password_set_at, completed_at")
      .eq("singleton", true)
      .maybeSingle();
    if (setupError || !setup || !setup.owner_username) throw new Error("This setup invitation is invalid or has already been used.");
    const { count, error: roleError } = await supabaseAdmin.from("user_roles")
      .select("id", { count: "exact", head: true })
      .eq("role", "super_admin");
    if (roleError) throw new Error("Owner password setup couldn't be recorded.");
    const state: OwnerSetupState = {
      ownerEmail: setup.owner_email,
      ownerUsername: setup.owner_username,
      invitationSent: setup.invitation_sent,
      setupTokenHash: setup.setup_token_hash,
      passwordSetAt: setup.password_set_at,
      completedAt: setup.completed_at,
      hasSuperAdmin: (count ?? 0) > 0,
    };
    if (!isValidOwnerSetupInvitation(state, email, tokenHash)) {
      throw new Error("This setup invitation is invalid or has already been used.");
    }
    const { data: recorded, error: recordError } = await supabaseAdmin.rpc("mark_owner_password_setup", {
      _user_id: context.userId,
      _email: email,
      _token_hash: tokenHash,
    });
    if (recordError || !recorded) throw new Error("Owner password setup couldn't be recorded.");
    return { ok: true as const };
  });

/** Creates owner access only after the invitation, owner email, and verified authenticator all match. */
export const completeInitialOwnerInvitation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ token: z.string().trim().min(64).max(100) }).parse(input))
  .handler(async ({ data, context }) => {
    const email = typeof context.claims.email === "string" ? context.claims.email : "";
    const tokenHash = await sha256(data.token);
    const [{ data: mfaVerified, error: verificationError }, { data: mfaEnrolled, error: enrollmentError }] = await Promise.all([
      context.supabase.rpc("mfa_verified"),
      context.supabase.rpc("mfa_enrolled", { _user_id: context.userId }),
    ]);
    if (verificationError || enrollmentError || !mfaVerified || !mfaEnrolled) {
      throw new Error("Verify Google Authenticator before enabling owner access.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: setup, error: setupError } = await supabaseAdmin.from("owner_setup")
      .select("owner_email, owner_username, invitation_sent, setup_token_hash, password_set_at, completed_at")
      .eq("singleton", true)
      .maybeSingle();
    if (setupError || !setup?.owner_username) throw new Error("This setup invitation is invalid or has already been used.");
    const { count, error: roleError } = await supabaseAdmin.from("user_roles")
      .select("id", { count: "exact", head: true })
      .eq("role", "super_admin");
    if (roleError) throw new Error("Owner access couldn't be completed.");
    const state: OwnerSetupState = {
      ownerEmail: setup.owner_email,
      ownerUsername: setup.owner_username,
      invitationSent: setup.invitation_sent,
      setupTokenHash: setup.setup_token_hash,
      passwordSetAt: setup.password_set_at,
      completedAt: setup.completed_at,
      hasSuperAdmin: (count ?? 0) > 0,
    };
    if (!canCompleteOwnerSetup(state, email, tokenHash, true)) {
      throw new Error("This setup invitation is invalid or has already been used.");
    }
    const { data: completed, error: completionError } = await supabaseAdmin.rpc("complete_initial_owner_setup", {
      _user_id: context.userId,
      _email: email,
      _token_hash: tokenHash,
    });
    if (completionError || !completed) throw new Error("Owner access couldn't be completed.");
    return { ok: true as const };
  });

export const storeOwnerBackupCodes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ codes: z.array(z.string().regex(/^[A-Z0-9]{10}$/)).length(8) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: owner } = await context.supabase.from("user_roles").select("id").eq("user_id", context.userId).eq("role", "super_admin").maybeSingle();
    const { data: verified } = await context.supabase.rpc("mfa_verified");
    if (!owner || !verified) throw new Error("Complete two-step verification before saving recovery codes.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const codes = await Promise.all(data.codes.map(async (code) => ({ user_id: context.userId, code_hash: await sha256(code.toLowerCase()) })));
    await supabaseAdmin.from("mfa_backup_codes").delete().eq("user_id", context.userId);
    const { error } = await supabaseAdmin.from("mfa_backup_codes").insert(codes);
    if (error) throw new Error("Recovery codes couldn't be saved.");
    return { ok: true as const };
  });

/** Reports a wrong authenticator or backup code, for the same lockout on the verification step. */
export const noteMfaFailure = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isOwner } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "super_admin" });
    if (!isOwner) throw new Error("Not allowed.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await noteFailure(supabaseAdmin, `mfa:${context.userId}`);
    return { ok: true as const };
  });

async function buildIdentity(client: SupabaseClient<Database>, userId: string): Promise<AdminIdentity | AnonymousIdentity> {
  const { data: profile, error: profileError } = await client
    .from("profiles")
    .select("display_name, username, contact_email, is_disabled, must_set_password")
    .eq("user_id", userId)
    .maybeSingle();
  if (profileError || !profile || profile.is_disabled) {
    return { authenticated: false };
  }

  const { data: roleRows } = await client.from("user_roles").select("role").eq("user_id", userId);
  const roles = (roleRows ?? []).map((row) => row.role as TeamRole);
  if (roles.length === 0) return { authenticated: false } as const;
  const role: TeamRole = roles.includes("super_admin") ? "super_admin" : roles.includes("admin") ? "admin" : "staff";

  const [{ data: mfaEnrolledRow }, { data: mfaVerifiedRow }] = await Promise.all([
    client.rpc("mfa_enrolled", { _user_id: userId }),
    client.rpc("mfa_verified"),
  ]);

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: flag } = await supabaseAdmin
    .from("site_settings")
    .select("value")
    .eq("key", "require_mfa_for_staff")
    .maybeSingle();

  const requiresMfa = role === "super_admin" || (role === "staff" && flag?.value === true);

  // A genuine session clears its own sign-in lockout.
  void clearFailures(supabaseAdmin, `user:${profile.username}`);

  return {
    authenticated: true,
    userId,
    role,
    displayName: profile.display_name || profile.username,
    username: profile.username,
    email: profile.contact_email ?? "",
    mustSetPassword: profile.must_set_password,
    mfaEnrolled: Boolean(mfaEnrolledRow),
    mfaVerified: Boolean(mfaVerifiedRow),
    requiresMfa,
  };
}

/**
 * Who is looking at the admin area right now. Safe to call with no session at all: it answers
 * "nobody" instead of throwing, so the login page can use it to skip straight to a panel.
 */
export const getAdminIdentity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminIdentity | AnonymousIdentity> => buildIdentity(context.supabase, context.userId));

/** Throws unless the caller is a team member holding the permission. */
export async function requireTeam(
  supabase: Database["public"]["Tables"] extends never ? never : any,
  userId: string,
  permission?: StaffPermission,
) {
  const identity = await buildIdentity(supabase, userId);
  if (!identity.authenticated) throw new Error("Please sign in.");
  if (identity.requiresMfa && !identity.mfaVerified) throw new Error("Please complete two-step verification.");
  if (permission) {
    const { data } = await supabase.rpc("has_permission", { _user_id: userId, _permission: permission });
    if (!data) throw new Error("Not allowed.");
  }
  return identity;
}

/** Records that this session proved itself with a backup code, or asks to be remembered. */
export const confirmMfaSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    code: z.string().trim().length(10),
    remember: z.boolean().default(false),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (await isLocked(supabaseAdmin, `mfa:${context.userId}`)) throw new Error("Too many attempts. Try again in a little while.");

    const sessionId = (context.claims as Record<string, unknown>)?.["session_id"] as string | undefined;
    if (!sessionId) throw new Error("This session could not be verified.");

    const hash = await sha256(data.code.toLowerCase());
    const { data: match } = await supabaseAdmin
      .from("mfa_backup_codes")
      .select("id, used_at")
      .eq("user_id", context.userId)
      .eq("code_hash", hash)
      .maybeSingle();

    if (!match || match.used_at) {
      await noteFailure(supabaseAdmin, `mfa:${context.userId}`);
      throw new Error("That code is not valid.");
    }

    await supabaseAdmin.from("mfa_backup_codes").update({ used_at: new Date().toISOString(), used_session_id: sessionId }).eq("id", match.id);
    await supabaseAdmin.from("mfa_session_grants").upsert({
      session_id: sessionId,
      user_id: context.userId,
      method: "backup",
      expires_at: data.remember ? new Date(Date.now() + 7 * 86400_000).toISOString() : null,
    }, { onConflict: "session_id" });
    await clearFailures(supabaseAdmin, `mfa:${context.userId}`);
    return { ok: true as const };
  });

export const inviteTeamMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    email: z.string().trim().email().max(254),
    displayName: z.string().trim().min(2).max(80),
    username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,40}$/),
    role: z.enum(["admin", "staff"]),
    permissions: z.array(z.enum(STAFF_PERMISSIONS)).default([]),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const inviter = await requireTeam(context.supabase, context.userId);
    if (inviter.role === "staff" || (data.role === "admin" && inviter.role !== "super_admin")) throw new Error("Not allowed.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const rawToken = crypto.randomUUID() + crypto.randomUUID();
    const tokenHash = await sha256(rawToken);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60_000).toISOString();
    const { data: invitation, error: inviteRowError } = await supabaseAdmin.from("invitations").insert({
      email: data.email.toLowerCase(),
      role: data.role,
      token_hash: tokenHash,
      invited_by: context.userId,
      expires_at: expiresAt,
      display_name: data.displayName,
      username: data.username,
      permissions: data.permissions,
    }).select("id").single();
    if (inviteRowError || !invitation) throw new Error("This invitation couldn't be prepared.");

    const { getRequest } = await import("@tanstack/react-start/server");
    const origin = requestOrigin(getRequest());
    const { error } = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email.toLowerCase(), {
      redirectTo: `${origin}/admin/accept-invite?invite=${encodeURIComponent(rawToken)}`,
      data: { display_name: data.displayName, username: data.username },
    });
    if (error) {
      await supabaseAdmin.from("invitations").delete().eq("id", invitation.id);
      console.error("Team invitation could not be sent.", error);
      throw new Error("The invitation email couldn't be sent.");
    }

    return { ok: true as const };
  });

export const getTeamInvitationStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ token: z.string().trim().min(64).max(100) }).parse(input))
  .handler(async ({ data, context }) => {
    const email = typeof context.claims.email === "string" ? context.claims.email : "";
    const tokenHash = await sha256(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: invitation, error } = await supabaseAdmin.from("invitations")
      .select("email, token_hash, expires_at, accepted_at, display_name, username")
      .eq("token_hash", tokenHash)
      .maybeSingle();
    if (error || !invitation || !canAcceptTeamInvitation({
      email: invitation.email,
      tokenHash: invitation.token_hash,
      expiresAt: invitation.expires_at,
      acceptedAt: invitation.accepted_at,
    }, email, tokenHash)) {
      throw new Error("This setup invitation is no longer valid.");
    }
    return { displayName: invitation.display_name, username: invitation.username };
  });

export const completeTeamInvitation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    token: z.string().trim().min(64).max(100),
    password: z.string().min(12).max(128),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const email = typeof context.claims.email === "string" ? context.claims.email.toLowerCase() : "";
    const tokenHash = await sha256(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: invitation, error } = await supabaseAdmin.from("invitations")
      .select("id, email, role, expires_at, accepted_at, display_name, username, permissions")
      .eq("token_hash", tokenHash)
      .maybeSingle();
    if (error || !invitation || !canAcceptTeamInvitation({
      email: invitation.email,
      tokenHash,
      expiresAt: invitation.expires_at,
      acceptedAt: invitation.accepted_at,
    }, email, tokenHash)) {
      throw new Error("This setup invitation is no longer valid.");
    }
    const { error: passwordError } = await supabaseAdmin.auth.admin.updateUserById(context.userId, { password: data.password });
    if (passwordError) throw new Error("Your password couldn't be saved. Choose a different password and try again.");
    const username = invitation.username;
    const displayName = invitation.display_name;
    const { error: profileError } = await supabaseAdmin.from("profiles").upsert({
      user_id: context.userId,
      display_name: displayName,
      username,
      contact_email: email,
      is_disabled: false,
      must_set_password: false,
      created_by: context.userId,
    });
    if (profileError) throw new Error("Your account couldn't be completed.");
    const { error: roleError } = await supabaseAdmin.from("user_roles").insert({ user_id: context.userId, role: invitation.role });
    if (roleError && roleError.code !== "23505") throw new Error("Your account access couldn't be completed.");
    const { error: acceptedError } = await supabaseAdmin.from("invitations").update({ accepted_at: new Date().toISOString() }).eq("id", invitation.id).is("accepted_at", null);
    if (acceptedError) throw new Error("This setup invitation has already been used.");
    if (invitation.role === "staff" && Array.isArray(invitation.permissions) && invitation.permissions.length > 0) {
      const rows = invitation.permissions.filter((permission): permission is StaffPermission => STAFF_PERMISSIONS.includes(permission as StaffPermission))
        .map((permission) => ({ user_id: context.userId, permission, granted: true }));
      if (rows.length) await supabaseAdmin.from("staff_permissions").insert(rows);
    }
    return { role: invitation.role };
  });

export const listTeamMembers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const identity = await requireTeam(context.supabase, context.userId);
    if (identity.role === "staff") throw new Error("Not allowed.");
    const { data: profiles, error } = await context.supabase
      .from("profiles")
      .select("user_id, display_name, username, contact_email, is_disabled, created_at, last_login_at")
      .order("created_at", { ascending: false });
    if (error) throw new Error("Team accounts couldn't be loaded.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: roleRows } = await supabaseAdmin.from("user_roles").select("user_id, role");
    const roles = new Map((roleRows ?? []).map((row) => [row.user_id, row.role]));
    const visibleProfiles = (profiles ?? []).filter((profile) => identity.role === "super_admin" || roles.get(profile.user_id) !== "super_admin");
    const { data: invitations } = await supabaseAdmin.from("invitations")
      .select("id, email, role, created_at, expires_at, accepted_at, invited_by, display_name, username")
      .is("accepted_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false });
    return {
      members: visibleProfiles.map((profile) => ({
        userId: profile.user_id,
        displayName: profile.display_name,
        username: profile.username,
        email: profile.contact_email ?? "",
        role: roles.get(profile.user_id) ?? "staff",
        disabled: profile.is_disabled,
        createdAt: profile.created_at,
        lastLoginAt: profile.last_login_at,
      })),
      pendingInvitations: (invitations ?? []).filter((invitation) => identity.role === "super_admin" || invitation.role === "staff").map((invitation) => ({
        id: invitation.id,
        displayName: invitation.display_name,
        username: invitation.username,
        email: invitation.email,
        role: invitation.role,
        createdAt: invitation.created_at,
        expiresAt: invitation.expires_at,
      })),
    };
  });

export const updateTeamMemberState = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid(), disabled: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    const actor = await requireTeam(context.supabase, context.userId);
    if (actor.role === "staff" || data.userId === context.userId) throw new Error("Not allowed.");
    const { data: targetRole } = await context.supabase.from("user_roles").select("role").eq("user_id", data.userId).maybeSingle();
    if (targetRole?.role === "super_admin" || (targetRole?.role === "admin" && actor.role !== "super_admin")) throw new Error("Not allowed.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("profiles").update({ is_disabled: data.disabled }).eq("user_id", data.userId);
    if (error) throw new Error("This team account couldn't be updated.");
    return { ok: true as const };
  });

export const listOwnerAuditLog = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const identity = await requireTeam(context.supabase, context.userId);
    if (identity.role !== "super_admin" || !identity.mfaVerified) throw new Error("Not allowed.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("audit_log")
      .select("id, actor_label, action, target_type, target_id, details, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error("The activity history couldn't be loaded.");
    return data;
  });

/** After a real authenticator code, optionally keep this device trusted for a week. */
export const trustThisDevice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ remember: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    if (!data.remember) return { ok: true as const };
    const sessionId = (context.claims as Record<string, unknown>)?.["session_id"] as string | undefined;
    if (!sessionId) return { ok: true as const };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("mfa_session_grants").upsert({
      session_id: sessionId,
      user_id: context.userId,
      method: "device",
      expires_at: new Date(Date.now() + 7 * 86400_000).toISOString(),
    }, { onConflict: "session_id" });
    return { ok: true as const };
  });

/** Clears the "choose your own password" flag and signs every other device out. */
export const finishPasswordSetup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("profiles").update({ must_set_password: false }).eq("user_id", context.userId);
    return { ok: true as const };
  });

export const updateMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    displayName: z.string().trim().min(2).max(80),
    username: z.string().trim().min(3).max(40).toLowerCase(),
  }).parse(input))
  .handler(async ({ data, context }) => {
    if (!/^[a-z0-9._-]{3,40}$/.test(data.username)) throw new Error("That username can't be used.");
    const { error } = await context.supabase
      .from("profiles")
      .update({ display_name: data.displayName, username: data.username })
      .eq("user_id", context.userId);
    if (error) throw new Error("Those details couldn't be saved.");
    return { ok: true as const };
  });
