import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { Button, Card, Chip, ErrorBox, Field, Row, Section, Segmented, T } from "@/components/ui";
import { BANK_LABEL, BANKS, ks, num } from "@/lib/format";
import { color, nums, radius, space } from "@/lib/theme";
import { buyerName, oldDebtOf, type Buyer, type CartLine, type PayChoice } from "./types";

export interface PayResult {
  paid: number;
  pay: PayChoice;
  note: string;
}

/** Step 3 — how much is paid and how. */
export function PayStep({
  buyer,
  lines,
  saving,
  error,
  onSave,
}: {
  buyer: Buyer;
  lines: CartLine[];
  saving: boolean;
  error: string | null;
  onSave: (r: PayResult) => void;
}) {
  const total = lines.reduce((a, l) => a + l.qty * l.unitPrice, 0);
  const oldDebt = oldDebtOf(buyer);
  const walkin = buyer.type === "walkin";
  const canOwe = !walkin;
  const maxPay = total + oldDebt;

  const [paid, setPaid] = useState(total);
  const [pay, setPay] = useState<PayChoice>({ mode: "CASH", bank: null, cash: 0 });
  const [note, setNote] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const effectivePaid = walkin ? total : paid;
  const owe = total - effectivePaid;

  function save() {
    if (effectivePaid > maxPay) {
      setLocalError(oldDebt > 0 ? `အများဆုံး ${ks(maxPay)} (ဒီအရောင်း + ကြွေးဟောင်း) ပဲ ယူလို့ရပါတယ်` : "ပေးငွေက စုစုပေါင်းထက် များနေပါတယ်");
      return;
    }
    if (effectivePaid > 0 && pay.mode !== "CASH" && !pay.bank) {
      setLocalError("ဘယ်ဘဏ်လဲ ရွေးပါ");
      return;
    }
    if (effectivePaid > 0 && pay.mode === "SPLIT" && !(pay.cash > 0 && pay.cash < effectivePaid)) {
      setLocalError("ငွေသား ပမာဏ ထည့်ပါ (စုစုပေါင်းထက် နည်းရမယ်)");
      return;
    }
    setLocalError(null);
    onSave({ paid: effectivePaid, pay, note: note.trim() });
  }

  return (
    <View style={{ gap: space.l }}>
      <Card>
        <Row style={{ justifyContent: "space-between" }}>
          <T tone="muted">ဝယ်သူ</T>
          <T bold lines={1} style={{ flexShrink: 1 }}>
            {buyerName(buyer)}
          </T>
        </Row>
        {lines.map((l, i) => (
          <Row key={i} style={{ justifyContent: "space-between", marginTop: space.s }}>
            <T lines={1} style={{ flexShrink: 1 }}>
              {l.item.labelMy} · {num(l.qty)} × {num(l.unitPrice)}
            </T>
            <T num>{num(l.qty * l.unitPrice)}</T>
          </Row>
        ))}
        {oldDebt > 0 && (
          <Row style={{ justifyContent: "space-between", marginTop: space.s }}>
            <T tone="muted">ကြွေးဟောင်း</T>
            <T bold tone="danger" num>
              {ks(oldDebt)}
            </T>
          </Row>
        )}
        <Row style={s.totalRow}>
          <T bold>ဒီအရောင်း စုစုပေါင်း</T>
          <T size="title" num>
            {ks(total)}
          </T>
        </Row>
      </Card>

      <Section label="ပေးချေပုံ">
        <Segmented
          options={[
            { value: "CASH", label: "ငွေသား" },
            { value: "BANK_TRANSFER", label: "ဘဏ်လွှဲ" },
            { value: "SPLIT", label: "ခွဲပေး" },
          ]}
          value={pay.mode}
          onChange={(mode) => setPay({ ...pay, mode })}
        />
        {pay.mode !== "CASH" && (
          <Row style={{ flexWrap: "wrap" }}>
            {BANKS.map((b) => (
              <Chip key={b} label={BANK_LABEL[b]} on={pay.bank === b} onPress={() => setPay({ ...pay, bank: b })} />
            ))}
          </Row>
        )}
      </Section>

      <Section label="ပေးငွေ">
        <Card>
          <View style={[s.amountBox, walkin && { backgroundColor: color.lineSoft }]}>
            <TextInput
              value={walkin ? String(total) : paid ? String(paid) : ""}
              editable={!walkin}
              onChangeText={(t) => setPaid(Math.max(0, Math.round(Number(t.replace(/[^0-9]/g, "")) || 0)))}
              keyboardType="number-pad"
              placeholder="0"
              placeholderTextColor={color.faint}
              accessibilityLabel="ပေးငွေ"
              style={[s.amountInput, nums]}
            />
            <T tone="muted">ကျပ်</T>
          </View>
          {canOwe && (
            <Row style={{ marginTop: space.m, flexWrap: "wrap" }}>
              <Chip label="အပြည့်" on={paid === total} onPress={() => setPaid(total)} />
              <Chip label="အကြွေး (မပေးသေး)" on={paid === 0} onPress={() => setPaid(0)} />
              {oldDebt > 0 && <Chip label="ကြွေးပါ အကုန်ဆပ်" on={paid === maxPay} onPress={() => setPaid(maxPay)} />}
            </Row>
          )}
          {walkin && (
            <T size="small" tone="muted" style={{ marginTop: space.s }}>
              လမ်းသွား ဝယ်သူက ငွေအပြည့် ချေရပါတယ်
            </T>
          )}
          {pay.mode === "SPLIT" && effectivePaid > 0 && (
            <View style={{ marginTop: space.m, gap: space.s }}>
              <Field
                label="ငွေသား ပမာဏ"
                keyboardType="number-pad"
                value={pay.cash ? String(pay.cash) : ""}
                onChangeText={(t) => setPay({ ...pay, cash: Math.max(0, Math.round(Number(t.replace(/[^0-9]/g, "")) || 0)) })}
              />
              <Row style={{ justifyContent: "space-between" }}>
                <T tone="muted">ဘဏ်လွှဲ</T>
                <T bold num>
                  {ks(Math.max(0, effectivePaid - pay.cash))}
                </T>
              </Row>
            </View>
          )}
          <View style={[s.result, owe > 0 ? { backgroundColor: color.dangerSoft } : { backgroundColor: color.accentSoft }]}>
            <T bold tone={owe > 0 ? "danger" : "accent"}>
              {owe > 0 ? "ဒီအရောင်းမှာ ကြွေးတင်မယ်" : owe < 0 ? "ကြွေးဟောင်းထဲက နုတ်မယ်" : "အပြည့် ပေးပြီး"}
            </T>
            <T bold num tone={owe > 0 ? "danger" : "accent"}>
              {owe !== 0 ? ks(Math.abs(owe)) : oldDebt > 0 ? `ကြွေးကျန် ${num(oldDebt)}` : ""}
            </T>
          </View>
        </Card>
      </Section>

      <Field label="မှတ်ချက် (မထည့်လည်းရ)" value={note} onChangeText={setNote} maxLength={500} placeholder="ဥပမာ — မနက်ဖြန် လာယူမယ်" />

      <ErrorBox message={localError ?? error} />
      <Button label="အရောင်း သိမ်းမယ်" loading={saving} onPress={save} />
    </View>
  );
}

const s = StyleSheet.create({
  totalRow: { justifyContent: "space-between", marginTop: space.m, paddingTop: space.m, borderTopWidth: 1, borderTopColor: color.line },
  amountBox: { flexDirection: "row", alignItems: "center", gap: space.s, height: 60, paddingHorizontal: 14, borderWidth: 1, borderColor: color.field, borderRadius: radius.m },
  amountInput: { flex: 1, minWidth: 0, width: "100%", fontSize: 26, fontWeight: "700", color: color.ink, paddingVertical: 0 },
  result: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: space.s, marginTop: space.m, padding: space.m, borderRadius: radius.m },
});
