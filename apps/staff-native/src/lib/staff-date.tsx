import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { yangonYmd } from "./format";

/**
 * The staff "recording date" (Yangon day), shared by every flow — same rule as
 * the website: today = the server stamps "now"; a past day = noon of that day.
 * Flows call resetToToday() after saving so a backdate never leaks into the
 * next record. The server refuses days that are already closed.
 */
interface StaffDate {
  ymd: string;
  today: string;
  isToday: boolean;
  setYmd: (ymd: string) => void;
  resetToToday: () => void;
  /** ISO instant to send, or undefined for today (server uses now). */
  backdateIso: () => string | undefined;
}

const Ctx = createContext<StaffDate | null>(null);

export function noonOf(ymd: string): string {
  return new Date(`${ymd}T12:00:00.000+06:30`).toISOString();
}

export function StaffDateProvider({ children }: { children: ReactNode }) {
  const today = yangonYmd();
  const [ymd, setYmd] = useState(today);
  const value = useMemo<StaffDate>(
    () => ({
      ymd,
      today,
      isToday: ymd === today,
      setYmd: (d) => setYmd(d > today ? today : d),
      resetToToday: () => setYmd(today),
      backdateIso: () => (ymd === today ? undefined : noonOf(ymd)),
    }),
    [ymd, today],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStaffDate(): StaffDate {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStaffDate must be used within StaffDateProvider");
  return v;
}

/** "01/12/2026" from "2026-12-01". */
export function ymdLabel(ymd: string): string {
  const [y, m, d] = ymd.split("-");
  return `${d}/${m}/${y}`;
}
