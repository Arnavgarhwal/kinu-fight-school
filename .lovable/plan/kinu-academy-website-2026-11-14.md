# Kinu Academy website

## Build
- Create a bold, dark Kinu Academy home page inspired by the reference site's academy storytelling and training-program layout, using the two uploaded videos as muted looping backgrounds.
- Add responsive navigation, six martial-arts program cards, a filterable weekly timetable, location information, instructor placeholders, and a trial inquiry form.
- Store form entries securely in Lovable Cloud and provide a protected `/admin` dashboard to review, update, delete, and open WhatsApp replies for inquiries.
- Add a floating WhatsApp contact action, with a clear fallback until the academy supplies its number.
- Add unique page metadata and verify the public page, form submission, protected dashboard, and responsive layout.

## Technical details
- Use TanStack Start routes and server functions with a server-checked encrypted session for the requested shared admin login; never place credentials in browser code.
- Keep inquiry PII behind server-side admin authorization and enable database row security. Use a short-interval refresh for the admin list so new entries appear without exposing leads to anonymous browser queries.
- Treat placeholder schedule, location, coach, and WhatsApp details as draft content; label unknown values so they can be replaced.
