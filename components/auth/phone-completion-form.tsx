"use client";

import { useActionState } from "react";
import { Phone } from "lucide-react";
import { completeMemberProfileAction } from "@/app/actions/auth";
import { ActionToast } from "@/components/shared/action-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function PhoneCompletionForm({ initialPhone }: { initialPhone: string }) {
  const [state, formAction, pending] = useActionState(completeMemberProfileAction, {});

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <ActionToast state={state} />
      <label className="block space-y-1.5 text-sm font-medium" htmlFor="phone">
        Phone number
        <Input
          id="phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          minLength={7}
          maxLength={40}
          defaultValue={initialPhone}
          placeholder="+233 24 123 4567"
          required
        />
      </label>
      {state.error && <p role="alert" className="rounded-md bg-[#fae7e2] px-3 py-2 text-sm text-[#914331]">{state.error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>
        <Phone className="size-4" />
        {pending ? "Saving..." : "Save and continue"}
      </Button>
    </form>
  );
}
