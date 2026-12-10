# API contract

This document records the current backend controller and DTO contracts. JSON
examples are illustrative; UUIDs, clinic values, dates, and tokens vary at
runtime.

## `POST /api/auth/login`

Success response: **200**. `accessToken` and `token` contain the same JWT.

| Field | Type |
| --- | --- |
| `accessToken` | string |
| `token` | string |
| `tokenType` | string |
| `expiresIn` | integer (seconds) |
| `role` | `"DOCTOR"`, `"RECEPTIONIST"`, or `"SUPER_ADMIN"` |
| `doctorName` | string for doctor logins |
| `clinicId` | UUID or `null` |
| `clinicName` | string or `null` |
| `clinicSlug` | string or `null` |
| `planExpired` | boolean or `null` |
| `daysLeft` | integer or `null` |
| `plan` | string or `null` (optional; plan name shown in the expired-plan modal) |

```json
{
  "accessToken": "<JWT>",
  "token": "<JWT>",
  "tokenType": "Bearer",
  "expiresIn": 3600,
  "role": "DOCTOR",
  "doctorName": "Dr. Asha Patel",
  "clinicId": "123e4567-e89b-12d3-a456-426614174000",
  "clinicName": "Example Dental",
  "clinicSlug": "example-dental",
  "planExpired": false,
  "daysLeft": 18
}
```

For super-admin, clinic fields are `null`; `daysLeft` is also `null` when no
plan expiry date is set. A suspended or expired clinic, or a plan expiry date
before today in Asia/Kolkata, sets `planExpired` to `true`.
Clinic staff must receive their clinic's slug in `clinicSlug`.

## `GET /api/public/clinics/{slug}`

Success response: **200**.

| Field | Type |
| --- | --- |
| `name` | string or `null` |
| `logoUrl` | string or `null` |
| `phone` | string or `null` |
| `address` | string or `null` |
| `bookingAvailable` | boolean |
| `message` | string |
| `bookingOpensAt` | ISO-8601 datetime string or `null` |
| `shifts` | array of shift objects |

Each shift has `name: "MORNING" | "EVENING"`, `start: string`, and `end:
string`. The start/end values are local times.

```json
{
  "name": "Example Dental",
  "logoUrl": null,
  "phone": "+91-9876543210",
  "address": "12 Example Road",
  "bookingAvailable": true,
  "message": "",
  "bookingOpensAt": null,
  "shifts": [
    { "name": "MORNING", "start": "09:00:00", "end": "13:00:00" },
    { "name": "EVENING", "start": "17:00:00", "end": "21:00:00" }
  ]
}
```

## `POST /api/public/clinics/{slug}/appointments`

Success response: **201**. This request has the same shape as
`POST /api/public/bookings`.

| Request field | Type |
| --- | --- |
| `sessionId` | string (session UUID, `"MORNING"`, or `"EVENING"`) |
| `patientName` | string |
| `phone` | string |
| `address` | string, optional |

```json
{
  "sessionId": "123e4567-e89b-12d3-a456-426614174001",
  "patientName": "Asha Patel",
  "phone": "9876543210",
  "address": "12 Example Road"
}
```

The response contains `bookingId: UUID`, `tokenNo: integer`, and `session`:

```json
{
  "bookingId": "123e4567-e89b-12d3-a456-426614174002",
  "tokenNo": 1,
  "session": {
    "sessionId": "123e4567-e89b-12d3-a456-426614174001",
    "type": "MORNING",
    "date": "2026-11-29",
    "startTime": "09:00:00",
    "endTime": "13:00:00"
  }
}
```

The `session` fields are `sessionId: UUID`, `type: "MORNING" | "EVENING"`,
`date: YYYY-MM-DD`, and `startTime`/`endTime: local-time strings`.

## `GET` and `PUT /api/clinic/settings`

Both return **200** with the same settings object. `GET` has no request body;
`PUT` accepts the fields shown below. Times are local to Asia/Kolkata.

| Field | Type |
| --- | --- |
| `morningStart` | local-time string |
| `morningEnd` | local-time string |
| `eveningStart` | local-time string |
| `eveningEnd` | local-time string |
| `maxPerShift` | positive integer |
| `avgMinutesPerPatient` | positive integer |
| `bookingOpenTime` | local-time string |
| `bookingEnabled` | boolean |

```json
{
  "morningStart": "09:00:00",
  "morningEnd": "13:00:00",
  "eveningStart": "17:00:00",
  "eveningEnd": "21:00:00",
  "maxPerShift": 20,
  "avgMinutesPerPatient": 15,
  "bookingOpenTime": "08:00:00",
  "bookingEnabled": true
}
```

Clinic staff can read settings; only doctors can update them.

## `GET /api/admin/clinics`

Success response: **200**. Returns an array of clinic objects:

| Field | Type |
| --- | --- |
| `id` | UUID |
| `name` | string |
| `slug` | string |
| `address` | string or `null` |
| `phone` | string or `null` |
| `status` | `"ACTIVE"`, `"SUSPENDED"`, or `"EXPIRED"` |
| `plan` | string |
| `planExpiryDate` | `YYYY-MM-DD` string or `null` |
| `messagingEnabled` | boolean |
| `appointmentsThisMonth` | integer |
| `doctors` | array of doctor objects |

Each doctor has `id: UUID`, `name: string`, `email: string`, and `active: boolean`.

```json
[
  {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "name": "Example Dental",
    "slug": "example-dental",
    "address": "12 Example Road",
    "phone": "+91-9876543210",
    "status": "ACTIVE",
    "plan": "BASIC",
    "planExpiryDate": "2027-11-29",
    "messagingEnabled": true,
    "appointmentsThisMonth": 42,
    "doctors": [
      {
        "id": "123e4567-e89b-12d3-a456-426614174003",
        "name": "Dr. Example",
        "email": "doctor@example.com",
        "active": true
      }
    ]
  }
]
```

## `POST /api/admin/clinics`

Success response: **201**. Request:

| Field | Type |
| --- | --- |
| `name` | string |
| `slug` | string (lowercase letters, digits, and hyphens) |
| `address` | string, optional (maximum 500 characters) |
| `phone` | string, optional (maximum 30 characters) |
| `plan` | string |
| `planExpiryDate` | `YYYY-MM-DD` string or `null` |
| `doctorName` | string |
| `doctorEmail` | email string |
| `tempPassword` | string |
| `bookingOpenTime` | local-time string |
| `sessions` | array of initial session objects |

Each initial session has `type: "MORNING" | "EVENING"`, `startTime` and
`endTime` as local-time strings, and `maxAppointments` as a positive integer.
Clinic creation initializes the clinic with the supplied booking-open time and
session schedule.

```json
{
  "name": "Example Dental",
  "slug": "example-dental",
  "address": "12 Example Road",
  "phone": "+91-9876543210",
  "plan": "BASIC",
  "planExpiryDate": "2027-11-29",
  "doctorName": "Dr. Asha Patel",
  "doctorEmail": "asha@example.test",
  "tempPassword": "temporary-password",
  "bookingOpenTime": "08:00",
  "sessions": [
    {
      "type": "MORNING",
      "startTime": "09:00",
      "endTime": "13:00",
      "maxAppointments": 20
    },
    {
      "type": "EVENING",
      "startTime": "17:00",
      "endTime": "21:00",
      "maxAppointments": 20
    }
  ]
}
```

The response is a clinic object with the same shape as an item returned by
`GET /api/admin/clinics`.

## `PATCH /api/admin/clinics/{id}/status`

Success response: **200**, with a clinic object. Request:

```json
{ "status": "SUSPENDED" }
```

Allowed values are `"ACTIVE"` and `"SUSPENDED"`; `"EXPIRED"` is rejected.

## `PATCH /api/admin/clinics/{id}/plan`

Success response: **200**, with a clinic object. Request:

```json
{
  "plan": "PREMIUM",
  "planExpiryDate": "2027-11-29",
  "messagingEnabled": true
}
```

`plan` is a string, `planExpiryDate` is a date string or `null`, and
`messagingEnabled` is a boolean.

## `PATCH /api/admin/clinics/{clinicId}/doctors/{doctorId}`

Success response: **200**. Send only the fields being changed. Request:

| Field | Type | Optional |
| --- | --- | --- |
| `email` | string | yes |
| `password` | string (max 72 UTF-8 bytes) | yes |

```json
{
  "email": "doctor@example.com",
  "password": "new-password"
}
```

Response contains the updated doctor's id, name, email, and active status (not password):

```json
{
  "id": "123e4567-e89b-12d3-a456-426614174003",
  "name": "Dr. Example",
  "email": "doctor@example.com",
  "active": true
}
```

Errors: **401** unauthorized, **403** forbidden, **404** clinic or doctor not found, **409** duplicate email.

## Error responses

Application-defined errors use this JSON shape:

```json
{ "code": "ERROR_CODE", "message": "Description." }
```

| Error | Status | Body |
| --- | ---: | --- |
| Clinic not found | 404 | `{"code":"NOT_FOUND","message":"Clinic not found."}` |
| Doctor not found | 404 | `{"code":"NOT_FOUND","message":"Doctor not found."}` |
| Duplicate email | 409 | `{"code":"DUPLICATE_EMAIL","message":"Email already in use."}` |
| Booking unavailable | 403 | `{"code":"BOOKING_UNAVAILABLE","message":"Booking is temporarily unavailable"}` |

The booking-unavailable message is dynamic. Depending on clinic/session
availability it may be `"Booking is temporarily unavailable"`,
`"Bookings are closed for today"`, or `"Bookings open at 9:00 AM"`.

There is no dedicated plan-expired error code or body. Login succeeds with
`planExpired: true`; when an expired plan makes booking unavailable, an
appointment request returns the `BOOKING_UNAVAILABLE` error above.

Role-based forbidden responses (for example, a non-super-admin accessing
`/api/admin/**`, or a receptionist updating settings) have status **403**.
The backend does not define a project-specific JSON body for these
Spring Security denials, so their body is not a stable `ApiError` response.
