import { router } from "expo-router";
import { CustomerList } from "@/components/customer-picker";
import { Row, Screen, T } from "@/components/ui";
import { useCustomers } from "@/lib/data";
import { ks } from "@/lib/format";

/** Everyone who owes, biggest first; tap for their ledger. */
export default function DebtsScreen() {
  const { customers } = useCustomers();
  const debtors = (customers ?? []).filter((c) => c.balance > 0);
  const total = debtors.reduce((a, c) => a + c.balance, 0);
  return (
    <Screen title="အကြွေးစာရင်း" onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}>
      {customers && (
        <Row style={{ justifyContent: "space-between" }}>
          <T tone="muted">{debtors.length} ယောက်</T>
          <T bold tone="danger" num>
            စုစုပေါင်း {ks(total)}
          </T>
        </Row>
      )}
      <CustomerList debtorsOnly limit={1000} onPick={(c) => router.push(`/customers/${c.id}`)} />
    </Screen>
  );
}
