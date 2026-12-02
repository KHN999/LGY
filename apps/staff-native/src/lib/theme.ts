/**
 * Design tokens for the staff app. Every screen uses these — no ad-hoc colours
 * or sizes — so the app looks the same on every phone. Mirrors the "Design
 * rules" board of the redesign canvas.
 */
export const color = {
  bg: "#F3F4F6",
  surface: "#FFFFFF",
  ink: "#111827",
  muted: "#4B5563",
  faint: "#9CA3AF",
  line: "#E5E7EB",
  lineSoft: "#F3F4F6",
  field: "#D1D5DB",
  accent: "#0F6E56",
  accentDark: "#0B5442",
  accentSoft: "#E7F3EF",
  danger: "#B42318",
  dangerSoft: "#FDECEA",
  warn: "#B54708",
  warnSoft: "#FDF0E6",
  info: "#1D4ED8",
  infoSoft: "#E8F0FB",
  disabled: "#D1D5DB",
} as const;

/** Five text sizes only. Burmese needs generous line height. */
export const text = {
  amount: { fontSize: 30, lineHeight: 38, fontWeight: "700" as const },
  title: { fontSize: 20, lineHeight: 30, fontWeight: "700" as const },
  body: { fontSize: 16, lineHeight: 26 },
  label: { fontSize: 14, lineHeight: 22 },
  small: { fontSize: 13, lineHeight: 20 },
};

/**
 * How far text may grow with the phone's font-size setting. Some phones are set
 * to 2× — uncapped, Burmese text overflows every fixed layout. 1.3× still helps
 * older eyes and keeps every screen intact.
 */
export const FONT_CAP = 1.3;

/**
 * Line height to pass so text lines end up `base × min(fontScale, FONT_CAP)`.
 * Android multiplies lineHeight by the phone's full font scale even when the
 * font size itself is capped, which spreads wrapped lines far apart.
 */
export function cappedLineHeight(base: number, fontScale: number): number {
  const fs = Math.max(fontScale, 0.5);
  return (base * Math.min(fs, FONT_CAP)) / fs;
}

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24 } as const;
export const radius = { s: 10, m: 12, l: 16 } as const;
/** Fixed control heights. */
export const height = { main: 56, control: 48, chip: 40, row: 64, tabBar: 64 } as const;
/** Content never grows wider than this, so big phones match small ones. */
export const maxWidth = 480;
export const nums = { fontVariant: ["tabular-nums" as const] };
