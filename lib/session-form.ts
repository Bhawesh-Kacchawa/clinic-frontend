/** Editable fields of a clinic session, as the Sessions form holds them. */
export type SessionForm = {
  startTime: string;
  endTime: string;
  maxAppointments: string;
  bookingOpensAt: string;
};

/** ISO timestamp → value for an <input type="datetime-local"> in local time. */
export function toLocalDateTime(value?: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

/** Session form → request body fields for creating or updating a session. */
export function toPayload(form: SessionForm) {
  const payload: {
    startTime: string;
    endTime: string;
    maxAppointments: number;
    bookingOpensAt?: string;
  } = {
    startTime: form.startTime,
    endTime: form.endTime,
    maxAppointments: Number(form.maxAppointments),
  };
  if (form.bookingOpensAt) {
    payload.bookingOpensAt = new Date(form.bookingOpensAt).toISOString();
  }
  return payload;
}
