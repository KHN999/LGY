import { useCallback, useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { SelectField } from "@/components/select-field";
import { Card, Chip, Empty, ErrorBox, Loading, Row, Screen, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { PLACE_LABEL, useItemTypes } from "@/lib/data";
import { dateOf, num, timeOf } from "@/lib/format";
import { color, maxWidth, radius, space } from "@/lib/theme";

interface Move {
  eventId: number;
  lineId: number;
  kind: string;
  occurredAt: string;
  itemTypeId: number;
  itemLabel: string;
  location: string;
  direction: "IN" | "OUT";
  qty: number;
  signedQty: number;
  balance: number | null;
  by: string | null;
  notes: string | null;
}

const KIND: Record<string, string> = {
  OPENING_STOCK: "စာရင်းစ လက်ကျန်",
  RECEIPT: "အလိပ် ဝင်",
  CUT: "အလိပ်ဖြတ်",
  TAILOR_SEND: "ချုပ်ရန် ပို့",
  TAILOR_RETURN: "ချုပ်ပြီး ပြန်ဝင်",
  WASH: "အရည်အသွေး မြင့်",
  TRANSFER: "ပစ္စည်းပို့",
  SALE: "အရောင်း",
  RETURN_FROM_CUSTOMER: "ဝယ်သူ ပြန်အမ်း",
  ADJUSTMENT: "စာရင်း ညှိ",
  LOSS: "ပျောက်ဆုံး",
};

/** Every stock change, filterable by item and place; with one item + place, the running balance. */
export default function MovementsScreen() {
  const params = useLocalSearchParams<{ itemTypeId?: string; location?: string }>();
  const { types } = useItemTypes();
  const [itemTypeId, setItemTypeId] = useState<number | null>(params.itemTypeId ? Number(params.itemTypeId) : null);
  const [place, setPlace] = useState<string | null>(params.location ?? null);
  const [moves, setMoves] = useState<Move[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const q = new URLSearchParams();
    if (itemTypeId) q.set("itemTypeId", String(itemTypeId));
    if (place) q.set("location", place);
    try {
      setMoves(null);
      setMoves(await api.get<Move[]>(`/inventory/movements${q.size ? `?${q}` : ""}`));
      setError(null);
    } catch (e) {
      setError(errorText(e));
    }
  }, [itemTypeId, place]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // One card per event, with its in/out lines.
  const events = useMemo(() => {
    const map = new Map<number, Move[]>();
    for (const m of moves ?? []) map.set(m.eventId, [...(map.get(m.eventId) ?? []), m]);
    return [...map.values()];
  }, [moves]);
  const single = !!itemTypeId && !!place;

  return (
    <Screen title="စတော့ လှုပ်ရှားမှု" onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))} scroll={false}>
      <FlatList
        data={events}
        keyExtractor={(e) => String(e[0].eventId)}
        contentContainerStyle={{ gap: space.s, paddingBottom: space.xl, width: "100%", maxWidth, alignSelf: "center" }}
        ListHeaderComponent={
          <View style={{ gap: space.s, paddingBottom: space.s }}>
            <SelectField
              value={itemTypeId ?? 0}
              options={[{ value: 0, label: "ပစ္စည်း အားလုံး" }, ...(types ?? []).map((t) => ({ value: t.id, label: t.labelMy }))]}
              onChange={(v) => setItemTypeId(v || null)}
            />
            <Row style={{ flexWrap: "wrap" }}>
              <Chip label="နေရာ အားလုံး" on={!place} onPress={() => setPlace(null)} />
              {["SHOP", "WAREHOUSE", "IN_TRANSIT", "TAILOR"].map((p) => (
                <Chip key={p} label={PLACE_LABEL[p]} on={place === p} onPress={() => setPlace(p)} />
              ))}
            </Row>
            <ErrorBox message={error} />
          </View>
        }
        ListEmptyComponent={moves ? <Card><Empty>လှုပ်ရှားမှု မရှိပါ</Empty></Card> : error ? undefined : <Loading />}
        renderItem={({ item: lines }) => {
          const e = lines[0];
          const sorted = [...lines].sort((a, b) => (a.direction === b.direction ? 0 : a.direction === "OUT" ? -1 : 1));
          return (
            <View style={s.card}>
              <Row style={{ justifyContent: "space-between" }}>
                <T bold>{KIND[e.kind] ?? e.kind}</T>
                <T size="small" tone="muted" num>
                  {dateOf(e.occurredAt)} {timeOf(e.occurredAt)}
                </T>
              </Row>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {sorted.map((m) => (
                  <View key={m.lineId} style={[s.chip, { backgroundColor: m.direction === "IN" ? color.accentSoft : color.dangerSoft }]}>
                    <T size="small" bold num style={{ color: m.direction === "IN" ? color.accentDark : color.danger }}>
                      {m.direction === "IN" ? "+" : "−"}
                      {num(m.qty)} {m.itemLabel} · {PLACE_LABEL[m.location] ?? m.location}
                    </T>
                  </View>
                ))}
              </View>
              <Row style={{ justifyContent: "space-between" }}>
                <T size="small" tone="muted">
                  {e.by ? `— ${e.by}` : ""}
                  {e.notes ? ` · ${e.notes}` : ""}
                </T>
                {single && e.balance !== null && (
                  <T size="small" bold num>
                    လက်ကျန် {num(e.balance)}
                  </T>
                )}
              </Row>
            </View>
          );
        }}
      />
    </Screen>
  );
}

const s = StyleSheet.create({
  card: { gap: space.s, padding: space.l, borderRadius: radius.l, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface },
  chip: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
});
