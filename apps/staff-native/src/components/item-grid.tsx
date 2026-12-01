import { Pressable, StyleSheet, View } from "react-native";
import { useStock, type Place } from "@/lib/data";
import { num } from "@/lib/format";
import { color, radius, space } from "@/lib/theme";
import type { StockRow } from "@/lib/types";
import { Card, Empty, ErrorBox, Loading, T } from "./ui";

/**
 * Item tiles with the stock at one place. Selling never blocks on stock;
 * moving stock (send to shop) hides items with nothing to move.
 */
export function ItemGrid({
  place,
  onPick,
  sellableOnly,
  hideEmpty,
  preferLabel,
}: {
  place: Place;
  onPick: (row: StockRow) => void;
  sellableOnly?: boolean;
  hideEmpty?: boolean;
  /** Float the usual item to the front. */
  preferLabel?: string;
}) {
  const { rows, error } = useStock(place);
  let list = (rows ?? []).filter((r) => r.isActive !== false && (!sellableOnly || r.sellable !== false) && (!hideEmpty || r.qty > 0));
  if (preferLabel) list = [...list.filter((r) => r.labelMy === preferLabel), ...list.filter((r) => r.labelMy !== preferLabel)];

  if (!rows && !error) return <Loading />;
  return (
    <View style={{ gap: space.s }}>
      <ErrorBox message={error} />
      {list.length === 0 ? (
        <Card>
          <Empty>{hideEmpty ? "ပို့စရာ လက်ကျန် မရှိပါ" : "ပစ္စည်း မရှိပါ"}</Empty>
        </Card>
      ) : (
        <View style={s.grid}>
          {list.map((r) => (
            <Pressable key={r.itemTypeId} onPress={() => onPick(r)} accessibilityRole="button" style={({ pressed }) => [s.tile, pressed && { backgroundColor: color.lineSoft }]}>
              <T bold lines={2}>
                {r.labelMy}
              </T>
              <T size="small" num tone={r.qty <= 0 ? "danger" : r.qty < 10 ? "warn" : "muted"}>
                {r.qty <= 0 ? "လက်ကျန် မရှိ" : `လက်ကျန် ${num(r.qty)}`}
              </T>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.s },
  tile: { width: "48.5%", flexGrow: 1, minHeight: 84, padding: space.m, borderRadius: radius.l, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface, justifyContent: "space-between", gap: space.xs },
});
