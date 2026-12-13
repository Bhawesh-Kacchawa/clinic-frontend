"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/dashboard/icons";

const timeFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  hour: "numeric",
  minute: "2-digit",
});
const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  weekday: "long",
  day: "numeric",
  month: "long",
});

/** Live clock for the waiting-room screen, rendered on the client only. */
export function ScreenClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="text-right">
      <p className="text-3xl font-semibold tabular-nums tracking-tight text-slate-900 xl:text-4xl">
        {now ? timeFormatter.format(now) : " "}
      </p>
      <p className="text-sm text-slate-500 xl:text-base">{now ? dateFormatter.format(now) : " "}</p>
    </div>
  );
}

/** Full-screen toggle and exit link, kept small so they don't distract patients. */
export function ScreenActions() {
  const [supported, setSupported] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    setSupported(Boolean(document.documentElement.requestFullscreen));
    const update = () => setFullscreen(Boolean(document.fullscreenElement));
    update();
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);

  const control =
    "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-200/60 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600";

  return (
    <div className="flex items-center gap-1">
      {supported && (
        <button
          type="button"
          onClick={() =>
            void (fullscreen ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})
          }
          className={control}
        >
          <Icon name="monitor" className="h-4 w-4" />
          {fullscreen ? "Exit full screen" : "Full screen"}
        </button>
      )}
      {!fullscreen && (
        <Link href="/dashboard/patient-display" className={control}>
          <Icon name="close" className="h-4 w-4" />
          Exit
        </Link>
      )}
    </div>
  );
}
