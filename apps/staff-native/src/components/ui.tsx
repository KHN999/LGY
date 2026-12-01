/**
 * The staff app's component kit. Screens are built only from these, so sizes,
 * colours and spacing stay the same everywhere.
 */
import type { ReactNode, Ref } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronLeft, type LucideIcon } from "lucide-react-native";
import { color, height, maxWidth, nums, radius, space, text } from "@/lib/theme";
import { StatusBars } from "./status-bars";

/* ── Text ─────────────────────────────────────────────────────────── */

type Tone = "ink" | "muted" | "accent" | "danger" | "warn" | "white";
const toneColor: Record<Tone, string> = {
  ink: color.ink,
  muted: color.muted,
  accent: color.accent,
  danger: color.danger,
  warn: color.warn,
  white: "#FFFFFF",
};

export function T({
  children,
  size = "body",
  tone = "ink",
  bold,
  num: isNum,
  center,
  lines,
  style,
}: {
  children: ReactNode;
  size?: keyof typeof text;
  tone?: Tone;
  bold?: boolean;
  num?: boolean;
  center?: boolean;
  lines?: number;
  style?: StyleProp<TextStyle>;
}) {
  return (
    <Text
      numberOfLines={lines}
      style={[
        text[size],
        { color: toneColor[tone] },
        bold && { fontWeight: size === "amount" || size === "title" ? "700" : "600" },
        isNum && nums,
        center && { textAlign: "center" },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

/* ── Layout ───────────────────────────────────────────────────────── */

/** A screen: optional header, scrolling content capped at 480 px, optional bottom bar. */
export function Screen({
  title,
  onBack,
  right,
  children,
  footer,
  scroll = true,
  header,
}: {
  title?: string;
  onBack?: () => void;
  right?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
  /** Replaces the default title bar. */
  header?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const body = <View style={s.content}>{children}</View>;
  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      {header ??
        (title !== undefined && (
          <View style={s.headerBar}>
            <View style={s.headerInner}>
              {onBack && <IconButton icon={ChevronLeft} label="နောက်ပြန်" onPress={onBack} />}
              <T size="title" style={{ flex: 1, marginLeft: onBack ? 0 : space.s }} lines={1}>
                {title}
              </T>
              {right}
            </View>
          </View>
        ))}
      <StatusBars />
      {scroll ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: space.xl }}
          keyboardShouldPersistTaps="handled"
        >
          {body}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{body}</View>
      )}
      {footer && (
        <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, space.l) }]}>
          <View style={s.footerInner}>{footer}</View>
        </View>
      )}
    </View>
  );
}

export function Card({ children, style, padded = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; padded?: boolean }) {
  return <View style={[s.card, padded && { padding: space.l }, style]}>{children}</View>;
}

export function Section({ label, children, right }: { label: string; children: ReactNode; right?: ReactNode }) {
  return (
    <View style={{ gap: space.s }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: space.xs }}>
        <T size="label" tone="muted" bold>
          {label}
        </T>
        {right}
      </View>
      {children}
    </View>
  );
}

export function Row({ children, gap = space.s, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: "row", alignItems: "center", gap }, style]}>{children}</View>;
}

/** A line inside a card list: optional icon, title + subtitle, right side. */
export function ListRow({
  title,
  sub,
  icon: Icon,
  iconTone = "accent",
  right,
  onPress,
  last,
  selected,
}: {
  title: string;
  sub?: string;
  icon?: LucideIcon;
  iconTone?: "accent" | "info" | "warn" | "neutral" | "danger";
  right?: ReactNode;
  onPress?: () => void;
  last?: boolean;
  selected?: boolean;
}) {
  const tones = {
    accent: [color.accentSoft, color.accent],
    info: [color.infoSoft, color.info],
    warn: [color.warnSoft, color.warn],
    danger: [color.dangerSoft, color.danger],
    neutral: [color.lineSoft, "#374151"],
  }[iconTone];
  const inner = (
    <View style={[s.row, !last && s.rowLine, selected && { backgroundColor: "#F0F8F5" }]}>
      {Icon && (
        <View style={[s.rowIcon, { backgroundColor: tones[0] }]}>
          <Icon size={20} color={tones[1]} strokeWidth={1.8} />
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <T bold lines={1}>
          {title}
        </T>
        {!!sub && (
          <T size="small" tone="muted" lines={1}>
            {sub}
          </T>
        )}
      </View>
      {right}
    </View>
  );
  if (!onPress) return inner;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" android_ripple={{ color: color.line }}>
      {inner}
    </Pressable>
  );
}

/* ── Controls ─────────────────────────────────────────────────────── */

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled,
  loading,
  icon: Icon,
  size = "main",
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger";
  disabled?: boolean;
  loading?: boolean;
  icon?: LucideIcon;
  size?: "main" | "control";
  style?: StyleProp<ViewStyle>;
}) {
  const off = disabled || loading;
  const bg = off ? color.disabled : variant === "primary" ? color.accent : variant === "danger" ? color.danger : color.surface;
  const fg = off ? color.muted : variant === "secondary" ? color.ink : "#FFFFFF";
  return (
    <Pressable
      onPress={off ? undefined : onPress}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off }}
      style={({ pressed }) => [
        s.button,
        {
          height: height[size],
          backgroundColor: bg,
          borderWidth: variant === "secondary" && !off ? 1 : 0,
          borderColor: color.field,
          borderRadius: size === "main" ? 14 : radius.m,
          opacity: pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {Icon && <Icon size={20} color={fg} strokeWidth={2} />}
          <Text numberOfLines={1} style={[size === "main" ? { fontSize: 18 } : { fontSize: 16 }, { color: fg, fontWeight: "700", flexShrink: 1 }]}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={({ pressed }) => [s.iconButton, pressed && { backgroundColor: color.lineSoft }]}
    >
      <Icon size={24} color={color.ink} strokeWidth={2} />
    </Pressable>
  );
}

/** One-of-N switch, e.g. cash / bank / split. */
export function Segmented<V extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: V; label: string }[];
  value: V;
  onChange: (v: V) => void;
}) {
  return (
    <View style={s.segment}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={[s.segmentItem, on && s.segmentOn]}
          >
            <T bold tone={on ? "accent" : "muted"} size="body">
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      style={[s.chip, on && { backgroundColor: color.accent, borderColor: color.accent }]}
    >
      <T size="label" bold tone={on ? "white" : "ink"} num>
        {label}
      </T>
    </Pressable>
  );
}

export function Field({ label, style, ref, ...props }: TextInputProps & { label?: string; ref?: Ref<TextInputInstance> }) {
  return (
    <View style={{ gap: space.xs }}>
      {label && (
        <T size="label" tone="muted" bold>
          {label}
        </T>
      )}
      <TextInput ref={ref} placeholderTextColor={color.faint} style={[s.field, style]} {...props} />
    </View>
  );
}

export function ErrorBox({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View accessibilityRole="alert" style={s.error}>
      <T tone="danger" center>
        {message}
      </T>
    </View>
  );
}

export function Notice({ children, tone = "accent" }: { children: ReactNode; tone?: "accent" | "warn" }) {
  return (
    <View style={[s.notice, tone === "warn" && { backgroundColor: color.warnSoft }]}>
      <T tone={tone === "warn" ? "warn" : "accent"} bold>
        {children}
      </T>
    </View>
  );
}

export function Loading() {
  return (
    <View style={{ padding: space.xl, alignItems: "center" }}>
      <ActivityIndicator color={color.accent} size="large" />
    </View>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <View style={{ padding: space.xl, alignItems: "center" }}>
      <T tone="muted" center>
        {children}
      </T>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { width: "100%", maxWidth, alignSelf: "center", padding: space.l, gap: space.l },
  headerBar: { backgroundColor: color.surface, borderBottomWidth: 1, borderBottomColor: color.line },
  headerInner: { height: 56, flexDirection: "row", alignItems: "center", gap: space.xs, paddingHorizontal: space.s, width: "100%", maxWidth, alignSelf: "center" },
  footer: { backgroundColor: color.surface, borderTopWidth: 1, borderTopColor: color.line, paddingTop: space.m, paddingHorizontal: space.l },
  footerInner: { width: "100%", maxWidth, alignSelf: "center", gap: space.s },
  card: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, borderRadius: radius.l, overflow: "hidden" },
  row: { minHeight: height.row, flexDirection: "row", alignItems: "center", gap: space.m, paddingHorizontal: space.l, paddingVertical: space.s, backgroundColor: color.surface },
  rowLine: { borderBottomWidth: 1, borderBottomColor: color.lineSoft },
  rowIcon: { width: 40, height: 40, borderRadius: radius.m, alignItems: "center", justifyContent: "center" },
  button: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.s, paddingHorizontal: space.l },
  iconButton: { width: 44, height: 44, borderRadius: radius.m, alignItems: "center", justifyContent: "center" },
  segment: { flexDirection: "row", padding: 4, gap: 4, backgroundColor: color.line, borderRadius: 14 },
  segmentItem: { flex: 1, height: 44, borderRadius: radius.s, alignItems: "center", justifyContent: "center" },
  segmentOn: { backgroundColor: color.surface, elevation: 1, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
  chip: { height: height.chip, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: color.field, backgroundColor: color.surface, alignItems: "center", justifyContent: "center" },
  field: { height: height.control, paddingHorizontal: 14, borderWidth: 1, borderColor: color.field, borderRadius: radius.m, backgroundColor: color.surface, fontSize: 16, color: color.ink },
  error: { padding: space.m, borderRadius: radius.m, backgroundColor: color.dangerSoft },
  notice: { padding: space.m, borderRadius: radius.m, backgroundColor: color.accentSoft },
});
