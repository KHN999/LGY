import { View } from "react-native";
import { BANK_LABEL, BANKS, ks, type BankCode } from "@/lib/format";
import { space } from "@/lib/theme";
import { Chip, Field, Row, Segmented, T } from "./ui";

export type PayMode = "CASH" | "BANK_TRANSFER" | "SPLIT";
export interface PayChoice {
  mode: PayMode;
  bank: BankCode | null;
  /** Cash part when splitting. */
  cash: number;
}
export const DEFAULT_PAY: PayChoice = { mode: "CASH", bank: null, cash: 0 };

/** Why this choice cannot be saved yet, or null. */
export function payProblem(amount: number, c: PayChoice): string | null {
  if (amount <= 0) return null;
  if (c.mode !== "CASH" && !c.bank) return "ဘယ်ဘဏ်လဲ ရွေးပါ";
  if (c.mode === "SPLIT" && !(c.cash > 0 && c.cash < amount)) return "ငွေသား ပမာဏ ထည့်ပါ (စုစုပေါင်းထက် နည်းရမယ်)";
  return null;
}

/** The method / bankAmount / bank fields the API's payment endpoints expect. */
export function payFields(amount: number, c: PayChoice) {
  const bank = c.mode !== "CASH" && c.bank ? c.bank : undefined;
  if (c.mode === "SPLIT") return { method: "CASH" as const, bankAmount: Math.max(0, amount - c.cash), bank };
  return { method: c.mode, bank };
}

/** Cash / bank / split chooser with the bank list. */
export function PayMethodPicker({
  amount,
  value,
  onChange,
  allowSplit = true,
}: {
  amount: number;
  value: PayChoice;
  onChange: (c: PayChoice) => void;
  allowSplit?: boolean;
}) {
  return (
    <View style={{ gap: space.s }}>
      <Segmented
        options={[
          { value: "CASH" as const, label: "ငွေသား" },
          { value: "BANK_TRANSFER" as const, label: "ဘဏ်လွှဲ" },
          ...(allowSplit ? [{ value: "SPLIT" as const, label: "ခွဲပေး" }] : []),
        ]}
        value={value.mode}
        onChange={(mode) => onChange({ ...value, mode })}
      />
      {value.mode !== "CASH" && (
        <Row style={{ flexWrap: "wrap" }}>
          {BANKS.map((b) => (
            <Chip key={b} label={BANK_LABEL[b]} on={value.bank === b} onPress={() => onChange({ ...value, bank: b })} />
          ))}
        </Row>
      )}
      {value.mode === "SPLIT" && amount > 0 && (
        <View style={{ gap: space.s }}>
          <Field
            label="ငွေသား ပမာဏ"
            keyboardType="number-pad"
            value={value.cash ? String(value.cash) : ""}
            onChangeText={(t) => onChange({ ...value, cash: Math.max(0, Math.round(Number(t.replace(/[^0-9]/g, "")) || 0)) })}
          />
          <Row style={{ justifyContent: "space-between" }}>
            <T tone="muted">ဘဏ်လွှဲ</T>
            <T bold num>
              {ks(Math.max(0, amount - value.cash))}
            </T>
          </Row>
        </View>
      )}
    </View>
  );
}
