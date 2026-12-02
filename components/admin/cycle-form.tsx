"use client";

import { useActionState, useState } from "react";
import { CalendarPlus } from "lucide-react";
import { createContributionCycleAction } from "@/app/actions/welfare";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CycleForm() {
  const [demoSuccess, setDemoSuccess] = useState("");
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  const [state, formAction, pending] = useActionState(createContributionCycleAction, {});

  async function submitDemoCycle(formData: FormData) {
    if (!demoMode) return formAction(formData);
    setDemoSuccess("Demo cycle created locally. No obligations were persisted.");
  }

  return (
    <form action={submitDemoCycle} className="grid gap-4 border border-[var(--line)] bg-white p-5 sm:grid-cols-2 sm:p-6">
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
        {demoSuccess && <p role="status" className="text-sm text-[var(--green-dark)]">{demoSuccess}</p>}
        <Button className="w-full sm:w-fit" disabled={pending}><CalendarPlus className="size-4" />{pending ? "Creating..." : "Create cycle"}</Button>
      </div>
    </form>
  );
}