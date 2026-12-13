"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/dashboard/icons";

function initials(name: string | null, email: string | null): string {
  const source = name?.trim() || email?.trim() || "";
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : source.slice(0, 2);
  return letters.toUpperCase() || "?";
}

function roleLabel(role: string | null): string | null {
  if (role === "DOCTOR") return "Doctor";
  if (role === "RECEPTIONIST") return "Receptionist";
  return role ? role.charAt(0) + role.slice(1).toLowerCase() : null;
}

export function ProfileMenu({
  name,
  email,
  role,
}: {
  name: string | null;
  email: string | null;
  role: string | null;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const label = roleLabel(role);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label="Profile menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((previous) => !previous)}
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 text-left transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cyan-100 text-xs font-semibold text-cyan-800">
          {initials(name, email)}
        </span>
        <span className="hidden min-w-0 md:block">
          <span className="block max-w-[10rem] truncate text-sm font-medium text-slate-900">
            {name || "Account"}
          </span>
          {label && <span className="block text-xs text-slate-500">{label}</span>}
        </span>
        <Icon
          name="chevronDown"
          className={`hidden h-4 w-4 text-slate-400 transition-transform md:block ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          id={menuId}
          className="absolute right-0 top-full z-40 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-lg ring-1 ring-slate-900/5"
        >
          <div className="px-3 py-2">
            <p className="break-words text-sm font-semibold text-slate-900">
              {name || "Name unavailable"}
            </p>
            <p className="mt-0.5 break-all text-xs text-slate-500">
              {email || "Sign in again to see your email"}
            </p>
            {label && (
              <span className="mt-2 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                {label}
              </span>
            )}
          </div>
          <form action="/api/auth/logout" method="post" className="mt-1 border-t border-slate-100 pt-1">
            <button
              type="submit"
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              <Icon name="logout" className="h-4 w-4" />
              Log out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
