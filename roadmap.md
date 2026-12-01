# Roadmap — Keeayo Academy remix

- [x] Audit current app and Lovable Cloud: 18 public tables, RLS coverage, empty inquiry/content tables, no auth users, private `site-media` bucket, no realtime publication, and unfinished shared-secret admin login.
- [x] Confirm profile data is needed for team accounts.
- [ ] Finish Step 0: resolve baseline lint/type/build errors, preserve public design, and verify the production build.
- [ ] Step 1: replace shared-credential login with real invited accounts, roles, profile data, lockout, inactivity sign-out, password setup/reset, and mandatory developer two-step verification.
- [ ] Step 2: build private, permission-checked inquiry dashboard, live updates, summary/chart, filters/search/details, status/notes, exports, waivers, complaints, and deletion.
- [ ] Step 3: finish real-data coaches, dojos, timetables, and announcements; show instructors/coaches from the database.
- [ ] Step 4: finish team permissions, invitations, account settings, audit history, and developer-only controls.
- [ ] Step 5: test public and signed-in flows; report unavailable email or owner-only checks.
- [ ] Review both uploaded website briefs and align the remaining work to their requested scope.
- [ ] Pending prior request: KINU_ADMIN_USERNAME, KINU_ADMIN_PASSWORD, and SESSION_SECRET were not changed because the secure form was declined; never place secret values in chat or source files.
- [ ] Current request: add coach experience and editable contact details, populate only owner-provided coach identities, and build secure role-specific admin/owner panels with authenticator verification and one-time email setup for arnavgarhwal@gmail.com; do not use passwords shared in chat.
- [x] New request: diagnose and fix the latest preview build failure before continuing other work.
- [ ] Update KINU_ADMIN_USERNAME, KINU_ADMIN_PASSWORD, SESSION_SECRET — blocked: secure form declined again; user can set them in Project Settings → Secrets.
- [x] Owner approved arnavgarhwal@gmail.com as the one-time private owner setup invitation destination.
- [x] Restore the approved owner setup state and send a fresh one-time link using the current preview address.
- [x] Fix invitation deep links rendering the admin sign-in page; preserve the owner and team password setup flows on their own screen.
- [ ] Owner setup completion: open the newest email, create a private password, and enroll Google Authenticator.
