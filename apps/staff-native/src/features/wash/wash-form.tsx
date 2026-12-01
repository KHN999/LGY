import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { Plus, Trash2 } from "lucide-react-native";
import { DateSheet } from "@/components/date-sheet";
import { QtyStepper } from "@/components/qty-stepper";
import { SelectField } from "@/components/select-field";
import { Button, Card, Chip, Empty, ErrorBox, Field, IconButton, Loading, Notice, Row, Screen, Section, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { invalidate } from "@/lib/cache";
import { useItemTypes, useStock } from "@/lib/data";
import { num } from "@/lib/format";
import { noonOf, useStaffDate, ymdLabel } from "@/lib/staff-date";
import { space } from "@/lib/theme";

export interface WashLine {
  inputItemTypeId: number | null;
  outputItemTypeId: number | null;
  qty: number;
}

export interface WashEdit {
  id: number;
  ymd: string;
  notes: string;
  lines: { inputItemTypeId: number; outputItemTypeId: number; qty: number }[];
}

/** New wash, or correcting a saved one (stock follows the correction). */
export function WashForm({ edit }: { edit?: WashEdit }) {
  const { shop } = useAuth();
  const { backdateIso, resetToToday } = useStaffDate();
  const { rows: stock } = useStock("WAREHOUSE");
  const { types } = useItemTypes();
  const [lines, setLines] = useState<WashLine[]>(edit?.lines ?? [{ inputItemTypeId: null, outputItemTypeId: null, qty: 0 }]);
  const [notes, setNotes] = useState(edit?.notes ?? "");
  const [ymd, setYmd] = useState(edit?.ymd ?? "");
  const [pickDate, setPickDate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // When correcting, this record's own pieces count as available again.
  const freed = new Map<number, number>();
  for (const l of edit?.lines ?? []) {
    freed.set(l.inputItemTypeId, (freed.get(l.inputItemTypeId) ?? 0) + l.qty);
    freed.set(l.outputItemTypeId, (freed.get(l.outputItemTypeId) ?? 0) - l.qty);
  }
  const avail = (id: number | null) => (id === null ? 0 : ((stock ?? []).find((r) => r.itemTypeId === id)?.qty ?? 0) + (freed.get(id) ?? 0));
  const inputs = (stock ?? [])
    .map((r) => ({ ...r, qty: avail(r.itemTypeId) }))
    .filter((r) => r.qty > 0 || edit?.lines.some((l) => l.inputItemTypeId === r.itemTypeId));
  const outputs = (types ?? []).filter((t) => t.isActive || edit?.lines.some((l) => l.outputItemTypeId === t.id));
  const setLine = (i: number, patch: Partial<WashLine>) => setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const clean = lines.filter((l) => l.inputItemTypeId && l.outputItemTypeId && l.qty > 0) as { inputItemTypeId: number; outputItemTypeId: number; qty: number }[];
  const pieces = clean.reduce((a, l) => a + l.qty, 0);

  async function save() {
    if (clean.length === 0) return setError("အရည်အသွေးမြင့်မည့် ပစ္စည်း ထည့်ပါ");
    setSaving(true);
    setError(null);
    try {
      if (edit) {
        await api.patch(`/wash/${edit.id}`, { lines: clean, notes: notes.trim(), occurredAt: ymd !== edit.ymd ? noonOf(ymd) : undefined });
      } else {
        await api.post("/wash", { lines: clean, notes: notes.trim() || undefined, occurredAt: backdateIso() });
        resetToToday();
      }
      invalidate(`${shop}.stock`);
      router.replace("/washes");
    } catch (e) {
      setError(errorText(e));
      setSaving(false);
    }
  }

  return (
    <Screen
      title={edit ? `မှတ်တမ်း ပြင်မယ် #${edit.id}` : "အရည်အသွေး မြင့်"}
      onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      footer={<Button label={pieces ? `သိမ်းမယ် · ${num(pieces)} ထည်` : "သိမ်းမယ်"} loading={saving} onPress={save} />}
    >
      {edit && <Notice tone="warn">သိမ်းလိုက်ရင် လက်ကျန်ပါ ပြင်ပေးပါတယ်။ အရင် မှတ်ထားတာကို ပြန်ဖျက်ပြီး ဒီအသစ်နဲ့ အစားထိုးပါတယ်။</Notice>}
      {!stock || !types ? (
        <Loading />
      ) : inputs.length === 0 ? (
        <Card>
          <Empty>ဂိုဒေါင်မှာ လက်ကျန် မရှိပါ</Empty>
        </Card>
      ) : (
        <>
          {lines.map((l, i) => (
            <Card key={i} style={{ gap: space.s }}>
              <Row style={{ justifyContent: "space-between" }}>
                <T bold tone="muted">
                  {i + 1}
                </T>
                {lines.length > 1 && <IconButton icon={Trash2} label="ဖယ်မယ်" onPress={() => setLines(lines.filter((_, j) => j !== i))} />}
              </Row>
              <SelectField
                label="မူလပစ္စည်း"
                value={l.inputItemTypeId}
                options={inputs.map((r) => ({ value: r.itemTypeId, label: r.labelMy, sub: `ဂိုဒေါင် ${num(r.qty)}` }))}
                onChange={(v) => setLine(i, { inputItemTypeId: v, qty: Math.min(l.qty, avail(v)) })}
              />
              <SelectField label="ဖြစ်လာ" value={l.outputItemTypeId} options={outputs.map((t) => ({ value: t.id, label: t.labelMy }))} onChange={(v) => setLine(i, { outputItemTypeId: v })} />
              <T size="label" tone="muted" bold>
                အရေအတွက်{l.inputItemTypeId ? ` — ရှိ ${num(avail(l.inputItemTypeId))}` : ""}
              </T>
              <QtyStepper value={l.qty} max={avail(l.inputItemTypeId)} onChange={(v) => setLine(i, { qty: v })} />
            </Card>
          ))}
          <Button label="ထပ်ထည့်" icon={Plus} variant="secondary" size="control" onPress={() => setLines([...lines, { inputItemTypeId: null, outputItemTypeId: null, qty: 0 }])} />
          {edit && (
            <Section label="ရက်စွဲ">
              <View style={{ flexDirection: "row" }}>
                <Chip label={ymdLabel(ymd)} on onPress={() => setPickDate(true)} />
              </View>
              <DateSheet open={pickDate} value={ymd} onPick={(d) => d && setYmd(d)} onClose={() => setPickDate(false)} />
            </Section>
          )}
          <Field label="မှတ်ချက် (မထည့်လည်းရ)" value={notes} onChangeText={setNotes} maxLength={500} />
        </>
      )}
      <ErrorBox message={error} />
    </Screen>
  );
}
