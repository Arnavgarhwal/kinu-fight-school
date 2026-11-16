# Keeayo Academy: complete the remaining website and admin work

## Outcome
Finish the remaining items across both uploaded briefs while preserving the existing public-site look, using only real owner-provided records, and protecting personal data and account access.

## Work plan
1. **Establish the current state:** reconcile the existing routes, Cloud policies, project health, and both briefs; fix verified build/type issues without redesigning the existing public site.
2. **Show real instructors:** publish the named coaches and the existing head-coach photo/details supplied in the brief; keep the homepage list connected to real Cloud records and avoid invented biographies or additional staff.
3. **Secure accounts and admin access:** replace the shared-secret login with invited Cloud accounts, separate roles, server-enforced permissions, password setup/reset, lockout, inactivity sign-out, and two-step verification for the private owner account. Use the latest requested owner username, but never save the password supplied in chat; the owner chooses a password through a secure setup link. Do not create a privileged account through an unprotected public path.
4. **Complete operations and content tools:** build permission-checked inquiry, waiver, complaint, team, account, audit, settings, coach, dojo, timetable, and announcement workflows with live updates where supported; keep private records inaccessible to anonymous visitors.
5. **Complete public brief requirements:** finish the requested legal pages, consent and submission forms, footer links and policies, sitemap/robots behavior, dojo/instructor display, and other explicitly listed public-site items while maintaining current styling and avoiding payments, invented data, and prohibited health advice.
6. **Verify and report:** run the available build/tests, inspect security and runtime signals, and exercise public/admin flows with real data and a valid account when available. Report email, account-owner, and other external-service checks that cannot be completed here rather than claiming success.

## Technical details
- Keep the existing TanStack Start routes and Lovable Cloud boundaries; perform private operations in authenticated server functions and enforce access in database policies plus server-side checks.
- Apply schema changes through Lovable Database migrations, with explicit grants and row-level security; never expose private inquiries, waivers, complaints, account rows, or developer-only data through anonymous queries.
- Provision owner/admin accounts only through a verified, invitation-based setup path. Do not use credentials supplied in chat or add secret values to source control.
- Use only the named coach details and existing photo supplied by the owner; if the configured email service cannot send invitations, leave account activation pending and report the exact next step.