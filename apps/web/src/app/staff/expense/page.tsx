import { serverFetch } from "@/lib/auth-server";
import { yangonYmd } from "@/lib/utils";
import type { ExpenseCategory, ExpenseRow } from "@/lib/api-client";
import { ExpenseFlow } from "./expense-flow";

export const dynamic = "force-dynamic";

export default async function StaffExpensePage() {
  // Today (Yangon) so staff can see what is already in and not enter it twice.
  const dayStart = new Date(`${yangonYmd(new Date())}T00:00:00.000+06:30`).toISOString();
  const [categories, today] = await Promise.all([
    serverFetch<ExpenseCategory[]>("/api/expenses/categories"),
    serverFetch<ExpenseRow[]>(`/api/expenses?from=${encodeURIComponent(dayStart)}`),
  ]);
  return <ExpenseFlow categories={categories ?? []} today={today ?? []} />;
}
