import { describe, expect, it } from "vitest";
import { canAcceptTeamInvitation, type TeamInvitationState } from "@/lib/team-invitation-policy";

const activeInvitation: TeamInvitationState = {
  email: "coach@example.com",
  tokenHash: "one-use-invitation-hash",
  expiresAt: "2026-12-01T00:00:00.000Z",
  acceptedAt: null,
};
const now = Date.parse("2026-11-30T00:00:00.000Z");

describe("team invitation validation", () => {
  it("accepts only the invited email and the matching unused token", () => {
    expect(canAcceptTeamInvitation(activeInvitation, "coach@example.com", "one-use-invitation-hash", now)).toBe(true);
    expect(canAcceptTeamInvitation(activeInvitation, "other@example.com", "one-use-invitation-hash", now)).toBe(false);
    expect(canAcceptTeamInvitation(activeInvitation, "coach@example.com", "wrong-token", now)).toBe(false);
  });

  it("rejects expired or already accepted invitations", () => {
    expect(canAcceptTeamInvitation({ ...activeInvitation, expiresAt: "2026-11-29T23:59:59.000Z" }, "coach@example.com", "one-use-invitation-hash", now)).toBe(false);
    expect(canAcceptTeamInvitation({ ...activeInvitation, acceptedAt: "2026-11-29T12:00:00.000Z" }, "coach@example.com", "one-use-invitation-hash", now)).toBe(false);
  });
});