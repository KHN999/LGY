import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ErrorBox, Loading, Screen } from "@/components/ui";
import { WashForm, type WashEdit } from "@/features/wash/wash-form";
import { api, errorText } from "@/lib/api";
import { yangonYmd } from "@/lib/format";

interface WashEvent {
  id: number;
  occurredAt: string;
  notes: string | null;
  voidedAt: string | null;
  lines: { id: number; direction: "IN" | "OUT"; itemTypeId: number; qty: number }[];
}

/** Correct a saved wash: same form, filled with the record. */
export default function EditWash() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [edit, setEdit] = useState<WashEdit | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<WashEvent>(`/wash/${id}`)
      .then((w) => {
        if (w.voidedAt) return setError("ပယ်ဖျက်ထားတဲ့ မှတ်တမ်းကို ပြင်လို့ မရပါ");
        // Lines are saved as OUT (input) then IN (output) per wash line, in order.
        const sorted = [...w.lines].sort((a, b) => a.id - b.id);
        const outs = sorted.filter((l) => l.direction === "OUT");
        const ins = sorted.filter((l) => l.direction === "IN");
        setEdit({
          id: w.id,
          ymd: yangonYmd(w.occurredAt),
          notes: w.notes ?? "",
          lines: outs.map((o, i) => ({ inputItemTypeId: o.itemTypeId, outputItemTypeId: ins[i]?.itemTypeId ?? o.itemTypeId, qty: o.qty })),
        });
      })
      .catch((e) => setError(errorText(e)));
  }, [id]);

  if (!edit)
    return (
      <Screen title="မှတ်တမ်း ပြင်မယ်" onBack={() => router.back()}>
        {error ? <ErrorBox message={error} /> : <Loading />}
      </Screen>
    );
  return <WashForm edit={edit} />;
}
