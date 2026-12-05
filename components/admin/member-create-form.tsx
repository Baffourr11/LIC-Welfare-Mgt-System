"use client";

import { useActionState } from "react";
import { UserPlus } from "lucide-react";
import { createActiveMemberAction, type MemberActionState } from "@/app/actions/members";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ActionToast } from "@/components/shared/action-toast";

export function MemberCreateForm() {
  const [state, formAction, pending] = useActionState<MemberActionState, FormData>(createActiveMemberAction, {});
  return (
    <form action={formAction} className="ui-panel mb-8 grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
      <ActionToast state={state} />
      <label className="space-y-1.5 text-sm font-medium" htmlFor="full_name">Full name<Input id="full_name" name="full_name" required /></label>
      <label className="space-y-1.5 text-sm font-medium" htmlFor="phone">Phone number<Input id="phone" name="phone" type="tel" autoComplete="tel" minLength={7} maxLength={40} required /></label>
      <label className="space-y-1.5 text-sm font-medium" htmlFor="email">Email<Input id="email" name="email" type="email" required /></label>
      <label className="space-y-1.5 text-sm font-medium" htmlFor="password">Temporary password<Input id="password" name="password" type="password" minLength={8} required /></label>
      {state.error && <p role="alert" className="rounded-md bg-[#fae7e2] px-3 py-2 text-sm text-[#914331] sm:col-span-2 lg:col-span-4">{state.error}</p>}
      {state.success && <p role="status" className="rounded-md bg-[var(--mint)] px-3 py-2 text-sm text-[var(--green-dark)] sm:col-span-2 lg:col-span-4">{state.success}</p>}
      <div className="sm:col-span-2 lg:col-span-4"><Button type="submit" disabled={pending}><UserPlus className="size-4" />{pending ? "Creating..." : "Create active member"}</Button></div>
    </form>
  );
}
