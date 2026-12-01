/** Shared, phone-cached reference data for the active shop. */
import { useAuth } from "./auth";
import { useCachedGet } from "./cache";
import type { Customer, Page, StockRow } from "./types";

export interface ItemType {
  id: number;
  key: string;
  labelMy: string;
  sortOrder: number;
  isActive: boolean;
  sellable: boolean;
}

export type Place = "WAREHOUSE" | "SHOP" | "IN_TRANSIT";
export const PLACE_LABEL: Record<string, string> = { WAREHOUSE: "ဂိုဒေါင်", SHOP: "ဆိုင်", IN_TRANSIT: "လမ်းမှာ", TAILOR: "ချုပ်သမား" };

export function useCustomers() {
  const { shop } = useAuth();
  const r = useCachedGet<Page<Customer>>("/customers?limit=1000", `${shop}.customers`);
  return { ...r, customers: r.data?.data ?? null };
}

export function useStock(place: Place) {
  const { shop } = useAuth();
  const r = useCachedGet<StockRow[]>(`/inventory/stock?location=${place}`, `${shop}.stock.${place}`);
  const rows = r.data
    ? [...r.data].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.itemTypeId - b.itemTypeId)
    : null;
  return { ...r, rows };
}

export function useItemTypes() {
  const { shop } = useAuth();
  const r = useCachedGet<ItemType[]>("/item-types", `${shop}.types`);
  const types = r.data ? [...r.data].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id) : null;
  return { ...r, types };
}
