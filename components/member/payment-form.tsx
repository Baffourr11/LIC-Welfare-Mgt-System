"use client";

import { useActionState, useState } from "react";
import { BanknoteArrowUp } from "lucide-react";
import { recordPaymentAction } from "@/app/actions/welfare";
import type { getMemberLedger } from "@/lib/welfare/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type MemberLedger = NonNullable<Awaited<ReturnType<typeof getMemberLedger>>>;

export function PaymentForm({ account }: { account: MemberLedger }) {
  const [demoSuccess, setDemoSuccess] = useState("");
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  const [state, formAction, pending] = useActionState(recordPaymentAction, {});

  async function submitDemoPayment(formData: FormData) {
    if (!demoMode) return formAction(formData);
    setDemoSuccess("Demo payment recorded locally. It is not persisted until Supabase is configured.");
  }

  return (
    <form action={submitDemoPayment} className="max-w-xl space-y-4 border border-[var(--line)] bg-white p-5 sm:p-7">
      <label className="block space-y-1.5 text-sm font-medium" htmlFor="amount">Payment amount (GH₵)
        <Input id="amount" name="amount" type="number" min="0.01" step="0.01" inputMode="decimal" required />
      </label>
      <label className="block space-y-1.5 text-sm font-medium" htmlFor="method">Payment method
        <select id="method" name="method" className="h-11 w-full rounded-md border border-[var(--line)] bg-white px-3 text-sm" defaultValue="cash">
          <option value="cash">Cash</option><option value="mobile_money">Mobile money</option><option value="bank">Bank</option>
        </select>
      </label>
      <label className="block space-y-1.5 text-sm font-medium" htmlFor="reference">Reference <span className="font-normal text-[var(--muted)]">(optional)</span>
        <Input id="reference" name="reference" maxLength={120} />
      </label>
      <label className="block space-y-1.5 text-sm font-medium" htmlFor="remainder_choice">Extra payment allocation
        <select id="remainder_choice" name="remainder_choice" className="h-11 w-full rounded-md border border-[var(--line)] bg-white px-3 text-sm" defaultValue="credit">
          <option value="credit">Keep as available credit</option><option value="advance">Apply to future dues</option>
        </select>
      </label>
      {account.availableCredit > 0 && (
        <label className="block space-y-1.5 text-sm font-medium" htmlFor="wallet_credit_to_use">Available credit to apply to dues (GH₵)
          <Input id="wallet_credit_to_use" name="wallet_credit_to_use" type="number" min="0" step="0.01" inputMode="decimal" defaultValue="0" />
        </label>
      )}
      {state.error && <p role="alert" className="rounded-md bg-[#fae7e2] px-3 py-2 text-sm text-[#914331]">{state.error}</p>}
      {state.success && <p role="status" className="rounded-md bg-[var(--mint)] px-3 py-2 text-sm text-[var(--green-dark)]">{state.success}</p>}
      {demoSuccess && <p role="status" className="rounded-md bg-[var(--mint)] px-3 py-2 text-sm text-[var(--green-dark)]">{demoSuccess}</p>}
      <Button disabled={pending}><BanknoteArrowUp className="size-4" />{pending ? "Recording..." : "Record payment"}</Button>
    </form>
  );
}