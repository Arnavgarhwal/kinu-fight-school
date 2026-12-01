export interface TeamInvitationState {
  email: string;
  tokenHash: string;
  expiresAt: string;
  acceptedAt: string | null;
}

export function canAcceptTeamInvitation(
  invitation: TeamInvitationState,
  authenticatedEmail: string,
  tokenHash: string,
  now = Date.now(),
): boolean {
  const expiresAt = Date.parse(invitation.expiresAt);
  return Boolean(
    invitation.acceptedAt === null
      && Number.isFinite(expiresAt)
      && expiresAt > now
      && invitation.tokenHash === tokenHash
      && invitation.email.trim().toLowerCase() === authenticatedEmail.trim().toLowerCase(),
  );
}