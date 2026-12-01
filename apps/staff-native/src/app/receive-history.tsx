import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Banknote, ChevronRight } from "lucide-react-native";
import { DateFilter } from "@/components/date-filter";
import { Card, Chip, Empty, ErrorBox, ListRow, Loading, Row, Screen, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { BANK_LABEL, dateOf, ks, num, timeOf, todayRange } from "@/lib/format";
import { color, space } from "@/lib/theme";

interface Row_ {
  id: number;
  amount: number;
  method: string;
  bank: string | null;
  paymentDate: string;
  saleId: number | null;
  customerId: number | null;
  customerName: string | null;
}

type Linked = "all" | "account" | "sale";

/** Every payment received, with filters for debt payments vs money paid with a sale. */
export default function ReceiveHistory() {
  const [day, setDay] = useState<string | null>(null);
  const [linked, setLinked] = useState<Linked>("all");
  const [data, setData] = useState<{ rows: Row_[]; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const q = new URLSearchParams({ limit: "200" });
    if (day) {
      const r = todayRange(day);
      q.set("fromDate", r.from);
      q.set("toDate", r.to);
    }
    if (linked !== "all") q.set("linked", linked);
    try {
      setData(await api.get<{ rows: Row_[]; total: number }>(`/customer-payments?${q}`));
      setError(null);
    } catch (e) {
      setError(errorText(e));
    }
  }, [day, linked]);

  useFocusEffect(
    useCallback(() => {
      setData(null);
      load();
    }, [load]),
  );

  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));
  return (
    <Screen title="ငွေလက်ခံ မှတ်တမ်း" onBack={close} scroll={false}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} colors={[color.accent]} />}
        contentContainerStyle={{ gap: space.m, paddingBottom: space.xl }}
      >
        <DateFilter value={day} onChange={setDay} />
        <Row style={{ flexWrap: "wrap" }}>
          {(
            [
              ["all", "အားလုံး"],
              ["account", "ကြွေးဆပ်ငွေ"],
              ["sale", "အရောင်းနဲ့ ပေးငွေ"],
            ] as const
          ).map(([v, l]) => (
            <Chip key={v} label={l} on={linked === v} onPress={() => setLinked(v)} />
          ))}
        </Row>
        <ErrorBox message={error} />
        {data && (
          <Row style={{ justifyContent: "space-between" }}>
            <T tone="muted">{data.rows.length} ကြိမ်</T>
            <T bold num>
              စုစုပေါင်း {ks(data.total)}
            </T>
          </Row>
        )}
        {!data && !error ? (
          <Loading />
        ) : data && data.rows.length === 0 ? (
          <Card>
            <Empty>ငွေလက်ခံ မရှိပါ</Empty>
          </Card>
        ) : data ? (
          <Card padded={false}>
            {data.rows.map((p, i) => {
              const method = p.method === "CASH" ? "ငွေသား" : `ဘဏ်လွှဲ${p.bank ? ` · ${BANK_LABEL[p.bank] ?? p.bank}` : ""}`;
              const open = p.saleId
                ? () => router.push(`/sales/${p.saleId}`)
                : p.customerId
                  ? () => router.push(`/customers/${p.customerId}`)
                  : undefined;
              return (
                <ListRow
                  key={p.id}
                  icon={Banknote}
                  iconTone="info"
                  title={p.customerName ?? "လမ်းသွား ဝယ်သူ"}
                  sub={`${dateOf(p.paymentDate)} ${timeOf(p.paymentDate)} · ${method}${p.saleId ? ` · အရောင်း #${p.saleId}` : ""}`}
                  last={i === data.rows.length - 1}
                  onPress={open}
                  right={
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                      <T bold num>
                        {num(p.amount)}
                      </T>
                      {open && <ChevronRight size={18} color={color.faint} />}
                    </View>
                  }
                />
              );
            })}
          </Card>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
