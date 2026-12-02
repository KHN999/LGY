import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { Minus, Plus } from "lucide-react-native";
import { FONT_CAP, color, nums, radius, space } from "@/lib/theme";
import { T } from "./ui";

/**
 * Quantity control: type the number directly, or nudge it with −/+ and ±10.
 * Clamped to 0..max.
 */
export function QtyStepper({ value, onChange, max = 999_999 }: { value: number; onChange: (n: number) => void; max?: number }) {
  const set = (n: number) => onChange(Math.max(0, Math.min(max, Math.round(n))));
  const btn = (label: string, delta: number, icon?: "minus" | "plus") => (
    <Pressable
      onPress={() => set(value + delta)}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [s.btn, pressed && { backgroundColor: color.line }]}
    >
      {icon === "minus" ? <Minus size={20} color={color.ink} /> : icon === "plus" ? <Plus size={20} color={color.ink} /> : <T size="label" bold num>{label}</T>}
    </Pressable>
  );
  return (
    <View style={s.row}>
      {btn("−10", -10)}
      {btn("လျှော့", -1, "minus")}
      <TextInput
        maxFontSizeMultiplier={FONT_CAP}
        value={value ? String(value) : ""}
        onChangeText={(t) => set(Number(t.replace(/\D/g, "")) || 0)}
        keyboardType="number-pad"
        placeholder="0"
        placeholderTextColor={color.faint}
        accessibilityLabel="အရေအတွက်"
        selectTextOnFocus
        style={[s.input, nums]}
      />
      {btn("တိုး", 1, "plus")}
      {btn("+10", 10)}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.xs },
  btn: { width: 48, height: 48, borderRadius: radius.m, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface, alignItems: "center", justifyContent: "center" },
  input: { flex: 1, minWidth: 0, minHeight: 48, borderRadius: radius.m, borderWidth: 1, borderColor: color.field, backgroundColor: color.surface, textAlign: "center", fontSize: 22, fontWeight: "700", color: color.ink, paddingVertical: 0 },
});
