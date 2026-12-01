import { StyleSheet, View } from "react-native";
import type { ReceiptData } from "@/lib/receipt";
import { color, radius, space } from "@/lib/theme";
import { Row, T } from "./ui";

const n = (v: number) => Math.round(v).toLocaleString("en-US");

/** On-screen copy of the receipt, matching what prints. */
export function ReceiptCard({ r }: { r: ReceiptData }) {
  const line = (label: string, value: string, opts: { bold?: boolean; tone?: "danger" } = {}) => (
    <Row style={{ justifyContent: "space-between" }}>
      <T size="label" bold={opts.bold} tone={opts.tone}>
        {label}
      </T>
      <T size="label" bold={opts.bold} tone={opts.tone} num>
        {value}
      </T>
    </Row>
  );
  return (
    <View style={s.paper}>
      <View style={{ alignItems: "center" }}>
        <T size="title">{r.shop.name}</T>
        <T size="small" tone="muted">
          {r.shop.subtitle}
        </T>
        {!!r.shop.address && (
          <T size="small" tone="muted" center>
            {r.shop.address}
          </T>
        )}
        {r.shop.phones.length > 0 && (
          <T size="small" tone="muted" center>
            {r.shop.phones.join(" · ")}
          </T>
        )}
      </View>

      <Row style={{ justifyContent: "space-between", marginTop: space.m }}>
        <T size="small">နံပါတ်: {r.saleId}</T>
        <T size="small" num>
          {r.date} {r.time}
        </T>
      </Row>
      {!!r.customerName && (
        <T size="small">
          ဝယ်သူ: {r.customerName}
          {r.customerContact ? ` · ${r.customerContact}` : ""}
        </T>
      )}

      <View style={s.head}>
        <T size="small" bold style={{ flex: 1 }}>
          ပစ္စည်း
        </T>
        <T size="small" bold style={s.colQty}>
          အထည်
        </T>
        <T size="small" bold style={s.col}>
          ဈေး
        </T>
        <T size="small" bold style={s.col}>
          ကျသင့်
        </T>
      </View>
      {r.lines.map((l, i) => (
        <View key={i} style={s.row}>
          <T size="small" style={{ flex: 1 }}>
            {l.label}
          </T>
          <T size="small" num style={s.colQty}>
            {n(l.qty)}
          </T>
          <T size="small" num style={s.col}>
            {n(l.unitPrice)}
          </T>
          <T size="small" num style={s.col}>
            {n(l.lineTotal)}
          </T>
        </View>
      ))}

      <View style={s.totals}>
        <View style={s.grand}>{line("စုစုပေါင်း", n(r.total), { bold: true })}</View>
        {r.paidCash > 0 && r.paidBank > 0 ? (
          <>
            {line("ပေးပြီး · ငွေသား", n(r.paidCash))}
            {line(`ပေးပြီး · ဘဏ်လွှဲ${r.bankName ? ` · ${r.bankName}` : ""}`, n(r.paidBank))}
          </>
        ) : (
          line(
            `ပေးပြီး${r.paid > 0 ? ` · ${r.paidBank > 0 ? `ဘဏ်လွှဲ${r.bankName ? ` · ${r.bankName}` : ""}` : "ငွေသား"}` : ""}`,
            n(r.paid),
          )
        )}
        {r.debtPaid > 0 && line("ကြွေးဟောင်း ဆပ်ငွေ", n(r.debtPaid))}
        {r.remaining > 0 && line("ကျန်ငွေ", n(r.remaining), { bold: true, tone: "danger" })}
      </View>
      {!!r.notes && (
        <T size="small" tone="muted" style={{ marginTop: space.s }}>
          မှတ်ချက်: {r.notes}
        </T>
      )}
      <T size="small" center style={{ marginTop: space.m }}>
        {r.shop.footer}
      </T>
    </View>
  );
}

const s = StyleSheet.create({
  paper: { backgroundColor: "#FFFFFF", borderRadius: radius.l, borderWidth: 1, borderColor: color.line, padding: space.l },
  head: { flexDirection: "row", gap: space.s, marginTop: space.m, paddingBottom: 4, borderBottomWidth: 2, borderBottomColor: color.ink },
  row: { flexDirection: "row", gap: space.s, paddingVertical: 4 },
  colQty: { width: 44, textAlign: "right" },
  col: { width: 72, textAlign: "right" },
  totals: { marginTop: space.m, marginLeft: "30%", gap: 2 },
  grand: { borderTopWidth: 2, borderTopColor: color.ink, paddingTop: 4 },
});
