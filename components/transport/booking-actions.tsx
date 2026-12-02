"use client";

import { useActionState, useState } from "react";
import { Check, X } from "lucide-react";
import { updateBusBookingAction, type TransportActionState } from "@/app/actions/transport";
import { Button } from "@/components/ui/button";

export function BookingActions({ bookingId, currentStatus }: { bookingId: string; currentStatus: string }) {
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  const [demoStatus, setDemoStatus] = useState(currentStatus);
  const [state, formAction, pending] = useActionState<TransportActionState, FormData>(updateBusBookingAction, {});

  function demoUpdate(status: "approved" | "rejected") {
    setDemoStatus(status);
  }

  if (demoStatus !== "pending") {
    return <span className="text-xs font-semibold capitalize text-[var(--muted)]">{demoStatus}</span>;
  }

  if (demoMode) {
    return (
      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" onClick={() => demoUpdate("approved")}><Check className="size-4" />Approve</Button>
        <Button type="button" size="sm" variant="outline" onClick={() => demoUpdate("rejected")}><X className="size-4" />Reject</Button>
      </div>
    );
  }

  return (
    <div className="flex justify-end gap-2">
      <form action={formAction}><input type="hidden" name="booking_id" value={bookingId} /><input type="hidden" name="status" value="approved" /><Button size="sm" disabled={pending}><Check className="size-4" />Approve</Button></form>
      <form action={formAction}><input type="hidden" name="booking_id" value={bookingId} /><input type="hidden" name="status" value="rejected" /><Button size="sm" variant="outline" disabled={pending}><X className="size-4" />Reject</Button></form>
      {state.error && <p role="alert" className="text-xs text-[#914331]">{state.error}</p>}
      {state.success && <p role="status" className="text-xs text-[var(--green-dark)]">{state.success}</p>}
    </div>
  );
}
