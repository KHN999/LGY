import { useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check, ChevronDown, Search, X } from "lucide-react-native";
import { matches } from "@/lib/search";
import { color, height, radius, space } from "@/lib/theme";
import { Field, IconButton, T } from "./ui";

export interface Option<V> {
  value: V;
  label: string;
  sub?: string;
}

/** A field that opens a full-screen searchable list — easier than a tiny dropdown. */
export function SelectField<V extends string | number>({
  label,
  value,
  options,
  onChange,
  placeholder = "ရွေးပါ",
}: {
  label?: string;
  value: V | null;
  options: Option<V>[];
  onChange: (v: V) => void;
  placeholder?: string;
}) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const current = options.find((o) => o.value === value);
  const shown = useMemo(() => options.filter((o) => matches(query, o.label)), [options, query]);

  return (
    <View style={{ gap: space.xs }}>
      {label && (
        <T size="label" tone="muted" bold>
          {label}
        </T>
      )}
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" style={s.field}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T bold={!!current} tone={current ? "ink" : "muted"} lines={1}>
            {current?.label ?? placeholder}
          </T>
          {!!current?.sub && (
            <T size="small" tone="muted" lines={1}>
              {current.sub}
            </T>
          )}
        </View>
        <ChevronDown size={20} color={color.muted} />
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
          <View style={s.header}>
            <IconButton icon={X} label="ပိတ်မယ်" onPress={() => setOpen(false)} />
            <T size="title" style={{ flex: 1 }}>
              {label ?? placeholder}
            </T>
          </View>
          <View style={{ padding: space.l, paddingBottom: space.s }}>
            <Field value={query} onChangeText={setQuery} placeholder="ရှာရန်" autoCorrect={false} style={{ paddingLeft: 42 }} />
            <View style={{ position: "absolute", left: space.l + 14, top: space.l + 14 }} pointerEvents="none">
              <Search size={20} color={color.faint} />
            </View>
          </View>
          <FlatList
            data={shown}
            keyExtractor={(o) => String(o.value)}
            contentContainerStyle={{ paddingHorizontal: space.l, paddingBottom: insets.bottom + space.l }}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item: o }) => (
              <Pressable
                onPress={() => {
                  onChange(o.value);
                  setOpen(false);
                  setQuery("");
                }}
                accessibilityRole="button"
                style={({ pressed }) => [s.opt, o.value === value && s.optOn, pressed && { backgroundColor: color.lineSoft }]}
              >
                <View style={{ flex: 1 }}>
                  <T bold>{o.label}</T>
                  {!!o.sub && (
                    <T size="small" tone="muted">
                      {o.sub}
                    </T>
                  )}
                </View>
                {o.value === value && <Check size={22} color={color.accent} />}
              </Pressable>
            )}
          />
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  field: { minHeight: height.control + 8, flexDirection: "row", alignItems: "center", gap: space.s, paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1, borderColor: color.field, borderRadius: radius.m, backgroundColor: color.surface },
  header: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: space.xs, paddingHorizontal: space.s, backgroundColor: color.surface, borderBottomWidth: 1, borderBottomColor: color.line },
  opt: { flexDirection: "row", alignItems: "center", minHeight: 60, paddingHorizontal: space.l, paddingVertical: space.s, marginBottom: space.s, borderRadius: radius.m, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface },
  optOn: { borderColor: color.accent, backgroundColor: color.accentSoft },
});
