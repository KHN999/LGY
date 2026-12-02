import type { Notice } from "../telegram/notify-text";
import type { PushTopic } from "./push.service";

const TOPIC: Record<string, PushTopic> = {
  sales: "sale",
  returns: "sale",
  "customer-payments": "money",
  transfers: "stock",
  cuts: "stock",
  wash: "stock",
  expenses: "expense",
};

const int = (v: unknown): number | null => (Number.isInteger(Number(v)) && v !== null && v !== "" ? Number(v) : null);

/** The app screen a tap opens. */
function screen(entity: string, id: number | null, body: Record<string, unknown>): string | undefined {
  switch (entity) {
    case "sales":
      return id !== null ? `/sales/${id}` : undefined;
    case "returns":
      return int(body.saleId) !== null ? `/sales/${int(body.saleId)}` : undefined;
    case "customer-payments":
      return int(body.customerId) !== null ? `/customers/${int(body.customerId)}` : "/receive-history";
    case "transfers":
      return id !== null ? `/transfers/${id}` : "/transfers";
    case "cuts":
      return "/cuts";
    case "wash":
      return id !== null ? `/washes/${id}` : "/washes";
    case "expenses":
      return "/expense";
    default:
      return undefined;
  }
}

/**
 * All the money on one short line — the line Android shows when collapsed.
 * "စုစုပေါင်း — 2,765,000 ကျပ်" + "ပေးငွေ — 2,000,000 ကျပ် (ဘဏ်လွှဲ KPay)"
 *   → "စုစုပေါင်း 2,765,000 · ပေးငွေ 2,000,000 ဘဏ်လွှဲ KPay"
 * A single amount keeps its ကျပ်: "150,000 ကျပ် · ငွေသား".
 */
function moneyLine(lines: string[]): string {
  if (lines.length === 0) return "";
  const parts = lines.map((l) =>
    l
      .replace(/^ပမာဏ — /, "")
      .replace(/ — /, " ")
      .replace(/ \((.+)\)$/, lines.length === 1 ? " · $1" : " $1"),
  );
  return (lines.length === 1 ? parts : parts.map((p) => p.replace(/ ကျပ်/g, ""))).join(" · ");
}

/**
 * The phone notification. Built for a glance on the lock screen, unlike the
 * Telegram message: no emoji, the title says what and who, the first body line
 * is the money (that's what shows when collapsed), then up to three details,
 * then who recorded it and in which shop.
 */
export function pushFromNotice(
  n: Notice,
  a: { entity: string; id: string | null; body: Record<string, unknown>; shop: string },
): { topic: PushTopic; title: string; body: string; url?: string } | null {
  const topic = TOPIC[a.entity];
  if (!topic) return null;
  // No record numbers: the phone shows who and how much; a tap opens the record.
  const noNum = (l: string) => l.replace(/\s*#(\d+|\?)/g, "");
  const title = noNum(n.head.replace(/^[^\p{L}\p{N}]+/u, "").trim());
  const isMoney = (l: string) => l.includes("ကျပ်");
  const money = n.lines.filter(isMoney);
  const rest = n.lines.filter((l) => !isMoney(l)).map((l) => l.replace(/^• /, "").replace(/ — /, " "));
  const details = rest.length > 4 ? [...rest.slice(0, 3), `နောက်ထပ် ${rest.length - 3} ကြောင်း`] : rest;
  return {
    topic,
    title: title.replace(/ — /, " · "),
    body: noNum([moneyLine(money), ...details, `${n.who} · ${n.shopName}`].filter(Boolean).join("\n")),
    url: screen(a.entity, int(a.id), a.body),
  };
}
