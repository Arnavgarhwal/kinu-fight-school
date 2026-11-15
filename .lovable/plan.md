# Keeayo Academy: secure admin setup and completion

## Outcome
Complete the uploaded checklist in order, retaining the existing public-site design and protecting contact details, account data, and passwords. Use real Cloud data only; do not invent public content or seed substitute accounts.

## Delivery stages
1. **Audit and quality repair:** keep the documented Cloud findings; fix the current lint/type/build problems without changing the public site’s appearance; confirm a clean production build.
2. **Accounts and secure sign-in:** enable the selected account flow, build the invited-account and profile workflow, enforce roles and staff permissions in database policies and server checks, replace the shared admin credential, then add password setup/reset, username login, failure lockout, idle sign-out, and developer two-step verification. Keep the team’s email addresses and passwords out of source and chat. Send invitations only after the flow is ready, and verify delivery rather than claiming an email was sent without evidence.
3. **Operations dashboard:** add real inquiry summaries and charts, filters/search/details, status and private-note updates, permission-gated deletion/export, waiver and complaint views, and protected live updates; add the missing policy/index/publication pieces where needed.
4. **Content management:** connect real coaches, dojos, timetables, and scheduled announcements to manager screens and the existing public pages. Preserve current styling and avoid fabricated record content.
5. **Team and account controls:** complete team invitations/permissions, profile and account changes, protected audit history, and developer-only data/settings tools.
6. **Verification:** test the central public and signed-in flows available in this environment, inspect database security and runtime/build signals, and report passed checks plus any owner-only or email-provider limitation.

## Technical details
- Keep the TanStack Start route structure; place privileged operations in protected server functions and use Lovable Cloud Auth and database RLS as the security boundaries.
- Use additive, explicitly granted, RLS-protected migrations for any schema/policy/index/realtime changes; never expose private inquiries to anonymous reads.
- Preserve the configured Cloud bearer middleware and generated integration files. Keep account creation behind verified developer authorization; do not bootstrap a privileged account through an unprotected public call.
- The request to replace three existing secrets is not part of an unapproved retry: its secure form was declined. Do not expose, invent, or add their values to project files.

## Current limits to validate
- The audited backend has no auth users and no business rows; live account setup and email delivery must be verified against the real configured auth/email service.
- Existing baseline lint has substantial formatting errors and the production build has not yet been verified.
