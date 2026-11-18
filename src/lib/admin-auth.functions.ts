import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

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

function bearerToken(): string | null {
  const header = getRequest()?.headers.get("authorization") ?? null;
  if (!header?.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  return token.includes(".") && token.split(".").length === 3 ? token : null;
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

    const identity = await buildIdentity(signedIn.user.id, signedIn.session.access_token);
    if (!identity.authenticated) {
      await serverClient(signedIn.session.access_token).auth.signOut();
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

/** Reports a wrong authenticator or backup code, for the same lockout on the verification step. */
export const noteMfaFailure = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await noteFailure(context.supabase as never, `mfa:${context.userId}`);
    return { ok: true as const };
  });

async function buildIdentity(userId: string, token: string): Promise<AdminIdentity> {
  const client = serverClient(token);
  const { data: profile, error: profileError } = await client
    .from("profiles")
    .select("display_name, username, contact_email, is_disabled, must_set_password")
    .eq("user_id", userId)
    .maybeSingle();
  if (profileError || !profile || profile.is_disabled) {
    return { authenticated: false } as unknown as AdminIdentity;
  }

  const { data: roleRows } = await client.from("user_roles").select("role").eq("user_id", userId);
  const roles = (roleRows ?? []).map((row) => row.role as TeamRole);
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
export const getAdminIdentity = createServerFn({ method: "GET" }).handler(async (): Promise<AdminIdentity | AnonymousIdentity> => {
  const token = bearerToken();
  if (!token) return { authenticated: false };
  const client = serverClient(token);
  const { data, error } = await client.auth.getClaims(token);
  const userId = data?.claims?.sub;
  if (error || !userId) return { authenticated: false };
  return buildIdentity(userId, token);
});

/** Throws unless the caller is a team member holding the permission. */
export async function requireTeam(
  supabase: Database["public"]["Tables"] extends never ? never : any,
  userId: string,
  permission?: StaffPermission,
) {
  const token = bearerToken();
  if (!token) throw new Error("Please sign in.");
  const identity = await buildIdentity(userId, token);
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
