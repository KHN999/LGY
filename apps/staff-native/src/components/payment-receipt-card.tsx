import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Printer, Share2 } from "lucide-react-native";
import { errorText } from "@/lib/api";
import { paymentMethodText, paymentReceiptHtml, printHtml, shareHtml, type PaymentReceiptData } from "@/lib/receipt";
import { color, radius, space } from "@/lib/theme";
import { Button, ErrorBox, Row, T } from "./ui";

const n = (v: number) => Math.round(v).toLocaleString("en-US");

/** Payment receipt (ငွေလက်ခံ ပြေစာ) with print and share. */
export function PaymentReceiptPanel({ p }: { p: PaymentReceiptData }) {
  const [busy, setBusy] = useState<"print" | "share" | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function run(kind: "print" | "share") {
    setBusy(kind);
    setError(null);
    try {
      const html = paymentReceiptHtml(p);
      await (kind === "print" ? printHtml(html) : shareHtml(html, `ငွေလက်ခံ ပြေစာ #${p.paymentId}`));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  }
  return (
    <>
      <Row gap={space.m}>
        <Button label="ပရင့်ထုတ်" icon={Printer} variant="secondary" size="control" loading={busy === "print"} onPress={() => run("print")} style={{ flex: 1 }} />
        <Button label="ပြေစာ ပို့မယ်" icon={Share2} variant="secondary" size="control" loading={busy === "share"} onPress={() => run("share")} style={{ flex: 1 }} />
      </Row>
      <ErrorBox message={error} />
      <View style={s.paper}>
        <View style={{ alignItems: "center" }}>
          <T size="title">{p.shop.name}</T>
          {p.shop.phones.length > 0 && (
            <T size="small" tone="muted">
              {p.shop.phones.join(" · ")}
            </T>
          )}
        </View>
        <View style={s.band}>
          <T bold center>
            ငွေလက်ခံ ပြေစာ
          </T>
        </View>
        <Row style={{ justifyContent: "space-between" }}>
          <T size="small">နံပါတ်: {p.paymentId}</T>
          <T size="small" num>
            {p.date} {p.time}
          </T>
        </Row>
        <T size="small">ဝယ်သူ: {p.customerName}</T>
        <T size="amount" center num style={{ marginVertical: space.s }}>
          {n(p.amount)} ကျပ်
        </T>
        {[
          ["နည်းလမ်း", paymentMethodText(p)],
          ["ယခင်ကြွေး", n(p.balanceAfter + p.amount)],
        ].map(([k, v]) => (
          <Row key={k} style={{ justifyContent: "space-between" }}>
            <T size="label">{k}</T>
            <T size="label" num>
              {v}
            </T>
          </Row>
        ))}
        <Row style={{ justifyContent: "space-between" }}>
          <T size="label" bold>
            ကျန်ကြွေး
          </T>
          <T size="label" bold num tone={p.balanceAfter > 0 ? "danger" : "accent"}>
            {n(p.balanceAfter)}
          </T>
        </Row>
        <T size="small" center style={{ marginTop: space.m }}>
          {p.shop.footer}
        </T>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  paper: { backgroundColor: "#FFFFFF", borderRadius: radius.l, borderWidth: 1, borderColor: color.line, padding: space.l, gap: 4 },
  band: { borderTopWidth: 2, borderBottomWidth: 2, borderColor: color.ink, paddingVertical: 4, marginVertical: space.s },
});
