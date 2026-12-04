export type ContentManagerIdentity = {
  role: "super_admin" | "admin" | "staff";
  mfaVerified: boolean;
};

export function canManageAcademyContent(identity: ContentManagerIdentity) {
  return identity.role === "super_admin" && identity.mfaVerified;
}