/** API shapes the app uses (subset of apps/web/src/lib/api-client.ts). */

export interface User {
  id: number;
  username: string;
  displayName: string;
  roles: string[];
}

export interface ShopInfo {
  key: string;
  name: string;
  sandbox?: boolean;
}
export interface ShopState {
  shop: string;
  shops: ShopInfo[];
}

export type SaleKind = "WHOLESALE" | "RETAIL";

export interface Customer {
  id: number;
  name: string;
  contact: string | null;
  defaultKind: SaleKind;
  balance: number;
}

export interface Page<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
}

export interface StockRow {
  itemTypeId: number;
  key: string;
  labelMy: string;
  sortOrder?: number;
  isActive?: boolean;
  sellable?: boolean;
  qty: number;
}

export interface SaleLine {
  id: number;
  itemTypeId: number | null;
  itemName: string | null;
  itemType?: { labelMy: string } | null;
  qty: number;
  unitPrice: number;
}

export interface Sale {
  id: number;
  saleDate: string;
  customerId: number | null;
  customer?: { name: string } | null;
  customerName: string | null;
  kind: SaleKind;
  grandTotal: number;
  paidAmount: number;
  status: "UNPAID" | "PARTIAL" | "PAID";
  voidedAt: string | null;
  lines?: SaleLine[];
}

export interface PaymentRow {
  id: number;
  amount: number;
  paymentDate: string;
  method: string;
  bank?: string | null;
  /** Set when the money came with a sale (already counted in that sale). */
  saleId?: number | null;
  customerName?: string | null;
}
export interface PaymentList {
  rows: PaymentRow[];
}

export interface ExpenseRow {
  id: number;
  expenseDate: string;
  amount: number;
  method?: string;
  category: { labelMy: string };
  notes: string | null;
}
