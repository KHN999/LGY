import { useRef } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Delete } from "lucide-react-native";
import { color, radius, space } from "@/lib/theme";
import { T } from "./ui";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "del"] as const;

/**
 * On-screen keypad for quantities and prices — no phone keyboard popping up.
 * With `replace`, the first key starts a new number instead of adding to the
 * one shown (used when a field is pre-filled or just selected).
 */
export function NumberPad({
  value,
  onChange,
  max = 999_999_999,
  replace = false,
}: {
  value: number;
  onChange: (n: number) => void;
  max?: number;
  replace?: boolean;
}) {
  // Fast taps can arrive before the screen re-renders; build on the latest
  // number we produced, not on the possibly stale `value` prop.
  const latest = useRef(value);
  latest.current = value;
  function press(k: (typeof KEYS)[number]) {
    const cur = replace && latest.current === value ? 0 : latest.current;
    const next = k === "del" ? Math.floor(cur / 10) : Number(String(cur === 0 ? "" : cur) + k);
    if (!Number.isFinite(next) || next > max) return;
    latest.current = next;
    onChange(next);
  }
  return (
    <View style={s.grid}>
      {KEYS.map((k) => (
        <Pressable
          key={k}
          onPress={() => press(k)}
          onLongPress={k === "del" ? () => { latest.current = 0; onChange(0); } : undefined}
          accessibilityRole="button"
          accessibilityLabel={k === "del" ? "ဖျက်" : k}
          style={({ pressed }) => [s.key, pressed && { backgroundColor: color.line }]}
        >
          {k === "del" ? <Delete size={24} color={color.ink} strokeWidth={2} /> : <T size="title" num>{k}</T>}
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.s },
  key: {
    width: "31.5%",
    flexGrow: 1,
    height: 56,
    borderRadius: radius.m,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: "center",
    justifyContent: "center",
  },
});
