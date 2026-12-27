"use client";

import { useActionState, useRef } from "react";
import { BusFront, Save, X } from "lucide-react";
import { cancelMemberBookingAction, createMemberBookingAction, updateMemberProfileAction, type MemberPortalState } from "@/app/actions/member";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ActionToast } from "@/components/shared/action-toast";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";

type ScheduleOption = { id: string; destination: string; departureAt: string; busName: string; capacity: number; booked: number };

function Feedback({ state }: { state: MemberPortalState }) {
  return <><ActionToast state={state} />{state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}{state.success && <p role="status" className="text-sm text-primary">{state.success}</p>}</>;
}

export function MemberProfileForm({ initialName, initialPhone }: { initialName: string; initialPhone: string }) {
  const [state, formAction, pending] = useActionState<MemberPortalState, FormData>(updateMemberProfileAction, {});
  return <Card><CardHeader className="pb-4"><CardTitle className="text-base">Contact details</CardTitle><CardDescription>Update your profile information.</CardDescription></CardHeader><CardContent><form action={formAction} className="max-w-lg space-y-3"><label className="block space-y-1.5 text-sm font-medium">Full name<Input name="full_name" defaultValue={initialName} required maxLength={160} /></label><label className="block space-y-1.5 text-sm font-medium">Phone number<Input name="phone" type="tel" autoComplete="tel" defaultValue={initialPhone} minLength={7} maxLength={40} required /></label><Feedback state={state} /><Button disabled={pending}><Save className="size-4" />{pending ? "Saving..." : "Save profile"}</Button></form></CardContent></Card>;
}

export function MemberBookingForm({ schedules }: { schedules: ScheduleOption[] }) {
  const [state, formAction, pending] = useActionState<MemberPortalState, FormData>(createMemberBookingAction, {});
  return <Card><CardHeader className="pb-4"><CardTitle className="text-base">Request a seat</CardTitle><CardDescription>Requests are reviewed by the transport team.</CardDescription></CardHeader><CardContent><form action={formAction} className="space-y-3">
    <label className="block space-y-1.5 text-sm font-medium">Upcoming trip
      <select name="schedule_id" required defaultValue=""><option value="" disabled>Select a trip</option>{schedules.map((schedule) => <option key={schedule.id} value={schedule.id}>{schedule.destination} · {new Date(schedule.departureAt).toLocaleString("en-GH", { dateStyle: "medium", timeStyle: "short" })} · {Math.max(0, schedule.capacity - schedule.booked)} seats remaining</option>)}</select>
    </label>
    <label className="block space-y-1.5 text-sm font-medium">Seats<Input name="seats" type="number" min="1" max="6" defaultValue="1" required /></label>
    <Feedback state={state} />
    <Button disabled={pending || !schedules.length}><BusFront className="size-4" />{pending ? "Submitting..." : "Request seats"}</Button>
  </form></CardContent></Card>;
}

export function MemberBookingCancel({ bookingId, status }: { bookingId: string; status: string }) {
  const [state, formAction, pending] = useActionState<MemberPortalState, FormData>(cancelMemberBookingAction, {});
  const formRef = useRef<HTMLFormElement>(null);
  if (status !== "pending") return <span className="text-xs capitalize text-muted-foreground">{status}</span>;
  return <form ref={formRef} action={formAction} className="flex flex-col items-end gap-1"><input type="hidden" name="booking_id" value={bookingId} /><ConfirmSubmitButton formRef={formRef} title="Cancel this booking request?" description="This will withdraw your pending seat request." confirmLabel="Cancel request" destructive disabled={pending} trigger={<Button type="button" size="sm" variant="ghost" disabled={pending}><X className="size-4" />Cancel request</Button>} /><Feedback state={state} /></form>;
}
