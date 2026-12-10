"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { BookingLinkDialog } from "@/components/BookingLinkDialog";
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

const filterClassName =
  "rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100";

const statusStyles: Record<ClinicStatus, { label: string; className: string }> = {
  ACTIVE: { label: "Active", className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
  SUSPENDED: { label: "Suspended", className: "bg-amber-50 text-amber-800 ring-amber-600/20" },
  EXPIRED: { label: "Expired", className: "bg-rose-50 text-rose-700 ring-rose-600/20" },
};

function StatusBadge({ status }: { status: ClinicStatus }) {
  const style = statusStyles[status] ?? {
    label: status,
    className: "bg-slate-100 text-slate-700 ring-slate-500/20",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${style.className}`}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {style.label}
    </span>
  );
}

function Detail({
  label,
  wide = false,
  children,
}: {
  label: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm text-slate-900">{children}</dd>
    </div>
  );
}

/** Days from today (local date) to a YYYY-MM-DD date. */
function daysUntil(isoDate: string): number | null {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return null;
  const today = new Date();
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((Date.UTC(year, month - 1, day) - start) / 86_400_000);
}

function describeExpiry(isoDate: string | null): {
  date: string;
  note: string | null;
  noteClassName: string;
} {
  if (!isoDate) return { date: "No expiry", note: null, noteClassName: "" };
  const days = daysUntil(isoDate);
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = days === null
    ? isoDate
    : new Date(year, month - 1, day).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
  if (days === null) return { date, note: null, noteClassName: "" };
  if (days < 0) {
    return {
      date,
      note: `Ended ${-days} day${days === -1 ? "" : "s"} ago`,
      noteClassName: "text-rose-600",
    };
  }
  if (days === 0) return { date, note: "Ends today", noteClassName: "text-rose-600" };
  if (days <= 7) {
    return { date, note: `${days} day${days === 1 ? "" : "s"} left`, noteClassName: "text-amber-700" };
  }
  return { date, note: `${days} days left`, noteClassName: "text-slate-500" };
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
  const [search, setSearch] = useState("");
  const [expandedClinicId, setExpandedClinicId] = useState<string | null>(null);
  const [planClinic, setPlanClinic] = useState<AdminClinic | null>(null);
  const [planValues, setPlanValues] = useState<PlanValues>({
    plan: "BASIC",
    planExpiryDate: "",
    messagingEnabled: false,
  });
  const [bookingClinic, setBookingClinic] = useState<AdminClinic | null>(null);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [editingClinicId, setEditingClinicId] = useState<string | null>(null);
  const [doctorValues, setDoctorValues] = useState(emptyDoctorForm);
  const createDialogRef = useRef<HTMLDialogElement>(null);
  const planDialogRef = useRef<HTMLDialogElement>(null);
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
  const filteredClinics = useMemo(() => {
    const query = search.trim().toLowerCase();
    return clinics.filter(
      (clinic) =>
        (statusFilter === "ALL" || clinic.status === statusFilter) &&
        (planFilter === "ALL" || clinic.plan === planFilter) &&
        (!query ||
          [
            clinic.name,
            clinic.slug,
            clinic.phone,
            clinic.doctorEmail,
            ...(clinic.doctors ?? []).flatMap((doctor) => [doctor.name, doctor.email]),
          ].some((value) => value?.toLowerCase().includes(query))),
    );
  }, [clinics, planFilter, search, statusFilter]);
  const stats = useMemo(
    () => ({
      total: clinics.length,
      active: clinics.filter((clinic) => clinic.status === "ACTIVE").length,
      expiringSoon: clinics.filter((clinic) => {
        if (clinic.status !== "ACTIVE" || !clinic.planExpiryDate) return false;
        const days = daysUntil(clinic.planExpiryDate);
        return days !== null && days >= 0 && days <= 7;
      }).length,
      appointments: clinics.reduce(
        (total, clinic) => total + (clinic.appointmentsThisMonth || 0),
        0,
      ),
    }),
    [clinics],
  );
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
    const dialog = editDialogRef.current;
    if (!dialog) return;
    if (editingDoctor && editingClinicId && !dialog.open) dialog.showModal();
    else if ((!editingDoctor || !editingClinicId) && dialog.open) dialog.close();
  }, [editingDoctor, editingClinicId]);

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

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Clinics
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage clinics, plans, and messaging access.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateDialog}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-800 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-4 w-4">
            <path d="M12 5v14M5 12h14" />
          </svg>
          New clinic
        </button>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Total clinics", value: stats.total },
          { label: "Active", value: stats.active },
          { label: "Plan ending in 7 days", value: stats.expiringSoon },
          { label: "Appointments this month", value: stats.appointments },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm">
            <dt className="text-xs font-medium text-slate-500">{stat.label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
              {loading && clinics.length === 0 ? "–" : stat.value.toLocaleString("en-IN")}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative block flex-1">
          <span className="sr-only">Search clinics</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by clinic, slug, phone or doctor"
            className={`${filterClassName} w-full pl-9`}
          />
        </label>
        <div className="flex gap-3">
          <label className="block flex-1 sm:flex-none">
            <span className="sr-only">Filter by status</span>
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as StatusFilter)
              }
              className={`${filterClassName} w-full sm:w-40`}
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="EXPIRED">Expired</option>
            </select>
          </label>
          <label className="block flex-1 sm:flex-none">
            <span className="sr-only">Filter by plan</span>
            <select
              value={planFilter}
              onChange={(event) => setPlanFilter(event.target.value)}
              className={`${filterClassName} w-full sm:w-40`}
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
      </div>

      {loadError && (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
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

      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="hidden grid-cols-[minmax(0,2fr)_7rem_7rem_minmax(0,1.3fr)_6rem_2rem] gap-4 border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 md:grid">
          <span>Clinic</span>
          <span>Status</span>
          <span>Plan</span>
          <span>Plan expiry</span>
          <span className="text-right">This month</span>
          <span className="sr-only">Details</span>
        </div>

        {loading && clinics.length === 0 ? (
          <p role="status" className="px-5 py-10 text-center text-sm text-slate-500">
            Loading clinics…
          </p>
        ) : clinics.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="font-semibold text-slate-900">No clinics yet</p>
            <p className="mt-1 text-sm text-slate-500">
              Create the first clinic to get started.
            </p>
          </div>
        ) : filteredClinics.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">
            No clinics match your search or filters.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filteredClinics.map((clinic) => {
              const expanded = expandedClinicId === clinic.id;
              const expiry = describeExpiry(clinic.planExpiryDate);
              const detailsId = `clinic-details-${clinic.id}`;

              return (
                <li key={clinic.id}>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={detailsId}
                    onClick={() =>
                      setExpandedClinicId(expanded ? null : clinic.id)
                    }
                    className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-5 py-4 text-left transition hover:bg-slate-50 focus:outline-none focus-visible:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-600 md:grid-cols-[minmax(0,2fr)_7rem_7rem_minmax(0,1.3fr)_6rem_2rem] ${
                      expanded ? "bg-slate-50" : ""
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-slate-900">
                        {clinic.name}
                      </span>
                      <span className="block truncate text-sm text-slate-500">
                        /c/{clinic.slug}
                      </span>
                    </span>
                    <span className="md:order-none">
                      <StatusBadge status={clinic.status} />
                    </span>
                    <span className="hidden text-sm font-medium text-slate-700 md:block">
                      {clinic.plan}
                    </span>
                    <span className="hidden min-w-0 md:block">
                      <span className="block truncate text-sm text-slate-700">
                        {expiry.date}
                      </span>
                      {expiry.note && (
                        <span className={`block text-xs ${expiry.noteClassName}`}>
                          {expiry.note}
                        </span>
                      )}
                    </span>
                    <span className="hidden text-right text-sm tabular-nums text-slate-700 md:block">
                      {clinic.appointmentsThisMonth.toLocaleString("en-IN")}
                    </span>
                    <span className="col-span-2 flex flex-wrap items-center gap-x-3 text-xs text-slate-500 md:hidden">
                      <span className="font-medium text-slate-700">{clinic.plan}</span>
                      <span>
                        {expiry.date}
                        {expiry.note && (
                          <span className={expiry.noteClassName}> · {expiry.note}</span>
                        )}
                      </span>
                      <span>{clinic.appointmentsThisMonth} this month</span>
                    </span>
                    <svg
                      aria-hidden="true"
                      className={`hidden h-5 w-5 justify-self-end text-slate-400 transition md:block ${
                        expanded ? "rotate-180" : ""
                      }`}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>

                  {expanded && (
                    <div id={detailsId} className="border-t border-slate-100 bg-slate-50/70 px-5 py-5">
                      <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
                          <Detail label="Phone">{clinic.phone || "—"}</Detail>
                          <Detail label="Messaging">
                            {clinic.messagingEnabled ? "Enabled" : "Disabled"}
                          </Detail>
                          <Detail label="Address" wide>
                            <span className="whitespace-pre-wrap">{clinic.address || "—"}</span>
                          </Detail>
                          <Detail label="Plan">{clinic.plan}</Detail>
                          <Detail label="Plan expiry">
                            {expiry.date}
                            {expiry.note && (
                              <span className={`ml-1 ${expiry.noteClassName}`}>({expiry.note})</span>
                            )}
                          </Detail>
                        </dl>

                        <div className="rounded-xl border border-slate-200 bg-white p-4">
                          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                            Doctors
                          </h4>
                          {clinic.doctors && clinic.doctors.length > 0 ? (
                            <ul className="mt-3 divide-y divide-slate-100">
                              {clinic.doctors.map((doctor) => (
                                <li
                                  key={doctor.id}
                                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                                >
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-medium text-slate-900">
                                      {doctor.name}
                                      {!doctor.active && (
                                        <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                                          Inactive
                                        </span>
                                      )}
                                    </p>
                                    <p className="truncate text-sm text-slate-500">
                                      {doctor.email}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => openEditDoctorDialog(clinic, doctor)}
                                    disabled={busy}
                                    className="shrink-0 rounded-lg px-3 py-1.5 text-sm font-semibold text-cyan-800 transition hover:bg-cyan-50 focus:outline-none focus:ring-2 focus:ring-cyan-600 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    Edit
                                  </button>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-3 text-sm text-slate-500">No doctors listed.</p>
                          )}
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openPlanDialog(clinic)}
                          disabled={busy}
                          className="rounded-lg bg-cyan-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-800 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Extend plan
                        </button>
                        <button
                          type="button"
                          onClick={() => setBookingClinic(clinic)}
                          disabled={busy}
                          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Booking link &amp; QR
                        </button>
                        <button
                          type="button"
                          onClick={() => void updateStatus(clinic)}
                          disabled={busy}
                          className={`rounded-lg border bg-white px-4 py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:ml-auto ${
                            clinic.status === "ACTIVE"
                              ? "border-rose-200 text-rose-700 hover:bg-rose-50 focus:ring-rose-500"
                              : "border-emerald-200 text-emerald-700 hover:bg-emerald-50 focus:ring-emerald-500"
                          }`}
                        >
                          {clinic.status === "ACTIVE" ? "Suspend clinic" : "Activate clinic"}
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <BookingLinkDialog
        clinic={bookingClinic}
        onClose={() => setBookingClinic(null)}
        onNotify={setToast}
      />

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
