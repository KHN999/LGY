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

interface SaleDetail {
  id: number;
  saleDate: string;
  customerName: string | null;
  customer: { name: string; contact: string | null } | null;
  grandTotal: number;
  paidAmount: number;
  debtPaid?: number;
  notes: string | null;
  lines: { itemName: string | null; itemType: { labelMy: string } | null; qty: number; unitPrice: number; lineTotal: number; note: string | null }[];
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
  notes: string | null;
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

/** Load a saved sale and the shop's receipt settings, shaped for printing. */
export async function loadReceipt(saleId: number): Promise<ReceiptData> {
  const [sale, shop] = await Promise.all([
    api.get<SaleDetail>(`/sales/${saleId}`),
    api.get<ShopSettings>("/settings").catch(() => null),
  ]);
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
    remaining: Math.max(0, sale.grandTotal - sale.paidAmount),
    notes: sale.notes,
    shop: {
      name: shop?.shopName?.trim() || "LGY",
      subtitle: shop?.receiptHeader?.trim() || "ပြေစာ",
      address: shop?.addressLine?.trim() || null,
      phones: split(shop?.phone),
      socials: split(shop?.social),
      footer: shop?.receiptFooter?.trim() || "ကျေးဇူးတင်ပါသည်",
    },
  };
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const n = (v: number) => Math.round(v).toLocaleString("en-US");

/** Printable HTML, sized for A5 like the website receipt. */
export function receiptHtml(r: ReceiptData): string {
  const rows = r.lines
    .map(
      (l) => `<tr><td>${esc(l.label)}${l.note ? `<div class="note">${esc(l.note)}</div>` : ""}</td>
      <td class="r">${n(l.qty)}</td><td class="r b">${n(l.unitPrice)}</td><td class="r b">${n(l.lineTotal)}</td></tr>`,
    )
    .join("");
  const paidRows =
    r.paidCash > 0 && r.paidBank > 0
      ? `<div class="t"><span>ပေးပြီး · ငွေသား</span><span>${n(r.paidCash)}</span></div>
         <div class="t"><span>ပေးပြီး · ဘဏ်လွှဲ${r.bankName ? ` · ${esc(r.bankName)}` : ""}</span><span>${n(r.paidBank)}</span></div>`
      : `<div class="t"><span>ပေးပြီး${r.paid > 0 ? ` · ${r.paidBank > 0 ? `ဘဏ်လွှဲ${r.bankName ? ` · ${esc(r.bankName)}` : ""}` : "ငွေသား"}` : ""}</span><span>${n(r.paid)}</span></div>`;
  return `<!doctype html><html lang="my"><head><meta charset="utf-8">
<style>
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
.foot { margin-top: 18px; text-align: center; font-size: 11pt; }
</style></head><body>
<div class="c">
  <img class="logo" src="${WEB_BASE}/logo.svg" onerror="this.style.display='none'">
  <h1>${esc(r.shop.name)}</h1>
  <div class="sub">${esc(r.shop.subtitle)}</div>
  ${r.shop.address ? `<div class="small">${esc(r.shop.address)}</div>` : ""}
  ${r.shop.phones.length ? `<div class="small">${r.shop.phones.map(esc).join(" · ")}</div>` : ""}
  ${r.shop.socials.length ? `<div class="small">${r.shop.socials.map(esc).join(" · ")}</div>` : ""}
</div>
<div class="meta"><span>နံပါတ်: ${r.saleId}</span><span>${r.date} ${r.time}</span></div>
${r.customerName ? `<div style="font-size:10.5pt">ဝယ်သူ: <b>${esc(r.customerName)}</b>${r.customerContact ? ` · ${esc(r.customerContact)}` : ""}</div>` : ""}
<table><thead><tr><th>ပစ္စည်း</th><th class="r">အထည်</th><th class="r b">ဈေး</th><th class="r b">ကျသင့်</th></tr></thead><tbody>${rows}</tbody></table>
<div class="totals">
  <div class="t grand"><span>စုစုပေါင်း</span><span>${n(r.total)}</span></div>
  ${paidRows}
  ${r.debtPaid > 0 ? `<div class="t"><span>ကြွေးဟောင်း ဆပ်ငွေ</span><span>${n(r.debtPaid)}</span></div>` : ""}
  ${r.remaining > 0 ? `<div class="t due"><span>ကျန်ငွေ</span><span>${n(r.remaining)}</span></div>` : ""}
</div>
${r.notes ? `<div class="small" style="margin-top:8px">မှတ်ချက်: ${esc(r.notes)}</div>` : ""}
<div class="foot">${esc(r.shop.footer)}</div>
</body></html>`;
}

/** Open Android's print dialog (Wi-Fi printers, or Save as PDF). */
export async function printReceipt(r: ReceiptData): Promise<void> {
  await Print.printAsync({ html: receiptHtml(r) });
}

/** Make a PDF and open the share sheet (Viber, Telegram, …). */
export async function shareReceipt(r: ReceiptData): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html: receiptHtml(r), width: 420, height: 595 });
  await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: `ပြေစာ #${r.saleId}`, UTI: "com.adobe.pdf" });
}
