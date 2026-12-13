"use client";

import { useId } from "react";
import { useShift } from "@/components/dashboard/ShiftContext";
import type { SessionName } from "@/types/sessions";

const shifts: SessionName[] = ["Morning", "Evening"];

/**
 * Morning/Evening segmented control. It is a native radio group, so arrow
 * keys move between the options.
 */
export function ShiftSwitch({ className = "" }: { className?: string }) {
  const { shift, setShift } = useShift();
  const groupName = useId();

  return (
    <fieldset className={`inline-flex rounded-lg bg-slate-100 p-1 ${className}`}>
      <legend className="sr-only">Shift</legend>
      {shifts.map((name) => {
        const checked = shift === name;
        return (
          <label
            key={name}
            className={`relative cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-cyan-600 ${
              checked
                ? "bg-white text-cyan-800 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <input
              type="radio"
              name={groupName}
              value={name}
              checked={checked}
              onChange={() => setShift(name)}
              className="sr-only"
            />
            {name}
          </label>
        );
      })}
    </fieldset>
  );
}
