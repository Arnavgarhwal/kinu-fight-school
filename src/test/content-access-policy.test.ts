import { describe, expect, it } from "vitest";
import { canManageAcademyContent } from "@/lib/content-access-policy";

describe("academy content access", () => {
  it("allows changes only for a super-admin with verified two-step sign-in", () => {
    expect(canManageAcademyContent({ role: "super_admin", mfaVerified: true })).toBe(true);
    expect(canManageAcademyContent({ role: "super_admin", mfaVerified: false })).toBe(false);
    expect(canManageAcademyContent({ role: "admin", mfaVerified: true })).toBe(false);
    expect(canManageAcademyContent({ role: "staff", mfaVerified: true })).toBe(false);
  });
});