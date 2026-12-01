import { api } from "./api";
import { PLACE_LABEL } from "./data";
import { dateOf, timeOf } from "./format";
import { loadShop, type TransferSlipData } from "./receipt";

export interface TransferEvent {
  id: number;
  occurredAt: string;
  notes: string | null;
  voidedAt: string | null;
  lines: { direction: "IN" | "OUT"; location: string; itemTypeId: number; qty: number; itemType?: { labelMy: string } }[];
  createdBy?: { displayName: string; username: string } | null;
  expenses?: { amount: number; paidTo: string | null; paidToDriver: { name: string } | null }[];
}

/** From/to, items, driver and fee of a transfer event. */
export function describe(t: TransferEvent) {
  const outs = t.lines.filter((l) => l.direction === "OUT");
  const ins = t.lines.filter((l) => l.direction === "IN");
  const fee = (t.expenses ?? []).reduce((a, e) => a + e.amount, 0);
  const driver = t.expenses?.find((e) => e.paidToDriver || e.paidTo);
  return {
    from: PLACE_LABEL[outs[0]?.location ?? ""] ?? outs[0]?.location ?? "?",
    to: PLACE_LABEL[ins[0]?.location ?? ""] ?? ins[0]?.location ?? "?",
    lines: outs.map((l) => ({ label: l.itemType?.labelMy ?? `#${l.itemTypeId}`, qty: l.qty })),
    pieces: outs.reduce((a, l) => a + l.qty, 0),
    driver: driver ? driver.paidToDriver?.name ?? driver.paidTo : null,
    fee,
  };
}

export async function loadSlip(id: number): Promise<{ t: TransferEvent; slip: TransferSlipData }> {
  const [t, shop] = await Promise.all([api.get<TransferEvent>(`/transfers/${id}`), loadShop()]);
  const d = describe(t);
  return {
    t,
    slip: {
      id: t.id,
      date: dateOf(t.occurredAt),
      time: timeOf(t.occurredAt),
      from: d.from,
      to: d.to,
      lines: d.lines,
      driver: d.driver,
      fee: d.fee,
      notes: t.notes,
      by: t.createdBy?.displayName ?? t.createdBy?.username ?? null,
      voided: !!t.voidedAt,
      shop,
    },
  };
}
