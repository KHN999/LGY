/** Money and Yangon (+06:30) date helpers. The phone's own timezone is ignored. */

const YGN_OFFSET_MS = 390 * 60_000;

export function num(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}
export function ks(n: number): string {
  return `${num(n)} ကျပ်`;
}

/** Yangon calendar day (YYYY-MM-DD) of an instant. */
export function yangonYmd(d: Date | string | number = Date.now()): string {
  return new Date(new Date(d).getTime() + YGN_OFFSET_MS).toISOString().slice(0, 10);
}

/** Start and end (ISO) of a Yangon day (default today), for API date filters. */
export function todayRange(ymd: string = yangonYmd()): { from: string; to: string } {
  const from = new Date(`${ymd}T00:00:00.000+06:30`);
  const to = new Date(from.getTime() + 86_400_000 - 1);
  return { from: from.toISOString(), to: to.toISOString() };
}

/** "14:05" in Yangon time. */
export function timeOf(d: string | Date): string {
  return new Date(new Date(d).getTime() + YGN_OFFSET_MS).toISOString().slice(11, 16);
}

/** "01/12/2026" */
export function dateOf(d: string | Date = new Date()): string {
  const [y, m, day] = yangonYmd(d).split("-");
  return `${day}/${m}/${y}`;
}

export const BANKS = ["KPAY", "KBZ", "CB", "AYA", "MAB"] as const;
export type BankCode = (typeof BANKS)[number];
export const BANK_LABEL: Record<string, string> = { KPAY: "KPay", KBZ: "KBZ", CB: "CB", AYA: "AYA", MAB: "MAB" };
