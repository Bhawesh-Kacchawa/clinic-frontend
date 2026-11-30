"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api";

type ClinicSettings = {
  morningStart: string;
  morningEnd: string;
  eveningStart: string;
  eveningEnd: string;
  maxPerShift: number;
  avgMinutesPerPatient: number;
  bookingOpenTime: string;
  bookingEnabled: boolean;
};

type SettingsFormValues = Omit<
  ClinicSettings,
  "maxPerShift" | "avgMinutesPerPatient"
> & {
  maxPerShift: string;
  avgMinutesPerPatient: string;
};

type Toast = {
  type: "success" | "error";
  message: string;
};

const emptySettings: SettingsFormValues = {
  morningStart: "",
  morningEnd: "",
  eveningStart: "",
  eveningEnd: "",
  maxPerShift: "",
  avgMinutesPerPatient: "",
  bookingOpenTime: "",
  bookingEnabled: false,
};

const fieldClassName =
  "mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100";

function toTimeInput(value: string): string {
  return value.slice(0, 5);
}

function toFormValues(settings: ClinicSettings): SettingsFormValues {
  return {
    morningStart: toTimeInput(settings.morningStart),
    morningEnd: toTimeInput(settings.morningEnd),
    eveningStart: toTimeInput(settings.eveningStart),
    eveningEnd: toTimeInput(settings.eveningEnd),
    maxPerShift: String(settings.maxPerShift),
    avgMinutesPerPatient: String(settings.avgMinutesPerPatient),
    bookingOpenTime: toTimeInput(settings.bookingOpenTime),
    bookingEnabled: settings.bookingEnabled,
  };
}

export function ClinicSettingsForm() {
  const [values, setValues] = useState(emptySettings);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setLoaded(false);
    try {
      const settings = await apiFetch<ClinicSettings>("/api/clinic/settings", {
        cache: "no-store",
      });
      setValues(toFormValues(settings));
      setLoaded(true);
    } catch (error) {
      setToast({
        type: "error",
        message:
          error instanceof Error ? error.message : "Unable to load clinic settings.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    if (!toast) return;
    const timeoutId = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [toast]);

  function updateField<K extends keyof SettingsFormValues>(
    key: K,
    value: SettingsFormValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const maxPerShift = Number(values.maxPerShift);
    const avgMinutesPerPatient = Number(values.avgMinutesPerPatient);
    if (
      !Number.isInteger(maxPerShift) ||
      maxPerShift < 1 ||
      !Number.isInteger(avgMinutesPerPatient) ||
      avgMinutesPerPatient < 1
    ) {
      setToast({
        type: "error",
        message: "Capacity and average minutes must be positive whole numbers.",
      });
      return;
    }

    setSaving(true);
    setToast(null);
    try {
      const settings = await apiFetch<ClinicSettings>("/api/clinic/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          morningStart: values.morningStart,
          morningEnd: values.morningEnd,
          eveningStart: values.eveningStart,
          eveningEnd: values.eveningEnd,
          maxPerShift,
          avgMinutesPerPatient,
          bookingOpenTime: values.bookingOpenTime,
          bookingEnabled: values.bookingEnabled,
        }),
      });
      setValues(toFormValues(settings));
      setToast({ type: "success", message: "Clinic settings saved." });
    } catch (error) {
      setToast({
        type: "error",
        message:
          error instanceof Error ? error.message : "Unable to save clinic settings.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {toast && (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          className={`fixed right-4 top-20 z-50 max-w-sm rounded-xl border p-4 text-sm shadow-lg ${
            toast.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {toast.message}
        </div>
      )}

      {loading ? (
        <p role="status" className="mt-6 text-slate-600">
          Loading clinic settings…
        </p>
      ) : !loaded ? (
        <div className="mt-6">
          <p role="alert" className="text-sm text-rose-800">
            Clinic settings could not be loaded.
          </p>
          <button
            type="button"
            onClick={() => void loadSettings()}
            className="mt-4 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:ring-offset-2"
          >
            Retry
          </button>
        </div>
      ) : (
        <form
          onSubmit={saveSettings}
          className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">
              Morning start
              <input
                type="time"
                required
                value={values.morningStart}
                onChange={(event) =>
                  updateField("morningStart", event.target.value)
                }
                className={fieldClassName}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Morning end
              <input
                type="time"
                required
                value={values.morningEnd}
                onChange={(event) =>
                  updateField("morningEnd", event.target.value)
                }
                className={fieldClassName}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Evening start
              <input
                type="time"
                required
                value={values.eveningStart}
                onChange={(event) =>
                  updateField("eveningStart", event.target.value)
                }
                className={fieldClassName}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Evening end
              <input
                type="time"
                required
                value={values.eveningEnd}
                onChange={(event) =>
                  updateField("eveningEnd", event.target.value)
                }
                className={fieldClassName}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Maximum patients per shift
              <input
                type="number"
                min="1"
                step="1"
                required
                value={values.maxPerShift}
                onChange={(event) =>
                  updateField("maxPerShift", event.target.value)
                }
                className={fieldClassName}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Average minutes per patient
              <input
                type="number"
                min="1"
                step="1"
                required
                value={values.avgMinutesPerPatient}
                onChange={(event) =>
                  updateField("avgMinutesPerPatient", event.target.value)
                }
                className={fieldClassName}
              />
            </label>
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Booking opens at
              <input
                type="time"
                required
                value={values.bookingOpenTime}
                onChange={(event) =>
                  updateField("bookingOpenTime", event.target.value)
                }
                className={fieldClassName}
              />
            </label>
          </div>

          <label className="mt-6 inline-flex cursor-pointer items-center gap-3 text-sm font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={values.bookingEnabled}
              onChange={(event) =>
                updateField("bookingEnabled", event.target.checked)
              }
              className="h-5 w-5 rounded border-slate-300 accent-cyan-700 focus:ring-cyan-600"
            />
            Accept bookings
          </label>

          <button
            type="submit"
            disabled={saving}
            className="mt-6 w-full rounded-xl bg-cyan-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-800 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {saving ? "Saving…" : "Save settings"}
          </button>
        </form>
      )}
    </>
  );
}
