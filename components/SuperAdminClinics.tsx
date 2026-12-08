"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { apiFetch } from "@/lib/api";

type ClinicStatus = "ACTIVE" | "SUSPENDED" | "EXPIRED";
type StatusFilter = "ALL" | ClinicStatus;
type SessionType = "MORNING" | "EVENING";

type SessionSchedule = {
  startTime: string;
  endTime: string;
  maxAppointments: string;
};

type Doctor = {
  id: string;
  name: string;
  email: string;
  active: boolean;
};

type AdminClinic = {
  id: string;
  name: string;
  address?: string | null;
  phone?: string | null;
  doctorEmail?: string | null;
  slug: string;
  status: ClinicStatus;
  plan: string;
  planExpiryDate: string | null;
  messagingEnabled: boolean;
  appointmentsThisMonth: number;
  doctors?: Doctor[];
};

type CreateClinicValues = {
  name: string;
  address: string;
  phone: string;
  slug: string;
  plan: string;
  planExpiryDate: string;
  doctorName: string;
  doctorEmail: string;
  tempPassword: string;
  bookingOpenTime: string;
  sessions: Record<SessionType, SessionSchedule>;
};

type PlanValues = {
  plan: string;
  planExpiryDate: string;
  messagingEnabled: boolean;
};

type DoctorEditValues = {
  email: string;
  password: string;
};

type Toast = {
  type: "success" | "error";
  message: string;
};

const emptyCreateForm: CreateClinicValues = {
  name: "",
  address: "",
  phone: "",
  slug: "",
  plan: "BASIC",
  planExpiryDate: "",
  doctorName: "",
  doctorEmail: "",
  tempPassword: "",
  bookingOpenTime: "08:00",
  sessions: {
    MORNING: {
      startTime: "09:00",
      endTime: "13:00",
      maxAppointments: "20",
    },
    EVENING: {
      startTime: "17:00",
      endTime: "21:00",
      maxAppointments: "20",
    },
  },
};

const sessionTypes: SessionType[] = ["MORNING", "EVENING"];
const sessionLabels: Record<SessionType, string> = {
  MORNING: "Morning",
  EVENING: "Evening",
};

const emptyDoctorForm: DoctorEditValues = {
  email: "",
  password: "",
};

const inputClassName =
  "mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100";

function slugFromName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function getPasswordByteLength(password: string): number {
  return new TextEncoder().encode(password).length;
}

export function SuperAdminClinics() {
  const [clinics, setClinics] = useState<AdminClinic[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createValues, setCreateValues] = useState(emptyCreateForm);
  const [slugTouched, setSlugTouched] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [planFilter, setPlanFilter] = useState("ALL");
  const [expandedClinicId, setExpandedClinicId] = useState<string | null>(null);
  const [planClinic, setPlanClinic] = useState<AdminClinic | null>(null);
  const [planValues, setPlanValues] = useState<PlanValues>({
    plan: "BASIC",
    planExpiryDate: "",
    messagingEnabled: false,
  });
  const [bookingClinic, setBookingClinic] = useState<AdminClinic | null>(null);
  const [siteOrigin, setSiteOrigin] = useState(
    () => process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ?? "",
  );
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [editingClinicId, setEditingClinicId] = useState<string | null>(null);
  const [doctorValues, setDoctorValues] = useState(emptyDoctorForm);
  const createDialogRef = useRef<HTMLDialogElement>(null);
  const planDialogRef = useRef<HTMLDialogElement>(null);
  const bookingDialogRef = useRef<HTMLDialogElement>(null);
  const editDialogRef = useRef<HTMLDialogElement>(null);

  const planOptions = useMemo(
    () =>
      Array.from(
        new Set([
          "BASIC",
          "PREMIUM",
          ...clinics.map((clinic) => clinic.plan.trim()).filter(Boolean),
        ]),
      ).sort((left, right) => {
        if (left === "BASIC") return -1;
        if (right === "BASIC") return 1;
        if (left === "PREMIUM") return -1;
        if (right === "PREMIUM") return 1;
        return left.localeCompare(right);
      }),
    [clinics],
  );
  const filteredClinics = useMemo(
    () =>
      clinics.filter(
        (clinic) =>
          (statusFilter === "ALL" || clinic.status === statusFilter) &&
          (planFilter === "ALL" || clinic.plan === planFilter),
      ),
    [clinics, planFilter, statusFilter],
  );
  const bookingLink = bookingClinic && siteOrigin
    ? `${siteOrigin}/c/${encodeURIComponent(bookingClinic.slug)}`
    : "";

  const refreshClinics = useCallback(async (): Promise<boolean> => {
    setLoading(true);
    setLoadError(null);
    try {
      const result = await apiFetch<AdminClinic[]>("/api/admin/clinics", {
        cache: "no-store",
      });
      if (!Array.isArray(result)) {
        throw new Error("The API returned an invalid clinic list.");
      }
      setClinics(result);
      return true;
    } catch (error) {
      const message = errorMessage(error, "Unable to load clinics.");
      setLoadError(message);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshClinics();
  }, [refreshClinics]);

  useEffect(() => {
    const dialog = createDialogRef.current;
    if (!dialog) return;
    if (createOpen && !dialog.open) dialog.showModal();
    else if (!createOpen && dialog.open) dialog.close();
  }, [createOpen]);

  useEffect(() => {
    const dialog = planDialogRef.current;
    if (!dialog) return;
    if (planClinic && !dialog.open) dialog.showModal();
    else if (!planClinic && dialog.open) dialog.close();
  }, [planClinic]);

  useEffect(() => {
    const dialog = bookingDialogRef.current;
    if (!dialog) return;
    if (bookingClinic && !dialog.open) dialog.showModal();
    else if (!bookingClinic && dialog.open) dialog.close();
  }, [bookingClinic]);

  useEffect(() => {
    const dialog = editDialogRef.current;
    if (!dialog) return;
    if (editingDoctor && editingClinicId && !dialog.open) dialog.showModal();
    else if ((!editingDoctor || !editingClinicId) && dialog.open) dialog.close();
  }, [editingDoctor, editingClinicId]);

  useEffect(() => {
    if (!siteOrigin) setSiteOrigin(window.location.origin);
  }, [siteOrigin]);

  useEffect(() => {
    if (!toast) return;
    const timeoutId = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [toast]);

  function openCreateDialog() {
    setCreateValues(emptyCreateForm);
    setSlugTouched(false);
    setCreateOpen(true);
  }

  function openPlanDialog(clinic: AdminClinic) {
    setPlanValues({
      plan: clinic.plan,
      planExpiryDate: clinic.planExpiryDate ?? "",
      messagingEnabled: clinic.messagingEnabled,
    });
    setPlanClinic(clinic);
  }

  function openEditDoctorDialog(clinic: AdminClinic, doctor: Doctor) {
    setEditingClinicId(clinic.id);
    setEditingDoctor(doctor);
    setDoctorValues({
      email: doctor.email,
      password: "",
    });
  }

  async function refreshAfterAction(successMessage: string) {
    const refreshed = await refreshClinics();
    setToast(
      refreshed
        ? { type: "success", message: successMessage }
        : {
            type: "error",
            message: `${successMessage} The clinic list could not be refreshed.`,
          },
    );
  }

  async function createClinic(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^[a-z0-9-]+$/.test(createValues.slug)) {
      setToast({
        type: "error",
        message: "Slug may contain only lowercase letters, numbers, and hyphens.",
      });
      return;
    }
    const invalidSession = sessionTypes.find((type) => {
      const session = createValues.sessions[type];
      const maxAppointments = Number(session.maxAppointments);
      return (
        !session.startTime ||
        !session.endTime ||
        session.startTime >= session.endTime ||
        !Number.isInteger(maxAppointments) ||
        maxAppointments < 1
      );
    });
    if (!createValues.bookingOpenTime || invalidSession) {
      setToast({
        type: "error",
        message: invalidSession
          ? `Enter valid hours and a positive patient limit for the ${sessionLabels[invalidSession].toLowerCase()} session.`
          : "Choose when appointments open.",
      });
      return;
    }

    setBusy(true);
    setToast(null);
    try {
      const { sessions, ...clinicValues } = createValues;
      await apiFetch<AdminClinic>("/api/admin/clinics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...clinicValues,
          planExpiryDate: createValues.planExpiryDate || null,
          sessions: sessionTypes.map((type) => ({
            type,
            startTime: sessions[type].startTime,
            endTime: sessions[type].endTime,
            maxAppointments: Number(sessions[type].maxAppointments),
          })),
        }),
      });
      setCreateOpen(false);
      await refreshAfterAction("Clinic created.");
    } catch (error) {
      setToast({
        type: "error",
        message: errorMessage(error, "Unable to create clinic."),
      });
    } finally {
      setBusy(false);
    }
  }

  async function updateStatus(clinic: AdminClinic) {
    const status = clinic.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    setBusy(true);
    setToast(null);
    try {
      await apiFetch<AdminClinic>(
        `/api/admin/clinics/${encodeURIComponent(clinic.id)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        },
      );
      await refreshAfterAction(
        `Clinic ${status === "ACTIVE" ? "activated" : "suspended"}.`,
      );
    } catch (error) {
      setToast({
        type: "error",
        message: errorMessage(error, "Unable to update clinic status."),
      });
    } finally {
      setBusy(false);
    }
  }

  async function updatePlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!planClinic) return;

    setBusy(true);
    setToast(null);
    try {
      await apiFetch<AdminClinic>(
        `/api/admin/clinics/${encodeURIComponent(planClinic.id)}/plan`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...planValues,
            planExpiryDate: planValues.planExpiryDate || null,
          }),
        },
      );
      setPlanClinic(null);
      await refreshAfterAction("Clinic plan updated.");
    } catch (error) {
      setToast({
        type: "error",
        message: errorMessage(error, "Unable to update clinic plan."),
      });
    } finally {
      setBusy(false);
    }
  }

  async function copyBookingLink() {
    if (!bookingLink) return;
    try {
      await navigator.clipboard.writeText(bookingLink);
      setToast({ type: "success", message: "Booking link copied." });
    } catch {
      setToast({ type: "error", message: "Unable to copy the booking link." });
    }
  }

  async function updateDoctor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingDoctor || !editingClinicId) return;

    if (doctorValues.password && getPasswordByteLength(doctorValues.password) > 72) {
      setToast({
        type: "error",
        message: "Password must not exceed 72 UTF-8 bytes.",
      });
      return;
    }

    const payload: Record<string, string> = {};
    if (doctorValues.email !== editingDoctor.email) {
      payload.email = doctorValues.email;
    }
    if (doctorValues.password) {
      payload.password = doctorValues.password;
    }

    if (Object.keys(payload).length === 0) {
      setToast({
        type: "error",
        message: "No changes to save.",
      });
      return;
    }

    setBusy(true);
    setToast(null);
    try {
      const updated = await apiFetch<Doctor>(
        `/api/admin/clinics/${encodeURIComponent(editingClinicId)}/doctors/${encodeURIComponent(editingDoctor.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      setEditingDoctor(updated);
      setDoctorValues({
        email: updated.email,
        password: "",
      });
      setToast({ type: "success", message: "Doctor updated." });
    } catch (error) {
      setToast({
        type: "error",
        message: errorMessage(error, "Unable to update doctor."),
      });
    } finally {
      setBusy(false);
    }
  }

  function downloadBookingQr() {
    const canvas = bookingDialogRef.current?.querySelector("canvas");
    if (!canvas || !bookingClinic) {
      setToast({ type: "error", message: "The QR code is not ready to download." });
      return;
    }

    try {
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = `${bookingClinic.slug}-booking-qr.png`;
      link.click();
    } catch {
      setToast({ type: "error", message: "Unable to download the QR code." });
    }
  }

  return (
    <>
      {toast && (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          className={`fixed right-4 top-4 z-[60] max-w-sm rounded-xl border p-4 text-sm shadow-lg ${
            toast.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {toast.message}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">Clinics</h2>
        <button
          type="button"
          onClick={openCreateDialog}
          disabled={busy}
          className="rounded-xl bg-cyan-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-800 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Create clinic
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-4">
        <label className="block text-sm font-medium text-slate-700">
           <span className="ml-2"> Status : </span> 
          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as StatusFilter)
            }
            className={`${inputClassName} sm:w-56`}
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="EXPIRED">Expired</option>
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          <span className="ml-2"> Plan : </span> 
          <select
            value={planFilter}
            onChange={(event) => setPlanFilter(event.target.value)}
            className={`${inputClassName} sm:w-56`}
          >
            <option value="ALL">All plans</option>
            {planOptions.map((plan) => (
              <option key={plan} value={plan}>
                {plan}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loadError && (
        <div
          role="alert"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void refreshClinics()}
            disabled={loading}
            className="rounded-lg border border-rose-300 px-3 py-2 font-semibold text-rose-800 transition hover:bg-rose-100 disabled:opacity-60"
          >
            Retry
          </button>
        </div>
      )}

      <div className="mt-4 space-y-3 rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="px-4 py-6 text-center text-slate-600">
            Loading clinics…
          </div>
        ) : clinics.length === 0 ? (
          <div className="px-4 py-6 text-center text-slate-600">
            No clinics found.
          </div>
        ) : filteredClinics.length === 0 ? (
          <div className="px-4 py-6 text-center text-slate-600">
            No clinics match the selected filters.
          </div>
        ) : (
          filteredClinics.map((clinic, index) => (
            <div key={clinic.id} className={index > 0 ? "border-t border-slate-200" : ""}>
              <button
                type="button"
                onClick={() =>
                  setExpandedClinicId(
                    expandedClinicId === clinic.id ? null : clinic.id
                  )
                }
                className="w-full px-4 py-4 text-left transition hover:bg-slate-50 focus:outline-none"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <svg
                        className={`h-5 w-5 shrink-0 text-slate-400 transition ${
                          expandedClinicId === clinic.id ? "rotate-180" : ""
                        }`}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M19 9l-7 7-7-7" />
                      </svg>
                      <h3 className="text-lg font-semibold text-slate-900">
                        {clinic.name}
                      </h3>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-3 pl-8">
                      <span className="text-sm text-slate-600">
                        {clinic.slug}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          clinic.status === "ACTIVE"
                            ? "bg-emerald-100 text-emerald-800"
                            : clinic.status === "SUSPENDED"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {clinic.status}
                      </span>
                      <span className="text-sm text-slate-600">
                        {clinic.plan}
                      </span>
                    </div>
                  </div>
                </div>
              </button>

              {expandedClinicId === clinic.id && (
                <div className="space-y-5 border-t border-slate-200 bg-slate-50 px-4 py-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-sm font-medium text-slate-700">
                        Slug
                      </label>
                      <p className="mt-1 text-sm text-slate-600">{clinic.slug}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-slate-700">
                        Phone number
                      </span>
                      <p className="mt-1 break-words text-sm text-slate-600">
                        {clinic.phone || "—"}
                      </p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-slate-700">
                        Address
                      </span>
                      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-600">
                        {clinic.address || "—"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-700">
                        Status
                      </label>
                      <p className="mt-1">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            clinic.status === "ACTIVE"
                              ? "bg-emerald-100 text-emerald-800"
                              : clinic.status === "SUSPENDED"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {clinic.status}
                        </span>
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-700">
                        Plan
                      </label>
                      <p className="mt-1 text-sm text-slate-600">{clinic.plan}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-700">
                        Plan Expiry Date
                      </label>
                      <p className="mt-1 text-sm text-slate-600">
                        {clinic.planExpiryDate ?? "—"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-700">
                        Appointments This Month
                      </label>
                      <p className="mt-1 text-sm text-slate-600">
                        {clinic.appointmentsThisMonth}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-700">
                        Messaging
                      </label>
                      <p className="mt-1 text-sm text-slate-600">
                        {clinic.messagingEnabled ? "Enabled" : "Disabled"}
                      </p>
                    </div>
                  </div>

                  {clinic.doctors && clinic.doctors.length > 0 && (
                    <div className="rounded-lg border border-slate-200 bg-white p-4">
                      <h4 className="mb-3 font-semibold text-slate-900">
                        Doctors
                      </h4>
                      <div className="space-y-2">
                        {clinic.doctors.map((doctor) => (
                          <div
                            key={doctor.id}
                            className="flex items-start justify-between gap-4 rounded border border-slate-200 p-3"
                          >
                            <div>
                              <div className="font-medium text-slate-900">
                                {doctor.name}
                              </div>
                              <div className="text-sm text-slate-600">
                                {doctor.email}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => openEditDoctorDialog(clinic, doctor)}
                              disabled={busy}
                              className="whitespace-nowrap rounded-lg border border-cyan-300 px-3 py-2 text-xs font-semibold text-cyan-800 transition hover:bg-cyan-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              Edit
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-3">
                    <button
                      type="button"
                      onClick={() => setBookingClinic(clinic)}
                      disabled={busy}
                      className="rounded-lg border border-cyan-300 px-4 py-2 text-sm font-semibold text-cyan-800 transition hover:bg-cyan-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Booking link
                    </button>
                    <button
                      type="button"
                      onClick={() => void updateStatus(clinic)}
                      disabled={busy}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {clinic.status === "ACTIVE" ? "Suspend" : "Activate"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openPlanDialog(clinic)}
                      disabled={busy}
                      className="rounded-lg border border-cyan-300 px-4 py-2 text-sm font-semibold text-cyan-800 transition hover:bg-cyan-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Extend plan
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <dialog
        ref={bookingDialogRef}
        aria-labelledby="booking-link-title"
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/50"
        onCancel={(event) => {
          event.preventDefault();
          setBookingClinic(null);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setBookingClinic(null);
        }}
      >
        {bookingClinic && (
          <div className="space-y-5 p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="booking-link-title" className="text-2xl font-semibold">
                  Booking link
                </h2>
                <p className="mt-1 text-sm text-slate-600">{bookingClinic.name}</p>
              </div>
              <button
                type="button"
                aria-label="Close booking link dialog"
                onClick={() => setBookingClinic(null)}
                className="rounded-lg px-3 py-1 text-xl leading-6 text-slate-500 hover:bg-slate-100"
              >
                &times;
              </button>
            </div>

            <a
              href={bookingLink}
              target="_blank"
              rel="noreferrer"
              className="block break-all rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-cyan-800 underline underline-offset-2"
            >
              {bookingLink || "Preparing booking link…"}
            </a>

            <div className="flex justify-center rounded-xl border border-slate-200 bg-white p-4">
              {bookingLink ? (
                <QRCodeCanvas
                  value={bookingLink}
                  size={240}
                  level="H"
                  includeMargin
                  title={`Booking QR code for ${bookingClinic.name}`}
                />
              ) : (
                <p role="status" className="text-sm text-slate-500">
                  Preparing QR code…
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void copyBookingLink()}
                disabled={!bookingLink}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Copy link
              </button>
              <button
                type="button"
                onClick={downloadBookingQr}
                disabled={!bookingLink}
                className="rounded-xl bg-cyan-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-800 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Download QR as PNG
              </button>
            </div>
          </div>
        )}
      </dialog>

      <dialog
        ref={createDialogRef}
        aria-labelledby="create-clinic-title"
        className="m-auto w-[calc(100%-2rem)] max-w-3xl rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/50"
        onCancel={(event) => {
          event.preventDefault();
          if (!busy) setCreateOpen(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget && !busy) {
            setCreateOpen(false);
          }
        }}
      >
        <form onSubmit={createClinic} className="space-y-5 p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="create-clinic-title" className="text-2xl font-semibold">
                Create clinic
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Add a clinic and its first doctor account.
              </p>
            </div>
            <button
              type="button"
              aria-label="Close create clinic dialog"
              onClick={() => setCreateOpen(false)}
              disabled={busy}
              className="rounded-lg px-3 py-1 text-xl leading-6 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
            >
              &times;
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">
              Clinic name
              <input
                required
                maxLength={150}
                value={createValues.name}
                onChange={(event) => {
                  const name = event.target.value;
                  setCreateValues((current) => ({
                    ...current,
                    name,
                    ...(slugTouched ? {} : { slug: slugFromName(name) }),
                  }));
                }}
                className={inputClassName}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Slug
              <input
                required
                maxLength={100}
                pattern="[a-z0-9-]+"
                value={createValues.slug}
                onChange={(event) => {
                  setSlugTouched(true);
                  setCreateValues((current) => ({
                    ...current,
                    slug: event.target.value,
                  }));
                }}
                className={inputClassName}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Phone number (optional)
              <input
                type="tel"
                autoComplete="tel"
                maxLength={30}
                value={createValues.phone}
                onChange={(event) =>
                  setCreateValues((current) => ({
                    ...current,
                    phone: event.target.value,
                  }))
                }
                className={inputClassName}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Address (optional)
              <input
                autoComplete="street-address"
                maxLength={500}
                value={createValues.address}
                onChange={(event) =>
                  setCreateValues((current) => ({
                    ...current,
                    address: event.target.value,
                  }))
                }
                className={inputClassName}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Plan
              <select
                value={createValues.plan}
                onChange={(event) =>
                  setCreateValues((current) => ({
                    ...current,
                    plan: event.target.value,
                  }))
                }
                className={inputClassName}
              >
                {planOptions.map((plan) => (
                  <option key={plan} value={plan}>{plan}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Plan expiry date
              <input
                type="date"
                value={createValues.planExpiryDate}
                onChange={(event) =>
                  setCreateValues((current) => ({
                    ...current,
                    planExpiryDate: event.target.value,
                  }))
                }
                className={inputClassName}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Doctor name
              <input
                required
                maxLength={150}
                value={createValues.doctorName}
                onChange={(event) =>
                  setCreateValues((current) => ({
                    ...current,
                    doctorName: event.target.value,
                  }))
                }
                className={inputClassName}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Doctor email
              <input
                type="email"
                required
                maxLength={254}
                value={createValues.doctorEmail}
                onChange={(event) =>
                  setCreateValues((current) => ({
                    ...current,
                    doctorEmail: event.target.value,
                  }))
                }
                className={inputClassName}
              />
            </label>
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Temporary password
              <input
                type="password"
                required
                maxLength={72}
                autoComplete="new-password"
                value={createValues.tempPassword}
                onChange={(event) =>
                  setCreateValues((current) => ({
                    ...current,
                    tempPassword: event.target.value,
                  }))
                }
                className={inputClassName}
              />
            </label>
          </div>

          <section aria-labelledby="clinic-sessions-title" className="space-y-4">
            <div>
              <h3
                id="clinic-sessions-title"
                className="text-lg font-semibold text-slate-900"
              >
                Appointment schedule
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Set when bookings open and configure each clinic session.
              </p>
            </div>
            <label className="block text-sm font-medium text-slate-700">
              Appointments open at
              <input
                type="time"
                required
                value={createValues.bookingOpenTime}
                onChange={(event) =>
                  setCreateValues((current) => ({
                    ...current,
                    bookingOpenTime: event.target.value,
                  }))
                }
                className={inputClassName}
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              {sessionTypes.map((type) => {
                const session = createValues.sessions[type];
                return (
                  <fieldset
                    key={type}
                    className="grid gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-2"
                  >
                    <legend className="px-1 text-sm font-semibold text-slate-800">
                      {sessionLabels[type]} session
                    </legend>
                    <label className="text-sm font-medium text-slate-700">
                      Starts
                      <input
                        type="time"
                        required
                        value={session.startTime}
                        onChange={(event) =>
                          setCreateValues((current) => ({
                            ...current,
                            sessions: {
                              ...current.sessions,
                              [type]: {
                                ...current.sessions[type],
                                startTime: event.target.value,
                              },
                            },
                          }))
                        }
                        className={inputClassName}
                      />
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                      Ends
                      <input
                        type="time"
                        required
                        value={session.endTime}
                        onChange={(event) =>
                          setCreateValues((current) => ({
                            ...current,
                            sessions: {
                              ...current.sessions,
                              [type]: {
                                ...current.sessions[type],
                                endTime: event.target.value,
                              },
                            },
                          }))
                        }
                        className={inputClassName}
                      />
                    </label>
                    <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                      Maximum patients
                      <input
                        type="number"
                        min="1"
                        step="1"
                        required
                        value={session.maxAppointments}
                        onChange={(event) =>
                          setCreateValues((current) => ({
                            ...current,
                            sessions: {
                              ...current.sessions,
                              [type]: {
                                ...current.sessions[type],
                                maxAppointments: event.target.value,
                              },
                            },
                          }))
                        }
                        className={inputClassName}
                      />
                    </label>
                  </fieldset>
                );
              })}
            </div>
          </section>

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-cyan-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-800 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {busy ? "Creating…" : "Create clinic"}
          </button>
        </form>
      </dialog>

      <dialog
        ref={planDialogRef}
        aria-labelledby="plan-clinic-title"
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/50"
        onCancel={(event) => {
          event.preventDefault();
          if (!busy) setPlanClinic(null);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget && !busy) {
            setPlanClinic(null);
          }
        }}
      >
        {planClinic && (
          <form onSubmit={updatePlan} className="space-y-5 p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="plan-clinic-title" className="text-2xl font-semibold">
                  Extend plan
                </h2>
                <p className="mt-1 text-sm text-slate-600">{planClinic.name}</p>
              </div>
              <button
                type="button"
                aria-label="Close plan dialog"
                onClick={() => setPlanClinic(null)}
                disabled={busy}
                className="rounded-lg px-3 py-1 text-xl leading-6 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
              >
                &times;
              </button>
            </div>

            <label className="block text-sm font-medium text-slate-700">
              Plan
              <select
                required
                value={planValues.plan}
                onChange={(event) =>
                  setPlanValues((current) => ({
                    ...current,
                    plan: event.target.value,
                  }))
                }
                className={inputClassName}
              >
                {planOptions.includes(planValues.plan) ? null : (
                  <option value={planValues.plan}>{planValues.plan}</option>
                )}
                {planOptions.map((plan) => (
                  <option key={plan} value={plan}>{plan}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Plan expiry date
              <input
                type="date"
                value={planValues.planExpiryDate}
                onChange={(event) =>
                  setPlanValues((current) => ({
                    ...current,
                    planExpiryDate: event.target.value,
                  }))
                }
                className={inputClassName}
              />
            </label>
            <label className="inline-flex cursor-pointer items-center gap-3 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={planValues.messagingEnabled}
                onChange={(event) =>
                  setPlanValues((current) => ({
                    ...current,
                    messagingEnabled: event.target.checked,
                  }))
                }
                className="h-5 w-5 rounded border-slate-300 accent-cyan-700 focus:ring-cyan-600"
              />
              Messaging enabled
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-cyan-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-800 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {busy ? "Saving…" : "Save plan"}
            </button>
          </form>
        )}
      </dialog>

      <dialog
        ref={editDialogRef}
        aria-labelledby="edit-doctor-title"
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/50"
        onCancel={(event) => {
          event.preventDefault();
          if (!busy) {
            setEditingDoctor(null);
            setEditingClinicId(null);
          }
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget && !busy) {
            setEditingDoctor(null);
            setEditingClinicId(null);
          }
        }}
      >
        {editingDoctor && editingClinicId && (
          <div className="space-y-5 p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="edit-doctor-title" className="text-2xl font-semibold">
                  Edit Doctor
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {editingDoctor.name}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close edit dialog"
                onClick={() => {
                  setEditingDoctor(null);
                  setEditingClinicId(null);
                }}
                disabled={busy}
                className="rounded-lg px-3 py-1 text-xl leading-6 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
              >
                &times;
              </button>
            </div>

            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Status:</span>
                <span
                  className={`font-semibold ${
                    editingDoctor.active
                      ? "text-emerald-800"
                      : "text-slate-700"
                  }`}
                >
                  {editingDoctor.active ? "Active" : "Inactive"}
                </span>
              </div>
            </div>

            <form onSubmit={updateDoctor} className="space-y-5">
              <label className="block text-sm font-medium text-slate-700">
                Email
                <input
                  type="email"
                  required
                  maxLength={254}
                  value={doctorValues.email}
                  onChange={(event) =>
                    setDoctorValues((current) => ({
                      ...current,
                      email: event.target.value,
                    }))
                  }
                  className={inputClassName}
                />
              </label>

              <label className="block text-sm font-medium text-slate-700">
                New password (optional)
                <input
                  type="password"
                  maxLength={72}
                  autoComplete="new-password"
                  value={doctorValues.password}
                  onChange={(event) => {
                    const newPassword = event.target.value;
                    if (getPasswordByteLength(newPassword) <= 72) {
                      setDoctorValues((current) => ({
                        ...current,
                        password: newPassword,
                      }));
                    }
                  }}
                  placeholder="Leave blank to keep current password"
                  className={inputClassName}
                />
                {doctorValues.password && (
                  <p className="mt-1 text-xs text-slate-500">
                    {getPasswordByteLength(doctorValues.password)} / 72 bytes
                  </p>
                )}
              </label>

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-cyan-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-800 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {busy ? "Saving…" : "Save changes"}
              </button>
            </form>
          </div>
        )}
      </dialog>
    </>
  );
}
