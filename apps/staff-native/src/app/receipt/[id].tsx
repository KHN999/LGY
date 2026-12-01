import { router, useLocalSearchParams } from "expo-router";
import { ReceiptPanel } from "@/components/receipt-panel";
import { Empty, Screen } from "@/components/ui";

/** A saved sale's receipt, opened from Home or History. */
export default function ReceiptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const saleId = Number(id);
  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));
  return (
    <Screen title={`အရောင်း #${id}`} onBack={close}>
      {Number.isInteger(saleId) && saleId > 0 ? <ReceiptPanel saleId={saleId} /> : <Empty>ပြေစာ မတွေ့ပါ</Empty>}
    </Screen>
  );
}
