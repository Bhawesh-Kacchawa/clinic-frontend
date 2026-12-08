"use client";

import { useState } from "react";

export function PlanNotice({
  message,
  style,
  role,
  dismissible,
}: {
  message: string;
  style: string;
  role: "alert" | "status";
  dismissible: boolean;
}) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed && dismissible) return null;

  return (
    <div className={`flex items-center justify-between gap-3 border-b px-4 py-2 text-sm font-medium ${style}`}>
      <span role={role}>{message}</span>
      {dismissible && (
        <button
          type="button"
          aria-label="Dismiss plan expiry notice"
          onClick={() => setDismissed(true)}
          className="rounded px-2 py-1 text-lg leading-none focus:outline-none focus:ring-2 focus:ring-current"
        >
          &times;
        </button>
      )}
    </div>
  );
}
