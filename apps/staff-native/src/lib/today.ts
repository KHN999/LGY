import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { api, errorText } from "./api";
import { BANK_LABEL, todayRange, timeOf } from "./format";
import type { ExpenseRow, Page, PaymentList, Sale } from "./types";

export type ActivityKind = "sale" | "receive" | "expense";

export interface Activity {
  key: string;
  kind: ActivityKind;
  /** Set for sales: opens the receipt. */
  saleId?: number;
  at: string;
  time: string;
  title: string;
  sub: string;
  amount: number;
}

export interface Today {
  salesTotal: number;
  salesCount: number;
  received: number;
  expenses: number;
  items: Activity[];
}

function customerOf(s: Sale): string {
  return s.customer?.name ?? s.customerName ?? "လမ်းသွား ဝယ်သူ";
}

function methodOf(method: string | undefined, bank?: string | null): string {
  if (!method || method === "CASH") return "ငွေသား";
  return `ဘဏ်လွှဲ${bank && BANK_LABEL[bank] ? ` ${BANK_LABEL[bank]}` : ""}`;
}

/** Today's sales, money received and expenses for the active shop, reloaded each time the screen is shown. */
export function useToday(ymd?: string) {
  const [data, setData] = useState<Today | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const { from, to } = todayRange(ymd);
    try {
      const [sales, payments, expenses] = await Promise.all([
        api.get<Page<Sale>>(`/sales?fromDate=${encodeURIComponent(from)}&toDate=${encodeURIComponent(to)}&limit=500`),
        api.get<PaymentList>(`/customer-payments?fromDate=${encodeURIComponent(from)}&toDate=${encodeURIComponent(to)}&limit=200`),
        api.get<ExpenseRow[]>(`/expenses?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`),
      ]);
      const live = sales.data.filter((s) => !s.voidedAt);
      // Money paid with a sale is already in that sale; list only debt collections.
      const pays = (payments.rows ?? []).filter((p) => !p.saleId);
      const items: Activity[] = [
        ...live.map((s) => {
          const pieces = (s.lines ?? []).reduce((a, l) => a + l.qty, 0);
          const owe = s.grandTotal - s.paidAmount;
          return {
            key: `s${s.id}`,
            kind: "sale" as const,
            saleId: s.id,
            at: s.saleDate,
            time: timeOf(s.saleDate),
            title: `အရောင်း #${s.id}`,
            sub: [customerOf(s), pieces ? `${pieces} ထည်` : null, owe > 0 ? `ကြွေး ${owe.toLocaleString("en-US")}` : null]
              .filter(Boolean)
              .join(" · "),
            amount: s.grandTotal,
          };
        }),
        ...pays.map((p) => ({
          key: `p${p.id}`,
          kind: "receive" as const,
          at: p.paymentDate,
          time: timeOf(p.paymentDate),
          title: "ငွေလက်ခံ",
          sub: [p.customerName, methodOf(p.method, p.bank)].filter(Boolean).join(" · "),
          amount: p.amount,
        })),
        ...expenses.map((e) => ({
          key: `e${e.id}`,
          kind: "expense" as const,
          at: e.expenseDate,
          time: timeOf(e.expenseDate),
          title: "ကုန်ကျစရိတ်",
          sub: [e.category.labelMy, e.notes].filter(Boolean).join(" · "),
          amount: e.amount,
        })),
      ].sort((a, b) => b.at.localeCompare(a.at));
      setData({
        salesTotal: live.reduce((a, s) => a + s.grandTotal, 0),
        salesCount: live.length,
        received: pays.reduce((a, p) => a + p.amount, 0),
        expenses: expenses.reduce((a, e) => a + e.amount, 0),
        items,
      });
      setError(null);
    } catch (e) {
      setError(errorText(e));
    }
  }, [ymd]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return { data, error, refreshing, refresh };
}
