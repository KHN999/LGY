import { useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { yangonYmd } from "@/lib/format";
import { color, radius, space } from "@/lib/theme";
import { Button, IconButton, Row, T } from "./ui";

const WEEK = ["နွေ", "လာ", "ဂါ", "ဟူး", "တေး", "ကြာ", "နေ"];
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Calendar sheet for picking a day (no native date picker needed). Future days
 * are disabled; quick buttons cover the usual cases.
 */
export function DateSheet({
  open,
  value,
  onPick,
  onClose,
  allowAll,
}: {
  open: boolean;
  value: string | null;
  onPick: (ymd: string | null) => void;
  onClose: () => void;
  /** Show an "all days" button that picks null (history filters). */
  allowAll?: boolean;
}) {
  const today = yangonYmd();
  const start = value ?? today;
  const [ym, setYm] = useState({ y: Number(start.slice(0, 4)), m: Number(start.slice(5, 7)) });

  const first = new Date(Date.UTC(ym.y, ym.m - 1, 1));
  const days = new Date(Date.UTC(ym.y, ym.m, 0)).getUTCDate();
  const lead = first.getUTCDay();
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const ymdOf = (d: number) => `${ym.y}-${pad(ym.m)}-${pad(d)}`;
  const shift = (delta: number) => {
    const m0 = ym.m - 1 + delta;
    setYm({ y: ym.y + Math.floor(m0 / 12), m: ((m0 % 12) + 12) % 12 + 1 });
  };
  const canNext = `${ym.y}-${pad(ym.m)}` < today.slice(0, 7);
  const yesterday = yangonYmd(Date.now() - 86_400_000);

  const pick = (d: string | null) => {
    onPick(d);
    onClose();
  };

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel="ပိတ်မယ်">
        <Pressable style={s.sheet} onPress={() => undefined}>
          <Row style={{ justifyContent: "space-between" }}>
            <IconButton icon={ChevronLeft} label="ယခင်လ" onPress={() => shift(-1)} />
            <T size="title" num>
              {pad(ym.m)} / {ym.y}
            </T>
            {canNext ? <IconButton icon={ChevronRight} label="နောက်လ" onPress={() => shift(1)} /> : <View style={{ width: 44 }} />}
          </Row>
          <View style={s.grid}>
            {WEEK.map((w) => (
              <View key={w} style={s.cell}>
                <T size="small" tone="muted">
                  {w}
                </T>
              </View>
            ))}
            {cells.map((d, i) => {
              if (d === null) return <View key={i} style={s.cell} />;
              const id = ymdOf(d);
              const future = id > today;
              const on = id === value;
              return (
                <Pressable
                  key={i}
                  disabled={future}
                  onPress={() => pick(id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on, disabled: future }}
                  style={[s.cell, s.day, on && s.dayOn, id === today && !on && s.today]}
                >
                  <T num bold={on || id === today} tone={on ? "white" : future ? "muted" : "ink"} style={future ? { opacity: 0.35 } : undefined}>
                    {d}
                  </T>
                </Pressable>
              );
            })}
          </View>
          <Row gap={space.s} style={{ flexWrap: "wrap" }}>
            <Button label="ဒီနေ့" size="control" variant="secondary" onPress={() => pick(today)} style={{ flex: 1 }} />
            <Button label="မနေ့က" size="control" variant="secondary" onPress={() => pick(yesterday)} style={{ flex: 1 }} />
            {allowAll && <Button label="ရက်အားလုံး" size="control" variant="secondary" onPress={() => pick(null)} style={{ flex: 1 }} />}
          </Row>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(17,24,39,0.45)", justifyContent: "center", padding: space.l },
  sheet: { backgroundColor: color.surface, borderRadius: radius.l, padding: space.l, gap: space.m, width: "100%", maxWidth: 420, alignSelf: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, height: 44, alignItems: "center", justifyContent: "center" },
  day: { borderRadius: 22 },
  dayOn: { backgroundColor: color.accent },
  today: { borderWidth: 1.5, borderColor: color.accent },
});
