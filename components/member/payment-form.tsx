"use client";

import { useActionState, useEffect, useRef } from "react";
import { ArrowUpRight, LockKeyhole } from "lucide-react";
import { initializePaystackPaymentAction } from "@/app/actions/paystack";
import type { PaystackActionState } from "@/app/actions/paystack";
import type { getMemberLedger } from "@/lib/welfare/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";

type MemberLedger = NonNullable<Awaited<ReturnType<typeof getMemberLedger>>>;

export function PaymentForm({
  account,
  paymentStatus,
}: {
  account: MemberLedger;
  paymentStatus?: string;
}) {
  const [state, formAction, pending] = useActionState<PaystackActionState, FormData>(initializePaystackPaymentAction, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.authorizationUrl) window.location.assign(state.authorizationUrl);
  }, [state.authorizationUrl]);

  const paymentMessage = paymentStatus === "success"
    ? "Paystack confirmed your payment and it has been added to your welfare ledger."
    : paymentStatus === "pending"
      ? "Your payment is still processing. The ledger will update once Paystack confirms it."
      : paymentStatus === "failed"
        ? "The payment was not completed. You can try again."
        : undefined;

  return (
    <form ref={formRef} action={formAction} className="ui-panel max-w-xl space-y-4 p-5 sm:p-7">
      {paymentMessage && (
        <p role="status" className="rounded-md bg-[var(--mint)] px-3 py-2 text-sm text-[var(--green-dark)]">
          {paymentMessage}
        </p>
      )}
      <label className="block space-y-1.5 text-sm font-medium" htmlFor="amount">Payment amount (GH₵)
        <Input id="amount" name="amount" type="number" min="0.01" step="0.01" inputMode="decimal" required />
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
      <div className="flex items-start gap-2 rounded-md bg-muted/60 p-3 text-xs leading-5 text-muted-foreground">
        <LockKeyhole className="mt-0.5 size-4 shrink-0" />
        <span>You will complete payment securely on Paystack. Available methods depend on Paystack checkout and your location.</span>
      </div>
      {state.error && <p role="alert" className="rounded-md bg-[#fae7e2] px-3 py-2 text-sm text-[#914331]">{state.error}</p>}
      <ConfirmSubmitButton
        formRef={formRef}
        title="Continue to secure checkout?"
        description="You will be redirected to Paystack to authorize this payment. Your welfare ledger is updated only after Paystack confirms it."
        confirmLabel="Continue to Paystack"
        disabled={pending}
        trigger={<Button type="button" disabled={pending}><ArrowUpRight className="size-4" />{pending ? "Starting checkout..." : "Continue to Paystack"}</Button>}
      />
    </form>
  );
}