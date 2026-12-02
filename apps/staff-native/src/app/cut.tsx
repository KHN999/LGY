import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { History, Plus, Trash2 } from "lucide-react-native";
import { QtyStepper } from "@/components/qty-stepper";
import { SelectField } from "@/components/select-field";
import { Button, Card, Empty, ErrorBox, Field, IconButton, Loading, Row, Screen, Section, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { invalidate } from "@/lib/cache";
import { useItemTypes, useStock } from "@/lib/data";
import { num } from "@/lib/format";
import { useStaffDate } from "@/lib/staff-date";
import { color, space } from "@/lib/theme";

interface Out {
  itemTypeId: number | null;
  qty: number;
}

/** Rolls cut in the warehouse and the pieces they became. */
export default function CutScreen() {
  const { shop } = useAuth();
  const { backdateIso, resetToToday } = useStaffDate();
  const { rows: stock, error: stockError, refresh: reloadStock } = useStock("WAREHOUSE");
  const { types } = useItemTypes();
  const inStock = (stock ?? []).filter((r) => r.qty > 0).sort((a, b) => Number(a.sellable !== false) - Number(b.sellable !== false));
  const pieceTypes = (types ?? []).filter((t) => t.isActive).sort((a, b) => Number(!a.sellable) - Number(!b.sellable));
  const [rollId, setRollId] = useState<number | null>(null);
  const [rolls, setRolls] = useState(0);
  const [yards, setYards] = useState("");
  const [outs, setOuts] = useState<Out[]>([{ itemTypeId: null, qty: 0 }]);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const roll = inStock.find((r) => r.itemTypeId === (rollId ?? inStock[0]?.itemTypeId));
  const setOut = (i: number, patch: Partial<Out>) => setOuts(outs.map((o, j) => (j === i ? { ...o, ...patch } : o)));
  const cleanOuts = outs.filter((o) => o.itemTypeId !== null && o.qty > 0) as { itemTypeId: number; qty: number }[];
  const pieces = cleanOuts.reduce((a, o) => a + o.qty, 0);

  async function save() {
    if (!roll) return;
    if (rolls <= 0 && cleanOuts.length === 0) return setError("ဖြတ်တဲ့ အလိပ် သို့မဟုတ် ရတဲ့ ကွင်း ထည့်ပါ");
    setSaving(true);
    setError(null);
    try {
      await api.post("/cuts", {
        rollItemTypeId: roll.itemTypeId,
        rollsUsed: rolls > 0 ? rolls : undefined,
        yardsUsed: Number(yards) > 0 ? Number(yards) : undefined,
        outputs: cleanOuts,
        notes: notes.trim() || undefined,
        occurredAt: backdateIso(),
      });
      resetToToday();
      invalidate(`${shop}.stock`);
      router.replace("/cuts");
    } catch (e) {
      setError(errorText(e));
      setSaving(false);
    }
  }

  return (
    <Screen
      title="အလိပ်ဖြတ်"
      onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      right={<IconButton icon={History} label="အလိပ်ဖြတ် မှတ်တမ်း" onPress={() => router.push("/cuts")} />}
      footer={roll ? <Button label={pieces ? `သိမ်းမယ် · ${num(pieces)} ကွင်း` : "သိမ်းမယ်"} loading={saving} onPress={save} /> : undefined}
    >
      {!stock && stockError ? (
        <>
          <ErrorBox message={stockError} />
          <Button label="ပြန်ကြိုးစားမယ်" variant="secondary" onPress={reloadStock} />
        </>
      ) : !stock ? (
        <Loading />
      ) : inStock.length === 0 ? (
        <Card>
          <Empty>ဂိုဒေါင်မှာ အလိပ် မရှိပါ</Empty>
        </Card>
      ) : (
        <>
          <SelectField
            label="အလိပ် / အထည်"
            value={roll?.itemTypeId ?? null}
            options={inStock.map((r) => ({ value: r.itemTypeId, label: r.labelMy, sub: `ဂိုဒေါင် ${num(r.qty)}` }))}
            onChange={(v) => {
              setRollId(v);
              setRolls(0);
            }}
          />
          <Section label={`ဖြတ်တဲ့ အလိပ် — ရှိ ${num(roll?.qty ?? 0)}`}>
            <QtyStepper value={rolls} max={roll?.qty ?? 0} onChange={setRolls} />
          </Section>
          <Field label="စုစုပေါင်း ကိုက် (မထည့်လည်းရ)" value={yards} onChangeText={(t) => setYards(t.replace(/[^0-9.]/g, ""))} keyboardType="decimal-pad" />
          <Section label="ဖြတ်လို့ ရတဲ့ ကွင်း">
            {outs.map((o, i) => (
              <Card key={i} style={{ gap: space.s }}>
                <Row>
                  <View style={{ flex: 1 }}>
                    <SelectField value={o.itemTypeId} options={pieceTypes.map((t) => ({ value: t.id, label: t.labelMy }))} onChange={(v) => setOut(i, { itemTypeId: v })} placeholder="ကွင်း အမျိုးအစား ရွေးပါ" />
                  </View>
                  {outs.length > 1 && <IconButton icon={Trash2} label="ဖယ်မယ်" onPress={() => setOuts(outs.filter((_, j) => j !== i))} />}
                </Row>
                <QtyStepper value={o.qty} onChange={(v) => setOut(i, { qty: v })} />
              </Card>
            ))}
            <Button label="ကွင်း ထပ်ထည့်" icon={Plus} variant="secondary" size="control" onPress={() => setOuts([...outs, { itemTypeId: null, qty: 0 }])} />
          </Section>
          <Field label="မှတ်ချက် (မထည့်လည်းရ)" value={notes} onChangeText={setNotes} maxLength={500} />
        </>
      )}
      <ErrorBox message={error} />
      <View style={{ height: 1, backgroundColor: color.bg }} />
    </Screen>
  );
}
