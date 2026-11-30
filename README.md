# NARY LifeLink

NARY LifeLink is a production-quality static demo for a blood-donor and blood-seeker emergency portal. It runs entirely in the browser with HTML5, CSS3 and vanilla JavaScript.

## Run

Open `index.html` directly in a modern browser. No server, build step or package installation is required.

## Pages

- `index.html` — landing page, search, compatibility, live sections and education preview
- `find-donor.html` — filters, compatible matches, sorting, pagination and masked demo contacts
- `blood-banks.html` — 25 banks, stock levels, filters and a CSS/SVG map
- `request-blood.html` — validated four-step emergency request and local matching
- `become-donor.html` — eligibility preview, registration, localStorage profile and printable card
- `dashboard.html` — fake local login, profile, chart, requests and availability switch
- `guide.html` — emergency steps, compatibility, scenarios, components, myths and FAQ

## Demo data

`js/data.js` contains fictional donors, blood banks, requests, testimonials and FAQs. The phone numbers use non-real `90000 XXXXX`-style patterns. No profile, request or login is transmitted outside the browser.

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

## Extending with a backend

Replace localStorage saves and static arrays with authenticated API calls. Recommended architecture:

- Authentication: Firebase Authentication, Supabase Auth or a hosted identity provider
- Donors and requests: Firestore, PostgreSQL/Supabase or a REST API
- Real-time alerts: Firebase Messaging, Web Push or server-sent events
- File and verification storage: object storage with signed uploads
- Geolocation: an approved geocoding and routing provider
- Emergency calls and WhatsApp: local carrier integrations and verified business APIs

Before production use, add hospital/operator verification, abuse prevention, consent controls, audit logging, privacy notices and a medical-safety review. NARY LifeLink must never replace emergency services or clinical blood-bank procedures.
