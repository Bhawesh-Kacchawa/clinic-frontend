"use client";

import { createContext, useContext, useState } from "react";
import type { SessionName } from "@/types/sessions";

type ShiftContextValue = {
  shift: SessionName;
  setShift: (shift: SessionName) => void;
};

const ShiftContext = createContext<ShiftContextValue | null>(null);

/**
 * Holds the selected shift (Morning/Evening) so the top bar's picker and the
 * live queue share one value. It starts at "Morning", the queue's old default.
 */
export function ShiftProvider({ children }: { children: React.ReactNode }) {
  const [shift, setShift] = useState<SessionName>("Morning");
  return (
    <ShiftContext.Provider value={{ shift, setShift }}>
      {children}
    </ShiftContext.Provider>
  );
}

export function useShift(): ShiftContextValue {
  const context = useContext(ShiftContext);
  if (!context) throw new Error("useShift must be used inside <ShiftProvider>.");
  return context;
}
