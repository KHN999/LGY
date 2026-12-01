import { useCallback, useState } from "react";
import { View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Banknote, ChevronRight, ShoppingBag } from "lucide-react-native";
import { Button, Card, Empty, ErrorBox, ListRow, Loading, Screen, Section, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { dateOf, ks, num } from "@/lib/format";
import { color, space } from "@/lib/theme";
import type { Customer, Page, Sale } from "@/lib/types";

interface Payment {
  id: number;
  amount: number;
  paymentDate: string;
  saleId: number | null;
  voidedAt: string | null;
}

interface Event {
  key: string;
  at: string;
  kind: "sale" | "pay";
  amount: number;
  saleId: number | null;
  balanceAfter: number;
}

/** One customer's balance and history (purchases on credit and payments). */
export default function CustomerLedger() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [c, setC] = useState<Customer | null>(null);
  const [events, setEvents] = useState<Event[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [cust, sales, pays] = await Promise.all([
        api.get<Customer>(`/customers/${id}`),
        api.get<Page<Sale>>(`/sales?customerId=${id}&limit=1000`),
        api.get<Payment[]>(`/customer-payments/by-customer/${id}?limit=200`),
      ]);
      const list = [
        ...sales.data.filter((s) => !s.voidedAt).map((s) => ({ key: `s${s.id}`, at: s.saleDate, kind: "sale" as const, amount: s.grandTotal, saleId: s.id })),
        ...pays.filter((p) => !p.voidedAt).map((p) => ({ key: `p${p.id}`, at: p.paymentDate, kind: "pay" as const, amount: p.amount, saleId: p.saleId })),
      ].sort((a, b) => b.at.localeCompare(a.at));
      // Walk back from today's balance to show the balance after each event.
      let bal = cust.balance;
      const withBal = list.map((e) => {
        const row = { ...e, balanceAfter: bal };
        bal -= e.kind === "sale" ? e.amount : -e.amount;
        return row;
      });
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
                    icon={e.kind === "sale" ? ShoppingBag : Banknote}
                    iconTone={e.kind === "sale" ? "danger" : "accent"}
                    title={e.kind === "sale" ? `ဝယ် #${e.saleId}` : `ပေးငွေ${e.saleId ? ` · #${e.saleId}` : ""}`}
                    sub={`${dateOf(e.at)} · ပြီးနောက် ${num(e.balanceAfter)}`}
                    last={i === arr.length - 1}
                    onPress={e.saleId ? () => router.push(`/sales/${e.saleId}`) : undefined}
                    right={
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                        <T bold num tone={e.kind === "sale" ? "danger" : "accent"}>
                          {e.kind === "sale" ? "+" : "−"}
                          {num(e.amount)}
                        </T>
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
