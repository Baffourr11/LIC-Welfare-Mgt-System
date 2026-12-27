"use client";

import { useActionState, useRef } from "react";
import { Banknote, Bell, HandHeart, Save } from "lucide-react";
import {
  createAssistanceAction,
  createExpenseAction,
  createTransportScheduleAction,
  markAssistanceDisbursedAction,
  reviewAssistanceAction,
  saveOrganizationSettingsAction,
  sendNotificationAction,
  type OperationFormState,
} from "@/app/actions/operations";
import { recordPaymentAction, type WelfareActionState } from "@/app/actions/welfare";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ActionToast } from "@/components/shared/action-toast";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";

type MemberOption = { id: string; membershipNumber: string; name: string };

function FormFeedback({ state }: { state: OperationFormState }) {
  return (
    <>
      <ActionToast state={state} />
      {state.error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{state.error}</p>}
      {state.success && <p role="status" className="rounded-md border border-primary/20 bg-primary/10 px-3 py-2 text-sm text-primary">{state.success}</p>}
    </>
  );
}

export function AssistanceRequestForm({ members }: { members: MemberOption[] }) {
  const [state, formAction, pending] = useActionState<OperationFormState, FormData>(createAssistanceAction, {});
  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="text-base">Log assistance request</CardTitle>
        <CardDescription>Create a case for an active member.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium">Member
            <select name="member_id" required defaultValue=""><option value="" disabled>Select a member</option>{members.map((member) => <option key={member.id} value={member.id}>{member.name} · {member.membershipNumber}</option>)}</select>
          </label>
          <label className="space-y-1.5 text-sm font-medium">Category
            <select name="category" defaultValue="emergency"><option value="bereavement">Bereavement</option><option value="medical">Medical</option><option value="marriage">Marriage</option><option value="childbirth">Childbirth</option><option value="emergency">Emergency support</option><option value="education">Education</option></select>
          </label>
          <label className="space-y-1.5 text-sm font-medium">Requested amount (GH₵)<Input name="requested_amount" type="number" min="0" step="0.01" required /></label>
          <label className="space-y-1.5 text-sm font-medium sm:col-span-2">Case notes<textarea name="details" required maxLength={2000} rows={3} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label>
          <div className="space-y-2 sm:col-span-2"><FormFeedback state={state} /><Button disabled={pending}><HandHeart className="size-4" />{pending ? "Saving..." : "Create case"}</Button></div>
        </form>
      </CardContent>
    </Card>
  );
}

export function AdminPaymentForm({ members }: { members: MemberOption[] }) {
  const [state, formAction, pending] = useActionState<WelfareActionState, FormData>(recordPaymentAction, {});
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <Card>
      <CardHeader className="pb-4"><CardTitle className="text-base">Record payment</CardTitle><CardDescription>Payments settle the oldest outstanding dues first.</CardDescription></CardHeader>
      <CardContent>
        <form ref={formRef} action={formAction} className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium sm:col-span-2">Member
            <select name="member_id" required defaultValue=""><option value="" disabled>Select a member</option>{members.map((member) => <option key={member.id} value={member.id}>{member.name} · {member.membershipNumber}</option>)}</select>
          </label>
          <label className="space-y-1.5 text-sm font-medium">Amount (GH₵)<Input name="amount" type="number" min="0.01" step="0.01" inputMode="decimal" required /></label>
          <label className="space-y-1.5 text-sm font-medium">Payment method
            <select name="method" defaultValue="cash"><option value="cash">Cash</option><option value="mobile_money">Mobile money</option><option value="bank">Bank transfer</option></select>
          </label>
          <label className="space-y-1.5 text-sm font-medium sm:col-span-2">Transaction reference<Input name="reference" maxLength={120} /></label>
          <label className="space-y-1.5 text-sm font-medium sm:col-span-2">Remaining amount after dues
            <select name="remainder_choice" defaultValue="credit"><option value="credit">Keep as member credit</option><option value="advance">Apply to future dues</option></select>
          </label>
          <div className="space-y-2 sm:col-span-2"><FormFeedback state={state} /><ConfirmSubmitButton
            formRef={formRef}
            title="Record this payment?"
            description="Confirm the member and amount. This will post the payment and allocate it to the ledger."
            confirmLabel="Record payment"
            disabled={pending}
            trigger={<Button type="button" disabled={pending}><Banknote className="size-4" />{pending ? "Recording..." : "Record payment"}</Button>}
          /></div>
        </form>
      </CardContent>
    </Card>
  );
}

export function AssistanceReviewForm({ requestId, requestedAmount, status }: { requestId: string; requestedAmount: number; status: string }) {
  const [state, formAction, pending] = useActionState<OperationFormState, FormData>(reviewAssistanceAction, {});
  const [disbursementState, disburseAction, disbursementPending] = useActionState<OperationFormState, FormData>(markAssistanceDisbursedAction, {});
  const reviewFormRef = useRef<HTMLFormElement>(null);
  const reviewStatusRef = useRef<HTMLInputElement>(null);
  const disbursementFormRef = useRef<HTMLFormElement>(null);
  if (status === "disbursed" || status === "declined") return <span className="text-xs text-muted-foreground">Reviewed</span>;
  if (status === "approved") {
    return <form ref={disbursementFormRef} action={disburseAction} className="flex min-w-[220px] flex-col items-end gap-2"><input type="hidden" name="request_id" value={requestId} /><select name="method" aria-label="Disbursement payment method" defaultValue="bank"><option value="cash">Cash</option><option value="mobile_money">Mobile money</option><option value="bank">Bank transfer</option></select><Input name="reference" maxLength={120} placeholder="Voucher reference" aria-label="Voucher reference" className="h-9 w-44" /><ConfirmSubmitButton formRef={disbursementFormRef} title="Disburse this assistance?" description="This records the payment and creates a corresponding welfare expense." confirmLabel="Disburse & log expense" disabled={disbursementPending} trigger={<Button type="button" size="sm" variant="secondary" disabled={disbursementPending}>{disbursementPending ? "Recording..." : "Disburse & log expense"}</Button>} /><FormFeedback state={disbursementState} /></form>;
  }
  return (
    <form ref={reviewFormRef} action={formAction} className="flex min-w-[220px] flex-col items-end gap-2">
      <input type="hidden" name="request_id" value={requestId} />
      <input ref={reviewStatusRef} type="hidden" name="status" value="approved" />
      <Input name="approved_amount" type="number" min="0" step="0.01" defaultValue={(requestedAmount / 100).toFixed(2)} aria-label="Approved amount in Ghana cedis" className="h-9 w-36" />
      <Input name="review_notes" maxLength={1000} placeholder="Optional review note" aria-label="Review note" className="h-9 w-44" />
      <div className="flex gap-2">
        <ConfirmSubmitButton
          formRef={reviewFormRef}
          beforeSubmit={() => { if (reviewStatusRef.current) reviewStatusRef.current.value = "declined"; }}
          title="Decline this assistance request?"
          description="The request will be marked as declined and cannot be disbursed."
          confirmLabel="Decline request"
          destructive
          disabled={pending}
          trigger={<Button type="button" size="sm" variant="outline" disabled={pending}>Decline</Button>}
        />
        <Button type="button" size="sm" disabled={pending} onClick={() => { if (reviewStatusRef.current) reviewStatusRef.current.value = "approved"; reviewFormRef.current?.requestSubmit(); }}>Approve</Button>
      </div>
      <FormFeedback state={state} />
    </form>
  );
}

export function ExpenditureForm() {
  const [state, formAction, pending] = useActionState<OperationFormState, FormData>(createExpenseAction, {});
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <Card>
      <CardHeader className="pb-4"><CardTitle className="text-base">Record expenditure</CardTitle><CardDescription>Log a paid welfare or operational expense.</CardDescription></CardHeader>
      <CardContent>
        <form ref={formRef} action={formAction} className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium">Payee or vendor<Input name="payee" required maxLength={160} /></label>
          <label className="space-y-1.5 text-sm font-medium">Category
            <select name="category" defaultValue="administrative"><option value="welfare">Welfare disbursement</option><option value="transport">Transport & logistics</option><option value="administrative">Administrative</option><option value="event">Event & hospitality</option><option value="supplies">Equipment & supplies</option></select>
          </label>
          <label className="space-y-1.5 text-sm font-medium">Amount (GH₵)<Input name="amount" type="number" min="0.01" step="0.01" required /></label>
          <label className="space-y-1.5 text-sm font-medium">Payment method
            <select name="method" defaultValue="cash"><option value="cash">Cash</option><option value="mobile_money">Mobile money</option><option value="bank">Bank transfer</option></select>
          </label>
          <label className="space-y-1.5 text-sm font-medium">Voucher or reference<Input name="reference" maxLength={120} /></label>
          <label className="space-y-1.5 text-sm font-medium">Description<Input name="description" required maxLength={500} /></label>
          <div className="space-y-2 sm:col-span-2"><FormFeedback state={state} /><ConfirmSubmitButton
            formRef={formRef}
            title="Record this expenditure?"
            description="Confirm the payee, amount, and payment details. This will add an expense to the welfare ledger."
            confirmLabel="Save expenditure"
            disabled={pending}
            trigger={<Button type="button" disabled={pending}><Banknote className="size-4" />{pending ? "Saving..." : "Save expenditure"}</Button>}
          /></div>
        </form>
      </CardContent>
    </Card>
  );
}

export function NotificationComposer() {
  const [state, formAction, pending] = useActionState<OperationFormState, FormData>(sendNotificationAction, {});
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <Card>
      <CardHeader className="pb-4"><CardTitle className="text-base">New announcement</CardTitle><CardDescription>Creates an in-app notification for all active members.</CardDescription></CardHeader>
      <CardContent>
        <form ref={formRef} action={formAction} className="space-y-3">
          <label className="block space-y-1.5 text-sm font-medium">Subject<Input name="title" required maxLength={120} /></label>
          <label className="block space-y-1.5 text-sm font-medium">Message<textarea name="body" required maxLength={4000} rows={5} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label>
          <p className="text-xs text-muted-foreground">SMS and email delivery require a configured provider; this action queues in-app delivery only.</p>
          <FormFeedback state={state} />
          <ConfirmSubmitButton
            formRef={formRef}
            title="Send this announcement?"
            description="This queues the in-app announcement for all active members."
            confirmLabel="Send announcement"
            disabled={pending}
            trigger={<Button type="button" disabled={pending}><Bell className="size-4" />{pending ? "Sending..." : "Send announcement"}</Button>}
          />
        </form>
      </CardContent>
    </Card>
  );
}

export function OrganizationSettingsForm({ initial }: { initial: { organizationName: string; currency: string; fiscalYearStart: string } }) {
  const [state, formAction, pending] = useActionState<OperationFormState, FormData>(saveOrganizationSettingsAction, {});
  return (
    <Card>
      <CardHeader className="pb-4"><CardTitle className="text-base">Organization profile</CardTitle><CardDescription>Update the church name and financial display settings.</CardDescription></CardHeader>
      <CardContent>
        <form action={formAction} className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium">Organization name<Input name="organization_name" defaultValue={initial.organizationName} required maxLength={160} /></label>
          <label className="space-y-1.5 text-sm font-medium">Currency
            <select name="currency" defaultValue={initial.currency}><option value="GHS">Ghana cedi (GHS)</option><option value="USD">US dollar (USD)</option><option value="GBP">Pound sterling (GBP)</option></select>
          </label>
          <label className="space-y-1.5 text-sm font-medium">Fiscal year starts (MM-DD)<Input name="fiscal_year_start" defaultValue={initial.fiscalYearStart} pattern="\d{2}-\d{2}" required /></label>
          <div className="flex items-end"><Button disabled={pending}><Save className="size-4" />{pending ? "Saving..." : "Save settings"}</Button></div>
          <div className="space-y-2 sm:col-span-2"><FormFeedback state={state} /></div>
        </form>
      </CardContent>
    </Card>
  );
}

export function TransportScheduleForm({ buses, drivers }: { buses: { id: string; name: string; capacity: number }[]; drivers: { id: string; name: string }[] }) {
  const [state, formAction, pending] = useActionState<OperationFormState, FormData>(createTransportScheduleAction, {});
  return (
    <Card>
      <CardHeader className="pb-4"><CardTitle className="text-base">Schedule a trip</CardTitle><CardDescription>Create an upcoming church bus route.</CardDescription></CardHeader>
      <CardContent>
        <form action={formAction} className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium">Bus
            <select name="bus_id" required defaultValue=""><option value="" disabled>Select a bus</option>{buses.map((bus) => <option key={bus.id} value={bus.id}>{bus.name} · {bus.capacity} seats</option>)}</select>
          </label>
          <label className="space-y-1.5 text-sm font-medium">Driver
            <select name="driver_id" defaultValue=""><option value="">Unassigned</option>{drivers.map((driver) => <option key={driver.id} value={driver.id}>{driver.name}</option>)}</select>
          </label>
          <label className="space-y-1.5 text-sm font-medium">Destination<Input name="destination" required maxLength={200} placeholder="Sunday service" /></label>
          <label className="space-y-1.5 text-sm font-medium">Departure date and time<Input name="departure_at" type="datetime-local" required /></label>
          <div className="space-y-2 sm:col-span-2"><FormFeedback state={state} /><Button disabled={pending}>{pending ? "Scheduling..." : "Schedule trip"}</Button></div>
        </form>
      </CardContent>
    </Card>
  );
}
