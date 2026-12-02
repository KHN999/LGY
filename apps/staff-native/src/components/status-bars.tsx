import { useSyncExternalStore } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { CalendarClock, FlaskConical, Store, WifiOff } from "lucide-react-native";
import { connection } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useStaffDate, ymdLabel } from "@/lib/staff-date";
import { cappedLineHeight, FONT_CAP, maxWidth, space, text as baseText } from "@/lib/theme";

export function useOnline(): boolean {
  return useSyncExternalStore(connection.subscribe, connection.get, connection.get);
}

/**
 * Thin bars under every header: which shop (when not Main), no connection, and
 * the amber "recording for a past day" bar with a back-to-today button.
 */
export function StatusBars() {
  const { shop, shops } = useAuth();
  const { isToday, ymd, resetToToday } = useStaffDate();
  const online = useOnline();
  const { fontScale } = useWindowDimensions();
  const line = (k: keyof typeof baseText) => ({ ...baseText[k], lineHeight: cappedLineHeight(baseText[k].lineHeight, fontScale) });
  const text = { small: line("small"), body: line("body"), label: line("label") };
  const info = shops.find((s) => s.key === shop);
  return (
    <>
      {shop !== "main" && info && (
        <View style={[s.bar, { backgroundColor: info.sandbox ? "#FEF3C7" : "#E0F2FE" }]}>
          <View style={s.inner}>
            {info.sandbox ? <FlaskConical size={16} color="#92400E" /> : <Store size={16} color="#075985" />}
            <Text maxFontSizeMultiplier={FONT_CAP} style={[text.small, s.bold, { color: info.sandbox ? "#92400E" : "#075985" }]}>
              ဆိုင် — {info.name}
            </Text>
          </View>
        </View>
      )}
      {!online && (
        <View style={[s.bar, { backgroundColor: "#374151" }]}>
          <View style={s.inner}>
            <WifiOff size={16} color="#FFFFFF" />
            <Text maxFontSizeMultiplier={FONT_CAP} style={[text.small, s.bold, { color: "#FFFFFF" }]}>
              အင်တာနက် မရပါ — သိမ်းထားတဲ့ စာရင်းကို ပြနေပါတယ်
            </Text>
          </View>
        </View>
      )}
      {!isToday && (
        <View style={[s.bar, { backgroundColor: "#F59E0B" }]}>
          <View style={s.inner}>
            <CalendarClock size={18} color="#451A03" />
            <Text maxFontSizeMultiplier={FONT_CAP} style={[text.body, s.bold, { color: "#451A03", flex: 1 }]}>
              {ymdLabel(ymd)} အတွက် မှတ်နေပါတယ်
            </Text>
            <Pressable onPress={resetToToday} accessibilityRole="button" style={s.todayBtn} hitSlop={6}>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[text.label, s.bold, { color: "#451A03" }]}>
                ဒီနေ့သို့
              </Text>
            </Pressable>
          </View>
        </View>
      )}
    </>
  );
}

const s = StyleSheet.create({
  bar: { paddingVertical: 6 },
  inner: { flexDirection: "row", alignItems: "center", gap: space.s, paddingHorizontal: space.l, width: "100%", maxWidth, alignSelf: "center" },
  bold: { fontWeight: "600" },
  todayBtn: { paddingHorizontal: space.m, paddingVertical: 4, borderRadius: 8, backgroundColor: "rgba(69,26,3,0.12)" },
});
