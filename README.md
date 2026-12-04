# NARY LifeLink

## Run

Open `index.html` directly in a browser. Sign-in uses the fixed access details shown on the login page; no authentication server or account database is required.

The optional donor registry API can be started with `python server.py`. It stores donor records in `~/.nary-lifelink/registry.sqlite3` by default.

## Pages

- `index.html` — landing page, search, compatibility, live sections and education preview
- `find-donor.html` — filters, compatible matches, sorting, pagination and masked demo contacts
- `blood-banks.html` — 25 banks, stock levels, filters and a CSS/SVG map
- `request-blood.html` — validated four-step emergency request, local matching and WhatsApp message drafts for opted-in donors (the user confirms sending)
- `become-donor.html` — eligibility preview, registration, localStorage profile, WhatsApp contact consent and printable card
- `login.html` — account creation and sign-in
- `dashboard.html` — signed-in profile, donor readiness and local requests
- `guide.html` — emergency steps, compatibility, scenarios, components, myths and FAQ

## Site data

`js/data.js` contains fictional donors, blood banks, requests, testimonials and FAQs. The phone numbers use non-real `90000 XXXXX`-style patterns. The fixed site-access password is checked in the browser and is not stored. Theme, language, donor profiles and local requests remain in browser storage.

Data is stored in localStorage keys:

- `lifelink_theme`
- `lifelink_lang`
- `lifelink_requests`
- `lifelink_new_donor`
- `lifelink_user`
- `lifelink_available`

## Structure

- `css/style.css` — design tokens, responsive layout and components
- `css/animations.css` — motion, stock bars, drawer and form animations
- `js/app.js` — shared navigation, footer, theme, SOS modal and toasts
- `js/data.js` — realistic demo datasets and helper functions
- `js/search.js` — search utilities
- `js/forms.js` — validation and local persistence helpers
- `js/animations.js` — reveal, counters, canvas particles, tilt and cursor effects

## Further production work

The local server stores accounts in SQLite. Before deploying to a public network, add:

- Authentication: Firebase Authentication, Supabase Auth or a hosted identity provider
- Donors and requests: Firestore, PostgreSQL/Supabase or a REST API
- Real-time alerts: Firebase Messaging, Web Push or server-sent events
- File and verification storage: object storage with signed uploads
- Geolocation: an approved geocoding and routing provider
- Emergency calls and WhatsApp: local carrier integrations and verified business APIs

Before production use, add hospital/operator verification, abuse prevention, consent controls, audit logging, privacy notices and a medical-safety review. NARY LifeLink must never replace emergency services or clinical blood-bank procedures.
