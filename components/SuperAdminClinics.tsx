"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { apiFetch } from "@/lib/api";

type ClinicStatus = "ACTIVE" | "SUSPENDED" | "EXPIRED";

type AdminClinic = {
  id: string;
  name: string;
  slug: string;
  status: ClinicStatus;
  plan: string;
  planExpiryDate: string | null;
  messagingEnabled: boolean;
  appointmentsThisMonth: number;
};

type CreateClinicValues = {
  name: string;
  slug: string;
  plan: string;
  planExpiryDate: string;
  doctorName: string;
  doctorEmail: string;
  tempPassword: string;
};

type PlanValues = {
  plan: string;
  planExpiryDate: string;
  messagingEnabled: boolean;
};

type Toast = {
  type: "success" | "error";
  message: string;
};

const emptyCreateForm: CreateClinicValues = {
  name: "",
  slug: "",
  plan: "BASIC",
  planExpiryDate: "",
  doctorName: "",
  doctorEmail: "",
  tempPassword: "",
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

export function SuperAdminClinics() {
  const [clinics, setClinics] = useState<AdminClinic[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createValues, setCreateValues] = useState(emptyCreateForm);
  const [slugTouched, setSlugTouched] = useState(false);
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
  const createDialogRef = useRef<HTMLDialogElement>(null);
  const planDialogRef = useRef<HTMLDialogElement>(null);
  const bookingDialogRef = useRef<HTMLDialogElement>(null);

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

    setBusy(true);
    setToast(null);
    try {
      await apiFetch<AdminClinic>("/api/admin/clinics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...createValues,
          planExpiryDate: createValues.planExpiryDate || null,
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

      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[1200px] divide-y divide-slate-200 text-left">
          <thead className="bg-slate-50 text-sm text-slate-600">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Name</th>
              <th scope="col" className="px-4 py-3 font-semibold">Slug</th>
              <th scope="col" className="px-4 py-3 font-semibold">Status</th>
              <th scope="col" className="px-4 py-3 font-semibold">Plan</th>
              <th scope="col" className="px-4 py-3 font-semibold">Expiry date</th>
              <th scope="col" className="px-4 py-3 font-semibold">Appointments this month</th>
              <th scope="col" className="px-4 py-3 font-semibold">Messaging</th>
              <th scope="col" className="px-4 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-slate-600">
                  Loading clinics…
                </td>
              </tr>
            ) : clinics.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-slate-600">
                  No clinics found.
                </td>
              </tr>
            ) : (
              clinics.map((clinic) => (
                <tr key={clinic.id}>
                  <td className="px-4 py-4 font-semibold text-slate-900">
                    {clinic.name}
                  </td>
                  <td className="px-4 py-4 text-slate-600">{clinic.slug}</td>
                  <td className="px-4 py-4">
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
                  </td>
                  <td className="px-4 py-4 text-slate-700">{clinic.plan}</td>
                  <td className="px-4 py-4 text-slate-600">
                    {clinic.planExpiryDate ?? "—"}
                  </td>
                  <td className="px-4 py-4 text-slate-600">
                    {clinic.appointmentsThisMonth}
                  </td>
                  <td className="px-4 py-4 text-slate-600">
                    {clinic.messagingEnabled ? "On" : "Off"}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setBookingClinic(clinic)}
                        disabled={busy}
                        className="rounded-lg border border-cyan-300 px-3 py-2 text-xs font-semibold text-cyan-800 transition hover:bg-cyan-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Booking link
                      </button>
                      <button
                        type="button"
                        onClick={() => void updateStatus(clinic)}
                        disabled={busy}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {clinic.status === "ACTIVE" ? "Suspend" : "Activate"}
                      </button>
                      <button
                        type="button"
                        onClick={() => openPlanDialog(clinic)}
                        disabled={busy}
                        className="rounded-lg border border-cyan-300 px-3 py-2 text-xs font-semibold text-cyan-800 transition hover:bg-cyan-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Extend plan
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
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
        className="m-auto w-[calc(100%-2rem)] max-w-2xl rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/50"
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
    </>
  );
}
