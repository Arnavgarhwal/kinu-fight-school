export interface OwnerSetupState {
  ownerEmail: string | null;
  ownerUsername: string | null;
  invitationSent: boolean;
  setupTokenHash: string | null;
  passwordSetAt: string | null;
  completedAt: string | null;
  hasSuperAdmin: boolean;
}

export function canSendOwnerSetupInvitation(state: OwnerSetupState): boolean {
  return Boolean(
    state.ownerEmail?.trim()
      && state.ownerUsername?.trim()
      && !state.invitationSent
      && !state.completedAt
      && !state.hasSuperAdmin,
  );
}

export function isValidOwnerSetupInvitation(
  state: OwnerSetupState,
  authenticatedEmail: string,
  tokenHash: string,
): boolean {
  return Boolean(
    state.ownerEmail
      && state.ownerUsername
      && state.invitationSent
      && !state.completedAt
      && !state.hasSuperAdmin
      && state.setupTokenHash
      && state.setupTokenHash === tokenHash
      && state.ownerEmail.trim().toLowerCase() === authenticatedEmail.trim().toLowerCase()
  );
}

export function canCompleteOwnerSetup(
  state: OwnerSetupState,
  authenticatedEmail: string,
  tokenHash: string,
  mfaVerified: boolean,
): boolean {
  return isValidOwnerSetupInvitation(state, authenticatedEmail, tokenHash) && Boolean(state.passwordSetAt) && mfaVerified;
}