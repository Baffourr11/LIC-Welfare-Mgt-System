"use client";

import { useActionState, useRef } from "react";
import { Check, X } from "lucide-react";
import { updateBusBookingAction, type TransportActionState } from "@/app/actions/transport";
import { Button } from "@/components/ui/button";
import { ActionToast } from "@/components/shared/action-toast";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";

export function BookingActions({ bookingId, currentStatus }: { bookingId: string; currentStatus: string }) {
  const [state, formAction, pending] = useActionState<TransportActionState, FormData>(updateBusBookingAction, {});
  const rejectFormRef = useRef<HTMLFormElement>(null);

  if (currentStatus !== "pending") {
    return <span className="text-xs font-semibold capitalize text-muted-foreground">{currentStatus}</span>;
  }

  return (
    <div className="flex justify-end gap-2">
      <form action={formAction}><input type="hidden" name="booking_id" value={bookingId} /><input type="hidden" name="status" value="approved" /><Button size="sm" disabled={pending}><Check className="size-4" />Approve</Button></form>
      <form ref={rejectFormRef} action={formAction}><input type="hidden" name="booking_id" value={bookingId} /><input type="hidden" name="status" value="rejected" /><ConfirmSubmitButton formRef={rejectFormRef} title="Reject this booking?" description="The member's seat request will be rejected." confirmLabel="Reject booking" destructive disabled={pending} trigger={<Button type="button" size="sm" variant="outline" disabled={pending}><X className="size-4" />Reject</Button>} /></form>
      <ActionToast state={state} />
      {state.error && <p role="alert" className="text-xs text-[#914331]">{state.error}</p>}
      {state.success && <p role="status" className="text-xs text-[var(--green-dark)]">{state.success}</p>}
    </div>
  );
}
