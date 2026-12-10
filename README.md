# Clinic frontend

## Run locally

<<<<<<< HEAD
Start the backend on `http://localhost:8080`, then start the app:
=======
Set `NEXT_PUBLIC_API_BASE_URL` to the backend origin (for example,
<<<<<<< HEAD
`http://localhost:8080`) and `NEXT_PUBLIC_SITE_URL` to the public frontend
origin (for example, `http://localhost:3000`), then start the app:
>>>>>>> multi-clinic
=======
`http://localhost:8080`), `NEXT_PUBLIC_SITE_URL` to the public frontend
origin (for example, `http://localhost:3000`), and `NEXT_PUBLIC_CLINIC_SLUG`
to the clinic slug shown on the homepage, then start the app:
>>>>>>> multi-clinic

```sh
npm install
npm run dev
```

Production builds use `https://clinic-backend-w9g6.onrender.com` by default.
Set the server-side `API_URL` to override the backend in either environment.
For compatibility, `NEXT_PUBLIC_API_URL` can also override the development
backend; it is ignored in production. Restart the frontend after changing
environment variables.

The app currently provides:

- `/login` — sign in; super-admins go to `/superadmin`, doctors to `/dashboard`,
  and receptionists to `/dashboard/queue`.
- `/dashboard` — the doctor dashboard entry; currently redirects to the live queue.
- `/dashboard/sessions` — create/edit Morning and Evening sessions and manage booking status.
- `/dashboard/settings` — doctor-only clinic hours, booking limits, and booking availability.
- `/superadmin` — super-admin clinic listing, creation, status, plan, and messaging management.
- `/dashboard/queue` — manage and monitor the selected session's patient queue.
- `/dashboard/patients` — view patient bookings by date.
- `/dashboard/patient-display` — staff-authenticated, read-only queue display for patients.
- `/c/{slug}` — today's sessions, booking availability, and booked capacity.
- `/c/{slug}/bookings` — today's clinic booking list.
- `/t/{bookingId}` — a booking's token and queue details.

New confirmation links include the clinic slug so “Back to home” returns to that
clinic. Older links without a clinic slug do not offer a clinic home link.

For new bookings, the confirmation page saves the patient name and appointment
date and session times from the booking response in the booking browser. These
details and the downloadable text token are unavailable on other devices or for
older bookings; the token number and queue information still come from the API.
The downloaded file contains the patient name and should be kept private.
Saved appointment details are not updated if a session changes, and the text
file is not proof of booking; staff should verify it against the queue.

The login route sends credentials to `POST /api/auth/login` on the backend
using `{ "email": "...", "password": "..." }`. The backend should return a
`token` field containing the JWT plus `role`, `clinicId`, `clinicName`, `clinicSlug`,
`planExpired`, and `daysLeft`. The frontend stores the JWT in an HTTP-only,
SameSite=Lax cookie and returns the account fields (not the token) in its login
response. All server-side API requests and the API proxy use
`NEXT_PUBLIC_API_BASE_URL` as their backend origin. Browser requests continue
to use the same-origin proxy so the HTTP-only auth cookie is forwarded safely.
The login route also stores `role`, `clinicId`, `clinicName`, `clinicSlug`, `planExpired`,
and `daysLeft` in an HTTP-only `account_metadata` cookie, together with the
login response's `doctorName` when supplied and the submitted sign-in email.
The sidebar profile shows these details; older sessions must sign in again to
populate them. If the backend does not return `doctorName`, it is shown as unavailable.
Log out clears both cookies and returns to the login page; it does not revoke
the JWT on the backend.

When login reports an expired plan, the dashboard displays a blocking renewal
notice instead of its contents. Staff must contact support and sign in again
after renewal to refresh the plan status. The plan name is shown when the login
response includes an optional `plan` string; otherwise it is shown as
unavailable. The "Contact now" button links to `NEXT_PUBLIC_SUPPORT_CONTACT_URL`
(a `tel:`, `mailto:` or `https:` URL). This is a frontend restriction based on
the status at login, not API authorization; the backend must enforce plan
restrictions, including expiry during an existing session.

The API proxy also exposes `GET /api/public/clinics/{slug}` and
`POST /api/public/clinics/{slug}/appointments` without authentication.
Existing clinic-session booking pages continue to use their current
`/sessions` and `/api/public/bookings` flow. Authenticated requests to
`GET|PUT /api/clinic/settings` and the `GET|POST /api/admin/clinics` and
`PATCH /api/admin/clinics/{id}/status|plan` endpoints forward the JWT from the
HTTP-only cookie. Clinic and super-admin authorization must be enforced by the
backend; the proxy only verifies that a token cookie is present.
Page routing uses the stored account role for navigation and is not an
authorization boundary; the backend must validate the JWT and enforce roles.

Session management uses the signed-in clinic's slug for
`GET /api/public/clinics/{clinicSlug}/sessions` to load current sessions,
`POST /api/clinics/{clinicSlug}/sessions` to create one,
`PUT /api/clinics/{clinicSlug}/sessions/{MORNING|EVENING}` to edit one, and
`PATCH /api/clinics/{clinicSlug}/sessions/{MORNING|EVENING}/status` with a
`bookingStatus` of `OPEN`, `PAUSED`, or `CLOSED` to update booking availability.
Management requests forward the JWT as a bearer token on the server.
Staff signed in before their account metadata included the slug must sign in
again to manage sessions.

The patient list uses `GET /api/staff/bookings?date=YYYY-MM-DD` with the staff
JWT. It defaults to today's date in the clinic's Asia/Kolkata time zone.
The patient history and live queue display the `address` returned in each
staff booking; missing addresses are shown as a dash.

The queue page reads the signed-in clinic's bookings and refreshes every 10
seconds. Queue actions use
`POST /api/clinics/{clinicSlug}/sessions/{MORNING|EVENING}/call-next`
and `/undo`, and update individual bookings with
`PATCH /api/clinics/{clinicSlug}/bookings/{bookingId}/status` using a `status`
of `SERVING`, `SKIPPED`, `WAITING`, or `NO_SHOW`. Walk-ins use
`POST /api/public/clinics/{clinicSlug}/appointments` with the signed-in clinic's
slug. The queue-management endpoints should require the JWT; the proxy forwards
it from the HTTP-only cookie.

Open the patient display on a staff-signed-in shared screen from the dashboard navigation.
Choose "Open waiting room screen" to show the queue without staff navigation.
Use the session selector on that screen to show all sessions, Morning, or Evening.
It refreshes every 10 seconds and receives only patient names, tokens, masked
phone numbers, sessions, and statuses from the frontend server. Phone numbers
show only the first two and last four digits; numbers with eight or fewer
digits are fully masked. The Indian country code is omitted before masking.
This is a kiosk view, not a public
link: the signed-in browser still has staff access to the underlying APIs, so
the screen and browser should be secured against patient interaction.
