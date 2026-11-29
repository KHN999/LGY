import { notFound } from "next/navigation";
import { serverFetch } from "@/lib/auth-server";
import { yangonYmd } from "@/lib/utils";
import type { InventoryEvent, ItemType, StockRow } from "@/lib/api-client";
import { WashFlow } from "../../wash/wash-flow";

export const dynamic = "force-dynamic";

/** Correct a saved wash: same form as a new one, filled with the record. */
export default async function EditWashPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [wash, warehouseStock, itemTypes] = await Promise.all([
    serverFetch<InventoryEvent>(`/api/wash/${id}`),
    serverFetch<StockRow[]>("/api/inventory/stock?location=WAREHOUSE"),
    serverFetch<ItemType[]>("/api/item-types"),
  ]);
  if (!wash || wash.voidedAt) notFound();

  // Lines are saved as OUT (input) then IN (output) per wash line, in order.
  const sorted = [...wash.lines].sort((a, b) => a.id - b.id);
  const outs = sorted.filter((l) => l.direction === "OUT");
  const ins = sorted.filter((l) => l.direction === "IN");
  const lines = outs.map((o, i) => ({
    inputItemTypeId: o.itemTypeId,
    outputItemTypeId: ins[i]?.itemTypeId ?? o.itemTypeId,
    qty: o.qty,
  }));

  return (
    <WashFlow
      warehouseStock={warehouseStock ?? []}
      itemTypes={itemTypes ?? []}
      edit={{ id: wash.id, ymd: yangonYmd(wash.occurredAt), notes: wash.notes ?? "", lines }}
    />
  );
}
