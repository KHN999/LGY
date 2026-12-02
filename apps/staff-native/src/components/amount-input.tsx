import { useRef } from "react";
import { StyleSheet, TextInput, View, type TextInputInstance } from "react-native";
import { FONT_CAP, color, nums, radius, space } from "@/lib/theme";
import { T, useReveal } from "./ui";

/** Large kyat amount field with the phone's number keyboard. */
export function AmountInput({
  value,
  onChange,
  label,
  editable = true,
}: {
  value: number;
  onChange: (n: number) => void;
  label: string;
  editable?: boolean;
}) {
  const inputRef = useRef<TextInputInstance>(null);
  const reveal = useReveal();
  return (
    <View style={[s.box, !editable && { backgroundColor: color.lineSoft }]}>
      <TextInput
        ref={inputRef}
        onFocus={reveal(inputRef)}
        maxFontSizeMultiplier={FONT_CAP}
        value={value ? String(value) : ""}
        editable={editable}
        onChangeText={(t) => onChange(Math.min(999_999_999, Math.max(0, Math.round(Number(t.replace(/[^0-9]/g, "")) || 0))))}
        keyboardType="number-pad"
        placeholder="0"
        placeholderTextColor={color.faint}
        accessibilityLabel={label}
        style={[s.input, nums]}
      />
      <T tone="muted">ကျပ်</T>
    </View>
  );
}

const s = StyleSheet.create({
  box: { flexDirection: "row", alignItems: "center", gap: space.s, minHeight: 60, paddingHorizontal: 14, borderWidth: 1, borderColor: color.field, borderRadius: radius.m, backgroundColor: color.surface },
  input: { flex: 1, minWidth: 0, width: "100%", fontSize: 26, fontWeight: "700", color: color.ink, paddingVertical: 0 },
});
