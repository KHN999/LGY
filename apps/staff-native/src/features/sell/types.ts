import type { Customer, SaleKind } from "@/lib/types";

/** Who is buying: a saved customer, a new name to save, or a one-time walk-in. */
export type Buyer =
  | { type: "customer"; customer: Customer }
  | { type: "new"; name: string }
  | { type: "walkin"; name?: string };

export interface CartLine {
  /** null for a typed-in or other-shop line. */
  itemTypeId: number | null;
  label: string;
  /** Shop stock when picked (stock items only). */
  stock: number | null;
  qty: number;
  unitPrice: number;
  /** Required reason when the price is 0. */
  note: string | null;
  /** Another shop's goods: on the receipt and charged, not in this shop's sales or stock. */
  external: boolean;
}

/** The API's sale-line shape for a cart line. */
export function lineBody(l: CartLine) {
  return {
    ...(l.itemTypeId !== null ? { itemTypeId: l.itemTypeId } : { itemName: l.label }),
    qty: l.qty,
    unitPrice: l.unitPrice,
    ...(l.note ? { note: l.note } : {}),
    ...(l.external ? { external: true } : {}),
  };
}

export interface SaleDraft {
  buyer: Buyer | null;
  kind: SaleKind;
  lines: CartLine[];
}


export function buyerName(b: Buyer | null): string {
  if (!b) return "";
  if (b.type === "customer") return b.customer.name;
  if (b.type === "new") return b.name;
  return b.name || "လမ်းသွား ဝယ်သူ";
}

export function oldDebtOf(b: Buyer | null): number {
  return b?.type === "customer" ? Math.max(0, b.customer.balance) : 0;
}
