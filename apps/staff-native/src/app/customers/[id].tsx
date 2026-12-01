import { useCallback, useState } from "react";
import { View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Banknote, ChevronRight, ShoppingBag, Undo2 } from "lucide-react-native";
import { Button, Card, Empty, ErrorBox, ListRow, Loading, Screen, Section, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { dateOf, ks, num } from "@/lib/format";
import { color, space } from "@/lib/theme";
import type { Customer } from "@/lib/types";

interface StatementRow {
  date: string;
  kind: "SALE" | "PAYMENT" | "RETURN";
  refId: number;
  saleId: number | null;
  debit: number;
  credit: number;
  balance: number;
}

interface Event {
  key: string;
  at: string;
  kind: "SALE" | "PAYMENT" | "RETURN";
  amount: number;
  saleId: number | null;
  balanceAfter: number;
  /** Cash handed back with a return. */
  refund: number;
}

/** One customer's balance and history (purchases on credit and payments). */
export default function CustomerLedger() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [c, setC] = useState<Customer | null>(null);
  const [events, setEvents] = useState<Event[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      // The server's statement: sales, payments and returns with the running balance.
      const [cust, st] = await Promise.all([
        api.get<Customer>(`/customers/${id}`),
        api.get<{ rows: StatementRow[] }>(`/customers/${id}/statement`),
      ]);
      const withBal: Event[] = [...st.rows].reverse().map((r) => ({
        key: `${r.kind}${r.refId}`,
        at: r.date,
        kind: r.kind,
        amount: r.kind === "SALE" ? r.debit : r.credit,
        refund: r.kind === "RETURN" ? r.debit : 0,
        saleId: r.saleId,
        balanceAfter: r.balance,
      }));
      setC(cust);
      setEvents(withBal);
      setError(null);
    } catch (e) {
      setError(errorText(e));
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const owes = (c?.balance ?? 0) > 0;
  return (
    <Screen
      title={c?.name ?? "ဝယ်သူ"}
      onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      footer={owes && c ? <Button label="ငွေလက်ခံမယ်" icon={Banknote} onPress={() => router.push(`/receive?customerId=${c.id}`)} /> : undefined}
    >
      <ErrorBox message={error} />
      {!c && !error ? (
        <Loading />
      ) : c ? (
        <>
          <Card>
            {!!c.contact && <T tone="muted">{c.contact}</T>}
            <T size="label" tone="muted">
              {owes ? "အခု ပေးရန်ကျန်" : "ကြွေး မရှိပါ"}
            </T>
            <T size="amount" num tone={owes ? "danger" : "accent"}>
              {ks(Math.max(0, c.balance))}
            </T>
            {c.balance < 0 && <T tone="accent">ကြိုတင်ငွေ {ks(-c.balance)}</T>}
          </Card>
          <Section label="မှတ်တမ်း">
            {events && events.length === 0 ? (
              <Card>
                <Empty>မှတ်တမ်း မရှိသေးပါ</Empty>
              </Card>
            ) : (
              <Card padded={false}>
                {(events ?? []).map((e, i, arr) => (
                  <ListRow
                    key={e.key}
                    icon={e.kind === "SALE" ? ShoppingBag : e.kind === "RETURN" ? Undo2 : Banknote}
                    iconTone={e.kind === "SALE" ? "danger" : e.kind === "RETURN" ? "warn" : "accent"}
                    title={e.kind === "SALE" ? `ဝယ် #${e.saleId}` : e.kind === "RETURN" ? `ပြန်အမ်း · #${e.saleId}` : `ပေးငွေ${e.saleId ? ` · #${e.saleId}` : ""}`}
                    sub={`${dateOf(e.at)}${e.refund > 0 ? ` · ငွေပြန်ပေး ${num(e.refund)}` : ""}`}
                    last={i === arr.length - 1}
                    onPress={e.saleId ? () => router.push(`/sales/${e.saleId}`) : undefined}
                    right={
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                        <View style={{ alignItems: "flex-end" }}>
                          <T bold num tone={e.kind === "SALE" ? "danger" : "accent"}>
                            {e.kind === "SALE" ? "+" : "−"}
                            {num(e.amount)}
                          </T>
                          <T size="small" tone="muted" num>
                            ကျန် {num(e.balanceAfter)}
                          </T>
                        </View>
                        {e.saleId && <ChevronRight size={18} color={color.faint} />}
                      </View>
                    }
                  />
                ))}
              </Card>
            )}
          </Section>
        </>
      ) : null}
    </Screen>
  );
}
