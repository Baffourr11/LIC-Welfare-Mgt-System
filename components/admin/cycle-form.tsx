"use client";

import { useActionState, useRef } from "react";
import { CalendarPlus } from "lucide-react";
import { createContributionCycleAction } from "@/app/actions/welfare";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ActionToast } from "@/components/shared/action-toast";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";

export function CycleForm() {
  const [state, formAction, pending] = useActionState(createContributionCycleAction, {});
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form ref={formRef} action={formAction} className="ui-panel grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
      <ActionToast state={state} />
      <label className="space-y-1.5 text-sm font-medium" htmlFor="label">Cycle label
        <Input id="label" name="label" placeholder="December 2026" maxLength={80} required />
      </label>
      <label className="space-y-1.5 text-sm font-medium" htmlFor="due_date">Due date
        <Input id="due_date" name="due_date" type="date" required />
      </label>
      <label className="space-y-1.5 text-sm font-medium" htmlFor="amount">Flat contribution (GH₵)
        <Input id="amount" name="amount" type="number" min="0.01" step="0.01" inputMode="decimal" required />
      </label>
      <div className="flex flex-col justify-end gap-3">
        {state.error && <p role="alert" className="text-sm text-[#914331]">{state.error}</p>}
        {state.success && <p role="status" className="text-sm text-[var(--green-dark)]">{state.success}</p>}
        <ConfirmSubmitButton
          formRef={formRef}
          title="Create contribution cycle?"
          description="This will create the cycle and generate contribution obligations for eligible members."
          confirmLabel="Create cycle"
          disabled={pending}
          trigger={<Button type="button" className="w-full sm:w-fit" disabled={pending}><CalendarPlus className="size-4" />{pending ? "Creating..." : "Create cycle"}</Button>}
        />
      </div>
    </form>
  );
}