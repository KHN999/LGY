import type { ComponentProps, ReactNode, Ref } from "react";
import { StyleSheet, View, type HostInstance } from "react-native";
import type { ReceiptData, ReceiptShop } from "@/lib/receipt";
import { color, radius, space } from "@/lib/theme";
import { Logo } from "./logo";
import { Row, T as UiT } from "./ui";

/** Receipt text never follows the phone's font size: the shared picture must look the same everywhere. */
const T = (props: ComponentProps<typeof UiT>) => <UiT fixed {...props} />;

/** A5 sheet (148×210mm) in layout points. 520 wide keeps the receipt's 13pt text
 *  at the same size relative to the page as the printed copy. */
const A5_W = 520;
const A5_H = Math.round((A5_W * 210) / 148);

/** White paper with the faint logo watermark, like the website's receipt.
 *  `a5` lays it out on a whole A5 sheet — the copy that is shared as a picture. */
export function ReceiptPaper({ children, paperRef, a5 = false }: { children: ReactNode; paperRef?: Ref<HostInstance>; a5?: boolean }) {
  return (
    <View ref={paperRef} collapsable={false} style={[s.paper, a5 && s.a5]}>
      <View style={s.watermark} pointerEvents="none">
        <Logo height={a5 ? 300 : 180} opacity={0.08} />
      </View>
      {children}
    </View>
  );
}

/**
 * Keeps the A5 copy laid out but off the screen: the share button photographs
 * it, so the picture is a proper A5 page instead of the narrow phone view.
 */
export function OffscreenA5({ children }: { children: ReactNode }) {
  return (
    <View pointerEvents="none" style={s.offscreen} importantForAccessibility="no-hide-descendants">
      {children}
    </View>
  );
}

/** Logo, shop name, subtitle, address, phones, socials — same block as the website. */
export function ReceiptHeader({ shop, logo = true }: { shop: ReceiptShop; logo?: boolean }) {
  return (
    <View style={{ alignItems: "center" }}>
      {logo && (
        <View style={{ marginBottom: space.xs }}>
          <Logo height={56} />
        </View>
      )}
      <T size="title">{shop.name}</T>
      <T size="small" tone="muted" bold>
        {shop.subtitle}
      </T>
      {!!shop.address && (
        <T size="small" tone="muted" center>
          {shop.address}
        </T>
      )}
      {shop.phones.length > 0 && (
        <T size="small" tone="muted" center>
          {shop.phones.join("  ·  ")}
        </T>
      )}
      {shop.socials.length > 0 && (
        <T size="small" tone="muted" center>
          {shop.socials.join("  ·  ")}
        </T>
      )}
    </View>
  );
}

const n = (v: number) => Math.round(v).toLocaleString("en-US");

/** On-screen copy of the receipt, matching what prints. */
export function ReceiptCard({ r, paperRef, a5 }: { r: ReceiptData; paperRef?: Ref<HostInstance>; a5?: boolean }) {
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
    <ReceiptPaper paperRef={paperRef} a5={a5}>
      <ReceiptHeader shop={r.shop} />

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

      {r.returnedLines.length > 0 && (
        <>
          <View style={[s.head, { borderBottomWidth: 1 }]}>
            <T size="small" bold>
              ပြန်အမ်းပစ္စည်း
            </T>
          </View>
          {r.returnedLines.map((l, i) => (
            <View key={`r${i}`} style={s.row}>
              <T size="small" tone="muted" style={{ flex: 1 }}>
                {l.label}
              </T>
              <T size="small" tone="muted" num style={s.colQty}>
                −{n(l.qty)}
              </T>
              <T size="small" tone="muted" num style={s.col}>
                {n(l.unitPrice)}
              </T>
              <T size="small" tone="muted" num style={s.col}>
                −{n(l.lineTotal)}
              </T>
            </View>
          ))}
        </>
      )}

      <View style={s.totals}>
        <View style={s.grand}>{line("စုစုပေါင်း", n(r.total), { bold: true })}</View>
        {r.returnedTotal > 0 && (
          <>
            {line("ပြန်အမ်း", `−${n(r.returnedTotal)}`)}
            {line("အသားတင်", n(r.total - r.returnedTotal), { bold: true })}
          </>
        )}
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
        {r.refunded > 0 && line("ငွေပြန်အမ်း", `−${n(r.refunded)}`)}
        {r.remaining > 0 && line("ကျန်ငွေ", n(r.remaining), { bold: true, tone: "danger" })}
        {r.credit > 0 && line("ဆိုင်လက်ကျန်", n(r.credit), { bold: true })}
      </View>
      {!!r.notes && (
        <T size="small" tone="muted" style={{ marginTop: space.s }}>
          မှတ်ချက်: {r.notes}
        </T>
      )}
      {r.voided && (
        <View style={s.void}>
          <T bold tone="danger" center>
            ပယ်ဖျက်ထားသည်
          </T>
        </View>
      )}
      <T size="small" center style={{ marginTop: space.m }}>
        {r.shop.footer}
      </T>
    </ReceiptPaper>
  );
}

const s = StyleSheet.create({
  paper: { backgroundColor: "#FFFFFF", borderRadius: radius.l, borderWidth: 1, borderColor: color.line, padding: space.l, overflow: "hidden" },
  a5: { width: A5_W, minHeight: A5_H, borderRadius: 0, borderWidth: 0, padding: 28 },
  offscreen: { position: "absolute", top: 0, left: -10000 },
  watermark: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, alignItems: "center", justifyContent: "center" },
  head: { flexDirection: "row", gap: space.s, marginTop: space.m, paddingBottom: 4, borderBottomWidth: 2, borderBottomColor: color.ink },
  row: { flexDirection: "row", gap: space.s, paddingVertical: 4 },
  colQty: { width: 44, textAlign: "right" },
  col: { width: 72, textAlign: "right" },
  totals: { marginTop: space.m, marginLeft: "30%", gap: 2 },
  grand: { borderTopWidth: 2, borderTopColor: color.ink, paddingTop: 4 },
  void: { marginTop: space.m, borderWidth: 2, borderColor: color.danger, borderRadius: 8, padding: 4 },
});
