/**
 * Sale receipt (ပြေစာ) — the same content as the website's receipt
 * (apps/web/src/components/staff/receipt.tsx), built once and used for the
 * on-screen preview, printing and the shared PDF.
 */
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { api, WEB_BASE } from "./api";
import { BANK_LABEL, dateOf, timeOf } from "./format";

export interface ShopSettings {
  shopName: string;
  addressLine: string | null;
  phone: string | null;
  social: string | null;
  receiptHeader: string | null;
  receiptFooter: string | null;
}

interface SaleReturn {
  id: number;
  returnDate: string;
  notes: string | null;
  returnTotal: number;
  refundAmount: number;
  lines: { saleLineId?: number | null; itemName: string | null; itemType?: { labelMy: string } | null; qty: number; unitPrice: number; lineTotal: number }[];
}

interface SaleDetail {
  id: number;
  voidedAt: string | null;
  saleDate: string;
  customerName: string | null;
  customer: { name: string; contact: string | null } | null;
  grandTotal: number;
  paidAmount: number;
  debtPaid?: number;
  notes: string | null;
  kind: "WHOLESALE" | "RETAIL";
  customerId: number | null;
  lines: { id: number; itemTypeId: number | null; external?: boolean; itemName: string | null; itemType: { labelMy: string } | null; qty: number; unitPrice: number; lineTotal: number; note: string | null }[];
  payments: { amount: number; method: string; bank: string | null }[];
}

export interface ReceiptData {
  saleId: number;
  date: string;
  time: string;
  customerName: string | null;
  customerContact: string | null;
  lines: { label: string; qty: number; unitPrice: number; lineTotal: number; note: string | null }[];
  total: number;
  paid: number;
  paidCash: number;
  paidBank: number;
  bankName: string | null;
  debtPaid: number;
  remaining: number;
  /** Paid more than owed after returns: the shop holds this for the buyer. */
  credit: number;
  returnedLines: { label: string; qty: number; unitPrice: number; lineTotal: number; note: string | null }[];
  returnedTotal: number;
  refunded: number;
  voided: boolean;
  notes: string | null;
  kind: "WHOLESALE" | "RETAIL";
  /** null for a one-time (walk-in) buyer. */
  customerId: number | null;
  /** Sale lines with their ids, for returns (qty left = qty − already returned). */
  saleLines: { id: number; itemTypeId: number | null; label: string; qty: number; returned: number; unitPrice: number; external: boolean }[];
  returns: { id: number; date: string; pieces: number; total: number; refund: number; notes: string | null }[];
  shop: {
    name: string;
    subtitle: string;
    address: string | null;
    phones: string[];
    socials: string[];
    footer: string;
  };
}

const split = (s: string | null | undefined) =>
  (s ?? "")
    .split(/[\n,]+/)
    .map((x) => x.trim())
    .filter(Boolean);

export type ReceiptShop = ReceiptData["shop"];

/** The shop's receipt header/footer (from admin settings), with defaults. */
export async function loadShop(subtitleFallback = "ပြေစာ"): Promise<ReceiptShop> {
  const shop = await api.get<ShopSettings>("/settings").catch(() => null);
  return {
    name: shop?.shopName?.trim() || "LGY",
    subtitle: shop?.receiptHeader?.trim() || subtitleFallback,
    address: shop?.addressLine?.trim() || null,
    phones: split(shop?.phone),
    socials: split(shop?.social),
    footer: shop?.receiptFooter?.trim() || "ကျေးဇူးတင်ပါသည်",
  };
}

/** Load a saved sale and the shop's receipt settings, shaped for printing. */
export async function loadReceipt(saleId: number): Promise<ReceiptData> {
  const [sale, shop, returns] = await Promise.all([
    api.get<SaleDetail>(`/sales/${saleId}`),
    loadShop(),
    api.get<SaleReturn[]>(`/returns/by-sale/${saleId}`).catch(() => [] as SaleReturn[]),
  ]);
  const returnedTotal = returns.reduce((a, r) => a + r.returnTotal, 0);
  const refunded = returns.reduce((a, r) => a + r.refundAmount, 0);
  const net = sale.grandTotal - returnedTotal;
  const balance = net - (sale.paidAmount - refunded);
  const paidBank = sale.payments.filter((p) => p.method !== "CASH").reduce((a, p) => a + p.amount, 0);
  const banks = [...new Set(sale.payments.filter((p) => p.method !== "CASH" && p.bank).map((p) => BANK_LABEL[p.bank!] ?? p.bank!))];
  return {
    saleId: sale.id,
    date: dateOf(sale.saleDate),
    time: timeOf(sale.saleDate),
    customerName: sale.customer?.name ?? sale.customerName,
    customerContact: sale.customer?.contact ?? null,
    lines: sale.lines.map((l) => ({
      label: l.itemType?.labelMy ?? l.itemName ?? "ပစ္စည်း",
      qty: l.qty,
      unitPrice: l.unitPrice,
      lineTotal: l.lineTotal,
      note: l.note,
    })),
    total: sale.grandTotal,
    paid: sale.paidAmount,
    paidCash: Math.max(0, sale.paidAmount - paidBank),
    paidBank: Math.min(paidBank, sale.paidAmount),
    bankName: banks.length ? banks.join(", ") : null,
    debtPaid: sale.debtPaid ?? 0,
    remaining: Math.max(0, balance),
    credit: Math.max(0, -balance),
    returnedLines: returns.flatMap((r) =>
      r.lines.map((l) => ({ label: l.itemType?.labelMy ?? l.itemName ?? "ပစ္စည်း", qty: l.qty, unitPrice: l.unitPrice, lineTotal: l.lineTotal, note: null })),
    ),
    returnedTotal,
    refunded,
    voided: !!sale.voidedAt,
    notes: sale.notes,
    kind: sale.kind,
    customerId: sale.customerId,
    saleLines: sale.lines.map((l) => ({
      id: l.id,
      itemTypeId: l.itemTypeId,
      label: l.itemType?.labelMy ?? l.itemName ?? "ပစ္စည်း",
      qty: l.qty,
      returned: returns.reduce((a, r) => a + r.lines.filter((x) => x.saleLineId === l.id).reduce((b, x) => b + x.qty, 0), 0),
      unitPrice: l.unitPrice,
      external: !!l.external,
    })),
    returns: returns.map((r) => ({ id: r.id, date: dateOf(r.returnDate), pieces: r.lines.reduce((a, l) => a + l.qty, 0), total: r.returnTotal, refund: r.refundAmount, notes: r.notes })),
    shop,
  };
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const n = (v: number) => Math.round(v).toLocaleString("en-US");

const CSS = `
@page { size: A5; margin: 10mm; }
* { box-sizing: border-box; }
body { margin: 0; font-family: "Noto Sans Myanmar", "Padauk", sans-serif; color: #000; font-size: 12pt; line-height: 1.6; }
.c { text-align: center; }
.logo { height: 56px; margin: 0 auto 4px; display: block; }
h1 { margin: 0; font-size: 20pt; letter-spacing: .02em; }
.sub { font-size: 11pt; color: #333; }
.small { font-size: 9pt; color: #444; }
.meta { display: flex; justify-content: space-between; margin-top: 12px; font-size: 10.5pt; }
table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 11pt; }
th { text-align: left; border-bottom: 2px solid #000; padding: 3px 4px; }
td { padding: 3px 4px; vertical-align: top; }
.r { text-align: right; font-variant-numeric: tabular-nums; }
.b { border-left: 1px solid #999; }
.note { font-size: 9pt; color: #555; font-style: italic; }
.totals { margin: 12px 0 0 auto; width: 65%; }
.t { display: flex; justify-content: space-between; font-variant-numeric: tabular-nums; }
.grand { border-top: 2px solid #000; margin-top: 4px; padding-top: 4px; font-weight: 700; font-size: 13pt; }
.due { font-weight: 700; }
.band { margin: 12px 0 4px; padding: 4px; text-align: center; font-weight: 700; letter-spacing: .05em; border-top: 2px solid #000; border-bottom: 2px solid #000; }
.big { font-size: 20pt; font-weight: 700; text-align: center; margin: 8px 0; font-variant-numeric: tabular-nums; }
.void { margin-top: 8px; text-align: center; font-weight: 700; color: #B42318; border: 2px solid #B42318; padding: 4px; }
.foot { margin-top: 18px; text-align: center; font-size: 11pt; }
`;

function page(body: string): string {
  return `<!doctype html><html lang="my"><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
}

function headerHtml(shop: ReceiptShop, logo = true): string {
  return `<div class="c">
  ${logo ? `<img class="logo" src="${WEB_BASE}/logo.svg" onerror="this.style.display='none'">` : ""}
  <h1>${esc(shop.name)}</h1>
  <div class="sub">${esc(shop.subtitle)}</div>
  ${shop.address ? `<div class="small">${esc(shop.address)}</div>` : ""}
  ${shop.phones.length ? `<div class="small">${shop.phones.map(esc).join(" · ")}</div>` : ""}
  ${shop.socials.length ? `<div class="small">${shop.socials.map(esc).join(" · ")}</div>` : ""}
</div>`;
}

/** Printable HTML, sized for A5 like the website receipt. */
export function receiptHtml(r: ReceiptData): string {
  const rows = r.lines
    .map(
      (l) => `<tr><td>${esc(l.label)}${l.note ? `<div class="note">${esc(l.note)}</div>` : ""}</td>
      <td class="r">${n(l.qty)}</td><td class="r b">${n(l.unitPrice)}</td><td class="r b">${n(l.lineTotal)}</td></tr>`,
    )
    .join("");
  const returned = r.returnedLines.length
    ? `<table><thead><tr><th colspan="4">ပြန်အမ်းပစ္စည်း</th></tr></thead><tbody>${r.returnedLines
        .map((l) => `<tr><td>${esc(l.label)}</td><td class="r">−${n(l.qty)}</td><td class="r">${n(l.unitPrice)}</td><td class="r">−${n(l.lineTotal)}</td></tr>`)
        .join("")}</tbody></table>`
    : "";
  const bankLabel = `ဘဏ်လွှဲ${r.bankName ? ` · ${esc(r.bankName)}` : ""}`;
  const paidRows =
    r.paidCash > 0 && r.paidBank > 0
      ? `<div class="t"><span>ပေးပြီး · ငွေသား</span><span>${n(r.paidCash)}</span></div>
         <div class="t"><span>ပေးပြီး · ${bankLabel}</span><span>${n(r.paidBank)}</span></div>`
      : `<div class="t"><span>ပေးပြီး${r.paid > 0 ? ` · ${r.paidBank > 0 ? bankLabel : "ငွေသား"}` : ""}</span><span>${n(r.paid)}</span></div>`;
  return page(`${headerHtml(r.shop)}
<div class="meta"><span>နံပါတ်: ${r.saleId}</span><span>${r.date} ${r.time}</span></div>
${r.customerName ? `<div style="font-size:10.5pt">ဝယ်သူ: <b>${esc(r.customerName)}</b>${r.customerContact ? ` · ${esc(r.customerContact)}` : ""}</div>` : ""}
<table><thead><tr><th>ပစ္စည်း</th><th class="r">အထည်</th><th class="r b">ဈေး</th><th class="r b">ကျသင့်</th></tr></thead><tbody>${rows}</tbody></table>
${returned}
<div class="totals">
  <div class="t grand"><span>စုစုပေါင်း</span><span>${n(r.total)}</span></div>
  ${r.returnedTotal > 0 ? `<div class="t"><span>ပြန်အမ်း</span><span>−${n(r.returnedTotal)}</span></div><div class="t"><span>အသားတင်</span><span>${n(r.total - r.returnedTotal)}</span></div>` : ""}
  ${paidRows}
  ${r.debtPaid > 0 ? `<div class="t"><span>ကြွေးဟောင်း ဆပ်ငွေ</span><span>${n(r.debtPaid)}</span></div>` : ""}
  ${r.refunded > 0 ? `<div class="t"><span>ငွေပြန်အမ်း</span><span>−${n(r.refunded)}</span></div>` : ""}
  ${r.remaining > 0 ? `<div class="t due"><span>ကျန်ငွေ</span><span>${n(r.remaining)}</span></div>` : ""}
  ${r.credit > 0 ? `<div class="t due"><span>ဆိုင်လက်ကျန်</span><span>${n(r.credit)}</span></div>` : ""}
</div>
${r.notes ? `<div class="small" style="margin-top:8px">မှတ်ချက်: ${esc(r.notes)}</div>` : ""}
${r.voided ? `<div class="void">ပယ်ဖျက်ထားသည်</div>` : ""}
<div class="foot">${esc(r.shop.footer)}</div>`);
}

/* ── Payment receipt (money received against debt) ───────────────── */

export interface PaymentReceiptData {
  paymentId: number;
  date: string;
  time: string;
  customerName: string;
  amount: number;
  /** Bank part of the amount (split = both parts). */
  bankAmount: number;
  bankName: string | null;
  balanceAfter: number;
  shop: ReceiptShop;
}

export function paymentMethodText(p: Pick<PaymentReceiptData, "amount" | "bankAmount" | "bankName">): string {
  const bank = `ဘဏ်လွှဲ${p.bankName ? ` · ${p.bankName}` : ""}`;
  if (p.bankAmount <= 0) return "ငွေသား";
  if (p.bankAmount >= p.amount) return bank;
  return `ငွေသား ${n(p.amount - p.bankAmount)} + ${bank} ${n(p.bankAmount)}`;
}

export function paymentReceiptHtml(p: PaymentReceiptData): string {
  return page(`${headerHtml(p.shop)}
<div class="band">ငွေလက်ခံ ပြေစာ</div>
<div class="meta"><span>နံပါတ်: ${p.paymentId}</span><span>${p.date} ${p.time}</span></div>
<div style="font-size:10.5pt">ဝယ်သူ: <b>${esc(p.customerName)}</b></div>
<div class="big">${n(p.amount)} ကျပ်</div>
<div class="totals" style="width:100%">
  <div class="t"><span>နည်းလမ်း</span><span>${esc(paymentMethodText(p))}</span></div>
  <div class="t"><span>ယခင်ကြွေး</span><span>${n(p.balanceAfter + p.amount)}</span></div>
  <div class="t due"><span>ကျန်ကြွေး</span><span>${n(p.balanceAfter)}</span></div>
</div>
<div class="foot">${esc(p.shop.footer)}</div>`);
}

/* ── Transfer slip (no prices) ───────────────────────────────────── */

export interface TransferSlipData {
  id: number;
  date: string;
  time: string;
  from: string;
  to: string;
  lines: { label: string; qty: number }[];
  driver: string | null;
  fee: number;
  notes: string | null;
  by: string | null;
  voided: boolean;
  shop: ReceiptShop;
}

export function transferSlipHtml(t: TransferSlipData): string {
  const total = t.lines.reduce((a, l) => a + l.qty, 0);
  return page(`${headerHtml({ ...t.shop, subtitle: "ပစ္စည်းပို့ စာရွက်" }, false)}
<div class="meta"><span>နံပါတ်: ${t.id}</span><span>${t.date} ${t.time}</span></div>
<div style="font-size:11pt"><b>${esc(t.from)} → ${esc(t.to)}</b></div>
<table><thead><tr><th>ပစ္စည်း</th><th class="r">အထည်</th></tr></thead><tbody>${t.lines
    .map((l) => `<tr><td>${esc(l.label)}</td><td class="r">${n(l.qty)}</td></tr>`)
    .join("")}</tbody></table>
<div class="totals"><div class="t grand"><span>စုစုပေါင်း</span><span>${n(total)} ထည်</span></div></div>
${t.driver ? `<div style="margin-top:8px">ကားသမား: ${esc(t.driver)}${t.fee > 0 ? ` · ${n(t.fee)} ကျပ်` : ""}</div>` : ""}
${t.notes ? `<div class="small">မှတ်ချက်: ${esc(t.notes)}</div>` : ""}
${t.voided ? `<div class="void">ပယ်ဖျက်ထားသည်</div>` : ""}
${t.by ? `<div class="small" style="margin-top:12px;text-align:right">— ${esc(t.by)}</div>` : ""}`);
}

/* ── Print / share ───────────────────────────────────────────────── */

/** Open Android's print dialog (Wi-Fi printers, or Save as PDF). */
export async function printHtml(html: string): Promise<void> {
  await Print.printAsync({ html });
}

/** Make a PDF and open the share sheet (Viber, Telegram, …). */
export async function shareHtml(html: string, title: string): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html, width: 420, height: 595 });
  await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: title, UTI: "com.adobe.pdf" });
}

export const printReceipt = (r: ReceiptData) => printHtml(receiptHtml(r));
export const shareReceipt = (r: ReceiptData) => shareHtml(receiptHtml(r), `ပြေစာ #${r.saleId}`);
