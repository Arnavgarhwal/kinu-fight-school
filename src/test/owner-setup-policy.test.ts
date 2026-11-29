import { describe, expect, it } from "vitest";
import {
  canCompleteOwnerSetup,
  canSendOwnerSetupInvitation,
  isValidOwnerSetupInvitation,
  type OwnerSetupState,
} from "@/lib/owner-setup-policy";

const pendingSetup: OwnerSetupState = {
  ownerEmail: "arnavgarhwal@gmail.com",
  ownerUsername: "superadmin12345",
  invitationSent: true,
  setupTokenHash: "one-use-token-hash",
  passwordSetAt: null,
  completedAt: null,
  hasSuperAdmin: false,
};

describe("one-time owner setup permissions", () => {
  it("offers the invitation only before it has been sent or completed", () => {
    const unsent: OwnerSetupState = { ...pendingSetup, invitationSent: false, setupTokenHash: null };
    expect(canSendOwnerSetupInvitation(unsent)).toBe(true);
    expect(canSendOwnerSetupInvitation({ ...unsent, invitationSent: true })).toBe(false);
    expect(canSendOwnerSetupInvitation({ ...unsent, completedAt: "2026-11-24T00:00:00.000Z" })).toBe(false);
    expect(canSendOwnerSetupInvitation({ ...unsent, hasSuperAdmin: true })).toBe(false);
  });

  it("accepts only the approved email and the stored one-use token", () => {
    expect(isValidOwnerSetupInvitation(pendingSetup, "arnavgarhwal@gmail.com", "one-use-token-hash")).toBe(true);
    expect(isValidOwnerSetupInvitation(pendingSetup, "other@example.com", "one-use-token-hash")).toBe(false);
    expect(isValidOwnerSetupInvitation(pendingSetup, "arnavgarhwal@gmail.com", "wrong-token-hash")).toBe(false);
    expect(isValidOwnerSetupInvitation({ ...pendingSetup, completedAt: "2026-11-24T00:00:00.000Z" }, "arnavgarhwal@gmail.com", "one-use-token-hash")).toBe(false);
  });

  it("does not enable the owner role until Google Authenticator is verified", () => {
    expect(canCompleteOwnerSetup(pendingSetup, "arnavgarhwal@gmail.com", "one-use-token-hash", false)).toBe(false);
    const passwordReady = { ...pendingSetup, passwordSetAt: "2026-11-24T00:00:00.000Z" };
    expect(canCompleteOwnerSetup(passwordReady, "arnavgarhwal@gmail.com", "one-use-token-hash", false)).toBe(false);
    expect(canCompleteOwnerSetup(passwordReady, "arnavgarhwal@gmail.com", "one-use-token-hash", true)).toBe(true);
  });
});