# Roadmap — Keeayo Academy remix

- [x] Audit current app and Lovable Cloud: 18 public tables with RLS, empty inquiry/content tables, no auth users, private `site-media` bucket, no realtime publication, one public helper function, and an unfinished shared-secret admin login.
- [x] Confirm profile data is needed for team accounts.
- [ ] Finish Step 0: resolve baseline lint/type/build errors, preserve public design, and verify the production build.
- [ ] Step 1: replace shared-credential login with real invited accounts, roles, profile data, lockout, inactivity sign-out, password setup/reset, and mandatory developer two-step verification.
- [ ] Step 2: build private, permission-checked inquiry dashboard, live updates, summary/chart, waiver and complaint views, search/filter, export, notes, status updates, and deletion.
- [ ] Step 3: finish real-data coaches, dojo, timetable, and announcement managers while preserving public-site design.
- [ ] Step 4: finish team permissions, invitations, account settings, audit history, and developer-only controls.
- [ ] Step 5: test the available account/email flows and admin permissions in the browser; report any external email or owner-only step that cannot be verified.
- [ ] Pending from the prior request: KINU_ADMIN_USERNAME, KINU_ADMIN_PASSWORD, and SESSION_SECRET were not changed because the secure form was declined; never place secret values in chat or source files.
