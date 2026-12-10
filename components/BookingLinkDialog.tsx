"use client";

import { useEffect, useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";

export type BookingLinkClinic = {
  slug: string;
  name: string;
};

type Notice = { type: "success" | "error"; message: string };

/**
 * Shows a clinic's public booking link with a QR code, plus copy and
 * download actions. Open it by passing a clinic; close it with onClose.
 * If onNotify is omitted, feedback is shown inside the dialog.
 */
export function BookingLinkDialog({
  clinic,
  onClose,
  onNotify,
}: {
  clinic: BookingLinkClinic | null;
  onClose: () => void;
  onNotify?: (notice: Notice) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [siteOrigin, setSiteOrigin] = useState(
    () => process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ?? "",
  );
  const [notice, setNotice] = useState<Notice | null>(null);

  const bookingLink = clinic && siteOrigin
    ? `${siteOrigin}/c/${encodeURIComponent(clinic.slug)}`
    : "";

  useEffect(() => {
    if (!siteOrigin) setSiteOrigin(window.location.origin);
  }, [siteOrigin]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (clinic && !dialog.open) dialog.showModal();
    else if (!clinic && dialog.open) dialog.close();
    if (!clinic) setNotice(null);
  }, [clinic]);

  function notify(next: Notice) {
    if (onNotify) onNotify(next);
    else setNotice(next);
  }

  async function copyBookingLink() {
    if (!bookingLink) return;
    try {
      await navigator.clipboard.writeText(bookingLink);
      notify({ type: "success", message: "Booking link copied." });
    } catch {
      notify({ type: "error", message: "Unable to copy the booking link." });
    }
  }

  function downloadBookingQr() {
    const canvas = dialogRef.current?.querySelector("canvas");
    if (!canvas || !clinic) {
      notify({ type: "error", message: "The QR code is not ready to download." });
      return;
    }

    try {
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = `${clinic.slug}-booking-qr.png`;
      link.click();
    } catch {
      notify({ type: "error", message: "Unable to download the QR code." });
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="booking-link-title"
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/50"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {clinic && (
        <div className="space-y-5 p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="booking-link-title" className="text-2xl font-semibold">
                Booking link
              </h2>
              <p className="mt-1 text-sm text-slate-600">{clinic.name}</p>
            </div>
            <button
              type="button"
              aria-label="Close booking link dialog"
              onClick={onClose}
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
                title={`Booking QR code for ${clinic.name}`}
              />
            ) : (
              <p role="status" className="text-sm text-slate-500">
                Preparing QR code…
              </p>
            )}
          </div>

          {notice && (
            <p
              role={notice.type === "error" ? "alert" : "status"}
              className={`text-sm ${notice.type === "error" ? "text-rose-700" : "text-emerald-700"}`}
            >
              {notice.message}
            </p>
          )}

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
  );
}
