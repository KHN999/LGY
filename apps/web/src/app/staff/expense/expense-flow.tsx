"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, ApiError, type ExpenseCategory, type ExpenseRow } from "@/lib/api-client";
import { BANKS, bankLabel, type BankCode } from "@/lib/banks";
import { labels } from "@/lib/labels";
import { formatKyat } from "@/lib/utils";
import { useStaffDate } from "@/components/staff/staff-date";

const field =
  "w-full rounded-xl border bg-background px-3 py-3 text-base outline-none focus:ring-2 focus:ring-ring";
const QUICK = [1000, 2000, 5000, 10000, 20000, 50000];

/** Staff-side expense entry: pick what it was for, type the amount, save. */
export function ExpenseFlow({
  categories,
  today,
}: {
  categories: ExpenseCategory[];
  today: ExpenseRow[];
}) {
  const router = useRouter();
  const { backdateIso, resetToToday } = useStaffDate();

  // "Other" is the usual choice for small daily spending, so start there.
  const other = categories.find((c) => c.key === "misc" || c.labelMy.startsWith("အခြား"));
  const [categoryId, setCategoryId] = useState((other ?? categories[0])?.id ?? 0);
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState<"CASH" | "BANK_TRANSFER">("CASH");
  const [bank, setBank] = useState<BankCode | "">("");
  const [paidTo, setPaidTo] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!categoryId || amount <= 0) {
      setError(labels.errors.required);
      return;
    }
    if (method === "BANK_TRANSFER" && !bank) {
      setError(labels.paymentReceipt.bankRequired);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await api.post("/expenses", {
        categoryId,
        amount,
        method,
        bank: method === "BANK_TRANSFER" ? bank : undefined,
        expenseDate: backdateIso(),
        paidTo: paidTo.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      resetToToday();
      router.push("/staff?saved=expense");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : labels.errors.unknown);
    } finally {
      setSubmitting(false);
    }
  }

  const todayTotal = today.reduce((s, e) => s + e.amount, 0);
  const pill = (on: boolean) =>
    "rounded-xl border px-3 py-3 text-base font-semibold transition " +
    (on ? "border-2 border-emerald-500 bg-emerald-50 text-emerald-700" : "border-border bg-card");

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-4 p-3 pb-10 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <Link href="/staff" className="rounded-lg border px-3 py-1.5 text-sm">
          ← {labels.common.back}
        </Link>
        <h1 className="text-lg font-bold">{labels.expenses.staffTitle}</h1>
        <span className="w-16" />
      </div>

      <section className="rounded-2xl border bg-card p-4">
        <p className="mb-2 text-sm text-muted-foreground">{labels.expenses.category}</p>
        <div className="grid grid-cols-2 gap-2">
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategoryId(c.id)}
              className={pill(categoryId === c.id)}
            >
              {c.labelMy}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border bg-card p-4">
        <p className="mb-3 text-center text-sm text-muted-foreground">{labels.expenses.amount}</p>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          value={amount || ""}
          onChange={(e) => setAmount(Math.max(0, Math.round(Number(e.target.value) || 0)))}
          placeholder="0"
          className="mx-auto block w-56 rounded-xl border bg-background px-4 py-3 text-center text-3xl font-bold tabular-nums outline-none focus:ring-2 focus:ring-ring"
        />
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {QUICK.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setAmount(v)}
              className="rounded-lg border bg-card px-3 py-1 text-sm tabular-nums"
            >
              {formatKyat(v)}
            </button>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setMethod("CASH")} className={pill(method === "CASH")}>
            💵 {labels.paymentReceipt.methodCash}
          </button>
          <button
            type="button"
            onClick={() => setMethod("BANK_TRANSFER")}
            className={pill(method === "BANK_TRANSFER")}
          >
            🏦 {labels.paymentReceipt.methodBank}
          </button>
        </div>
        {method === "BANK_TRANSFER" && (
          <select
            aria-label={labels.paymentReceipt.bankChoose}
            value={bank}
            onChange={(e) => setBank(e.target.value as BankCode | "")}
            className={field + " mt-2 font-semibold " + (bank ? "" : "border-amber-500 text-muted-foreground")}
          >
            <option value="">🏦 {labels.paymentReceipt.bankChoose}</option>
            {BANKS.map((b) => (
              <option key={b} value={b}>
                {bankLabel(b)}
              </option>
            ))}
          </select>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
        <label className="flex flex-col gap-1 text-sm text-muted-foreground">
          {labels.expenses.whatFor}
          <input
            type="text"
            maxLength={500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={field + " text-foreground"}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-muted-foreground">
          {labels.expenses.paidToWho}
          <input
            type="text"
            maxLength={150}
            value={paidTo}
            onChange={(e) => setPaidTo(e.target.value)}
            className={field + " text-foreground"}
          />
        </label>
      </section>

      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-center text-destructive">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={submit}
        disabled={submitting || amount <= 0}
        className="rounded-2xl bg-emerald-600 py-5 text-2xl font-bold text-white shadow-lg active:scale-[0.98] disabled:opacity-50"
      >
        {submitting ? labels.common.saving : labels.common.save}
      </button>

      {today.length > 0 && (
        <section className="rounded-2xl border bg-card">
          <div className="flex items-center justify-between gap-2 border-b p-4">
            <p className="font-semibold">{labels.expenses.todayList}</p>
            <p className="text-sm text-muted-foreground">
              {labels.expenses.todayTotal}:{" "}
              <span className="font-semibold tabular-nums text-rose-600">{formatKyat(todayTotal)}</span>
            </p>
          </div>
          <ul className="flex flex-col divide-y">
            {today.map((e) => {
              const who = e.paidToEmployee?.name ?? e.paidToDriver?.name ?? e.paidTo;
              const isBank = e.method === "BANK_TRANSFER";
              return (
                <li key={e.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="font-medium">
                      {e.category.labelMy}
                      {who ? ` · ${who}` : ""}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {isBank
                        ? `🏦 ${labels.paymentReceipt.methodBank}${e.bank ? ` · ${bankLabel(e.bank)}` : ""}`
                        : `💵 ${labels.paymentReceipt.methodCash}`}
                      {e.notes ? ` · ${e.notes}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold tabular-nums text-rose-600">
                    {formatKyat(e.amount)}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
