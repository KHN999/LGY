import type { BankCode } from "@/lib/format";
import type { Customer, SaleKind, StockRow } from "@/lib/types";

/** Who is buying: a saved customer, a new name to save, or a one-time walk-in. */
export type Buyer =
  | { type: "customer"; customer: Customer }
  | { type: "new"; name: string }
  | { type: "walkin" };

export interface CartLine {
  item: StockRow;
  qty: number;
  unitPrice: number;
}

export type PayMode = "CASH" | "BANK_TRANSFER" | "SPLIT";

export interface SaleDraft {
  buyer: Buyer | null;
  kind: SaleKind;
  lines: CartLine[];
}

export interface PayChoice {
  mode: PayMode;
  bank: BankCode | null;
  /** Cash part when splitting. */
  cash: number;
}

export function buyerName(b: Buyer | null): string {
  if (!b) return "";
  if (b.type === "customer") return b.customer.name;
  if (b.type === "new") return b.name;
  return "လမ်းသွား ဝယ်သူ";
}

export function oldDebtOf(b: Buyer | null): number {
  return b?.type === "customer" ? Math.max(0, b.customer.balance) : 0;
}
