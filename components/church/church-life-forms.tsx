"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { Banknote, Bell, CalendarPlus, Check, DoorOpen, HandHeart, Save, UsersRound } from "lucide-react";
import {
	addCareNoteAction,
	assignVolunteerAction,
	createChurchEventAction,
	createChurchRoomAction,
	createGivingFundAction,
	createMinistryAction,
	recordEventAttendanceAction,
	recordGivingAction,
	registerForEventAction,
	requestRoomBookingAction,
	saveFormDraftAction,
	saveMemberPreferencesAction,
	submitCareRequestAction,
	submitVolunteerAvailabilityAction,
	updateCareRequestAction,
	reviewRoomBookingAction,
	createGivingPledgeAction,
	type ChurchActionState,
} from "@/app/actions/church-life";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ActionToast } from "@/components/shared/action-toast";

type Option = { id: string; label: string };
type Draft = Record<string, string>;

function Feedback({ state }: { state: ChurchActionState }) {
	return <><ActionToast state={state} />{state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}{state.success && <p role="status" className="text-sm text-primary">{state.success}</p>}</>;
}

function SaveDraftButton({ formRef, formKey }: { formRef: React.RefObject<HTMLFormElement | null>; formKey: string }) {
	const [state, setState] = useState<ChurchActionState>({});
	const [pending, startTransition] = useTransition();
	function save() {
		if (!formRef.current) return;
		const formData = new FormData(formRef.current);
		formData.set("form_key", formKey);
		startTransition(async () => setState(await saveFormDraftAction({}, formData)));
	}
	return <div className="flex items-center gap-3"><Button type="button" size="sm" variant="outline" disabled={pending} onClick={save}><Save className="size-4" />{pending ? "Saving draft..." : "Save draft"}</Button><Feedback state={state} /></div>;
}

function SelectOptions({ name, label, options, initial = "" }: { name: string; label: string; options: Option[]; initial?: string }) {
	return <label className="grid gap-1.5 text-sm font-medium">{label}<select name={name} required defaultValue={initial} className="h-10 rounded-md border border-input bg-background px-3 text-sm"><option value="" disabled>Select {label.toLowerCase()}</option>{options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label>;
}

export function ChurchEventForm() {
	const [state, action, pending] = useActionState<ChurchActionState, FormData>(createChurchEventAction, {});
	return <form action={action} className="grid gap-3 sm:grid-cols-2">
		<label className="grid gap-1.5 text-sm font-medium">Event title<Input name="title" maxLength={160} required /></label>
		<label className="grid gap-1.5 text-sm font-medium">Type<select name="event_type" defaultValue="service" className="h-10 rounded-md border border-input bg-background px-3"><option value="service">Service</option><option value="meeting">Meeting</option><option value="community">Community</option><option value="other">Other</option></select></label>
		<label className="grid gap-1.5 text-sm font-medium">Starts<Input name="starts_at" type="datetime-local" required /></label>
		<label className="grid gap-1.5 text-sm font-medium">Ends<Input name="ends_at" type="datetime-local" required /></label>
		<label className="grid gap-1.5 text-sm font-medium">Location<Input name="location" maxLength={160} /></label>
		<label className="grid gap-1.5 text-sm font-medium">Capacity (optional)<Input name="capacity" type="number" min="1" step="1" /></label>
		<label className="grid gap-1.5 text-sm font-medium sm:col-span-2">Description<textarea name="description" maxLength={2000} rows={2} className="rounded-md border border-input bg-background px-3 py-2 text-sm" /></label>
		<div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2"><label className="flex items-center gap-2 text-sm"><input name="registration_required" type="checkbox" /> Registration required</label><div className="flex items-center gap-3"><label className="flex items-center gap-2 text-sm"><input name="status" type="checkbox" value="draft" /> Save as draft</label><Button disabled={pending}><CalendarPlus className="size-4" />{pending ? "Saving..." : "Save event"}</Button></div></div>
		<div className="sm:col-span-2"><Feedback state={state} /></div>
	</form>;
}

export function EventRegistrationButton({ eventId }: { eventId: string }) {
	const [state, action, pending] = useActionState<ChurchActionState, FormData>(registerForEventAction, {});
	return <form action={action} className="flex flex-col items-start gap-1"><input type="hidden" name="event_id" value={eventId} /><Button size="sm" disabled={pending}><CalendarPlus className="size-4" />{pending ? "Registering..." : "Register"}</Button><Feedback state={state} /></form>;
}

export function AttendanceButton({ eventId, memberId }: { eventId: string; memberId: string }) {
	const [state, action, pending] = useActionState<ChurchActionState, FormData>(recordEventAttendanceAction, {});
	return <form action={action} className="flex flex-wrap items-center gap-2"><input type="hidden" name="event_id" value={eventId} /><input type="hidden" name="member_id" value={memberId} /><Button size="sm" variant="outline" disabled={pending}><Check className="size-4" />{pending ? "Saving..." : "Check in"}</Button><Feedback state={state} /></form>;
}

export function GivingFundForm() {
	const [state, action, pending] = useActionState<ChurchActionState, FormData>(createGivingFundAction, {});
	return <form action={action} className="grid gap-3 sm:grid-cols-[1fr_1.5fr_auto]"><label className="grid gap-1.5 text-sm font-medium">Fund name<Input name="name" maxLength={100} required /></label><label className="grid gap-1.5 text-sm font-medium">Description<Input name="description" maxLength={500} /></label><Button className="self-end" disabled={pending}><Banknote className="size-4" />Add fund</Button><div className="sm:col-span-3"><Feedback state={state} /></div></form>;
}

export function GivingPledgeForm({ funds, draft = {} }: { funds: Option[]; draft?: Draft }) {
	const [state, action, pending] = useActionState<ChurchActionState, FormData>(createGivingPledgeAction, {});
	const formRef = useRef<HTMLFormElement>(null);
	return <form ref={formRef} action={action} className="grid gap-3 sm:grid-cols-2">
		<SelectOptions name="fund_id" label="Fund" options={funds} initial={draft.fund_id} />
		<label className="grid gap-1.5 text-sm font-medium">Amount<Input name="amount" type="number" inputMode="decimal" min="0.01" step="0.01" defaultValue={draft.amount} required /></label>
		<label className="grid gap-1.5 text-sm font-medium">Frequency<select name="frequency" defaultValue={draft.frequency || "once"} className="h-10 rounded-md border border-input bg-background px-3"><option value="once">One-time</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="annually">Annually</option></select></label>
		<label className="grid gap-1.5 text-sm font-medium">Target date (optional)<Input name="due_on" type="date" defaultValue={draft.due_on} /></label>
		<div className="flex flex-wrap items-center gap-3 sm:col-span-2"><Button disabled={pending}>{pending ? "Saving..." : "Save pledge"}</Button><SaveDraftButton formRef={formRef} formKey="giving-pledge" /></div><div className="sm:col-span-2"><Feedback state={state} /></div>
	</form>;
}

export function GivingRecordForm({ members, funds }: { members: Option[]; funds: Option[] }) {
	const [state, action, pending] = useActionState<ChurchActionState, FormData>(recordGivingAction, {});
	return <form action={action} className="grid gap-3 sm:grid-cols-2">
		<SelectOptions name="member_id" label="Member" options={members} /><SelectOptions name="fund_id" label="Fund" options={funds} />
		<label className="grid gap-1.5 text-sm font-medium">Amount<Input name="amount" type="number" inputMode="decimal" min="0.01" step="0.01" required /></label>
		<label className="grid gap-1.5 text-sm font-medium">Method<select name="method" defaultValue="cash" className="h-10 rounded-md border border-input bg-background px-3"><option value="cash">Cash</option><option value="mobile_money">Mobile money</option><option value="bank">Bank transfer</option></select></label>
		<label className="grid gap-1.5 text-sm font-medium sm:col-span-2">Reference<Input name="reference" maxLength={120} /></label>
		<div className="space-y-2 sm:col-span-2"><Button disabled={pending}><Banknote className="size-4" />{pending ? "Recording..." : "Record gift"}</Button><Feedback state={state} /></div>
	</form>;
}

export function MinistryForm() {
	const [state, action, pending] = useActionState<ChurchActionState, FormData>(createMinistryAction, {});
	return <form action={action} className="grid gap-3 sm:grid-cols-[1fr_1.5fr_auto]"><label className="grid gap-1.5 text-sm font-medium">Ministry name<Input name="name" maxLength={100} required /></label><label className="grid gap-1.5 text-sm font-medium">Description<Input name="description" maxLength={500} /></label><Button className="self-end" disabled={pending}><UsersRound className="size-4" />Add ministry</Button><div className="sm:col-span-3"><Feedback state={state} /></div></form>;
}

export function VolunteerAvailabilityForm({ ministries, draft = {} }: { ministries: Option[]; draft?: Draft }) {
	const [state, action, pending] = useActionState<ChurchActionState, FormData>(submitVolunteerAvailabilityAction, {});
	const formRef = useRef<HTMLFormElement>(null);
	return <form ref={formRef} action={action} className="grid gap-3 sm:grid-cols-2">
		<SelectOptions name="ministry_id" label="Ministry" options={ministries} initial={draft.ministry_id} />
		<label className="grid gap-1.5 text-sm font-medium">Available from<Input name="available_from" type="date" defaultValue={draft.available_from} required /></label>
		<label className="grid gap-1.5 text-sm font-medium">Available through<Input name="available_to" type="date" defaultValue={draft.available_to} /></label>
		<label className="grid gap-1.5 text-sm font-medium">Notes<Input name="notes" maxLength={500} defaultValue={draft.notes} /></label>
		<div className="flex flex-wrap items-center gap-3 sm:col-span-2"><Button disabled={pending}>{pending ? "Saving..." : "Share availability"}</Button><SaveDraftButton formRef={formRef} formKey="volunteer-availability" /></div><div className="sm:col-span-2"><Feedback state={state} /></div>
	</form>;
}

export function VolunteerAssignmentForm({ members, ministries, events }: { members: Option[]; ministries: Option[]; events: Option[] }) {
	const [state, action, pending] = useActionState<ChurchActionState, FormData>(assignVolunteerAction, {});
	return <form action={action} className="grid gap-3 sm:grid-cols-2">
		<SelectOptions name="member_id" label="Member" options={members} /><SelectOptions name="ministry_id" label="Ministry" options={ministries} />
		<label className="grid gap-1.5 text-sm font-medium">Role<Input name="role" maxLength={120} placeholder="Welcome team" required /></label>
		<label className="grid gap-1.5 text-sm font-medium">Starts<Input name="starts_at" type="datetime-local" required /></label>
		<label className="grid gap-1.5 text-sm font-medium sm:col-span-2">Related event<select name="event_id" defaultValue="" className="h-10 rounded-md border border-input bg-background px-3"><option value="">No event</option>{events.map((event) => <option key={event.id} value={event.id}>{event.label}</option>)}</select></label>
		<div className="space-y-2 sm:col-span-2"><Button disabled={pending}>{pending ? "Assigning..." : "Assign volunteer"}</Button><Feedback state={state} /></div>
	</form>;
}

export function CareRequestForm({ draft = {} }: { draft?: Draft }) {
	const [state, action, pending] = useActionState<ChurchActionState, FormData>(submitCareRequestAction, {});
	const formRef = useRef<HTMLFormElement>(null);
	return <form ref={formRef} action={action} className="grid gap-3 sm:grid-cols-2">
		<label className="grid gap-1.5 text-sm font-medium">Request type<select name="category" defaultValue={draft.category || "prayer"} className="h-10 rounded-md border border-input bg-background px-3"><option value="prayer">Prayer request</option><option value="pastoral_visit">Pastoral visit</option><option value="counselling">Counselling</option><option value="practical_support">Practical support</option><option value="other">Other</option></select></label>
		<label className="grid gap-1.5 text-sm font-medium">Preferred contact<select name="preferred_contact" defaultValue={draft.preferred_contact || "phone"} className="h-10 rounded-md border border-input bg-background px-3"><option value="phone">Phone</option><option value="email">Email</option><option value="in_person">In person</option></select></label>
		<label className="grid gap-1.5 text-sm font-medium sm:col-span-2">Private note<textarea name="summary" maxLength={2000} rows={3} defaultValue={draft.summary} required className="rounded-md border border-input bg-background px-3 py-2 text-sm" /></label>
		<div className="flex flex-wrap items-center gap-3 sm:col-span-2"><Button disabled={pending}><HandHeart className="size-4" />{pending ? "Sending..." : "Send private request"}</Button><SaveDraftButton formRef={formRef} formKey="pastoral-care" /></div><div className="sm:col-span-2"><Feedback state={state} /></div>
	</form>;
}

export function CareReviewForm({ requestId, status }: { requestId: string; status: string }) {
	const [state, action, pending] = useActionState<ChurchActionState, FormData>(updateCareRequestAction, {});
	return <form action={action} className="flex flex-wrap items-center gap-2"><input type="hidden" name="request_id" value={requestId} /><select name="status" defaultValue={status} aria-label="Care request status" className="h-9 rounded-md border border-input bg-background px-2 text-sm"><option value="new">New</option><option value="in_progress">In progress</option><option value="follow_up">Follow-up</option><option value="closed">Closed</option></select><Input name="assigned_to" placeholder="Assignee profile ID" aria-label="Assignee profile ID" className="h-9 w-48" /><Button size="sm" disabled={pending}>Update</Button><Feedback state={state} /></form>;
}

export function CareNoteForm({ requestId }: { requestId: string }) {
	const [state, action, pending] = useActionState<ChurchActionState, FormData>(addCareNoteAction, {});
	return <form action={action} className="flex flex-col gap-2"><input type="hidden" name="request_id" value={requestId} /><label className="grid gap-1 text-xs font-medium">Confidential care note<textarea name="note" rows={2} maxLength={4000} required className="rounded-md border border-input bg-background px-3 py-2 text-sm" /></label><div className="flex items-center gap-3"><Button size="sm" variant="outline" disabled={pending}>{pending ? "Saving..." : "Add note"}</Button><Feedback state={state} /></div></form>;
}

export function ChurchRoomForm() {
	const [state, action, pending] = useActionState<ChurchActionState, FormData>(createChurchRoomAction, {});
	return <form action={action} className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]"><label className="grid gap-1.5 text-sm font-medium">Room<Input name="name" maxLength={100} required /></label><label className="grid gap-1.5 text-sm font-medium">Location<Input name="location" maxLength={160} /></label><label className="grid gap-1.5 text-sm font-medium">Capacity<Input name="capacity" type="number" min="1" step="1" /></label><Button className="self-end" disabled={pending}><DoorOpen className="size-4" />Add room</Button><div className="sm:col-span-4"><Feedback state={state} /></div></form>;
}

export function RoomBookingForm({ rooms, draft = {} }: { rooms: Option[]; draft?: Draft }) {
	const [state, action, pending] = useActionState<ChurchActionState, FormData>(requestRoomBookingAction, {});
	const formRef = useRef<HTMLFormElement>(null);
	return <form ref={formRef} action={action} className="grid gap-3 sm:grid-cols-2">
		<SelectOptions name="room_id" label="Room" options={rooms} initial={draft.room_id} />
		<label className="grid gap-1.5 text-sm font-medium">Purpose<Input name="purpose" maxLength={500} defaultValue={draft.purpose} required /></label>
		<label className="grid gap-1.5 text-sm font-medium">Starts<Input name="starts_at" type="datetime-local" defaultValue={draft.starts_at} required /></label>
		<label className="grid gap-1.5 text-sm font-medium">Ends<Input name="ends_at" type="datetime-local" defaultValue={draft.ends_at} required /></label>
		<div className="flex flex-wrap items-center gap-3 sm:col-span-2"><Button disabled={pending}>{pending ? "Requesting..." : "Request room"}</Button><SaveDraftButton formRef={formRef} formKey="room-booking" /></div><div className="sm:col-span-2"><Feedback state={state} /></div>
	</form>;
}

export function RoomBookingReviewForm({ bookingId }: { bookingId: string }) {
	const [state, action, pending] = useActionState<ChurchActionState, FormData>(reviewRoomBookingAction, {});
	return <form action={action} className="flex items-center gap-2"><input type="hidden" name="booking_id" value={bookingId} /><Button size="sm" name="status" value="approved" disabled={pending}><Check className="size-4" />Approve</Button><Button size="sm" name="status" value="declined" variant="outline" disabled={pending}>Decline</Button><Feedback state={state} /></form>;
}

export function MemberPreferencesForm({ initial }: { initial: Record<string, boolean> }) {
	const [state, action, pending] = useActionState<ChurchActionState, FormData>(saveMemberPreferencesAction, {});
	const preferences = [
		["directory_visible", "Show my name in the member directory"],
		["household_visible", "Show my household name"],
		["in_app_notifications", "In-app notifications"],
		["email_notifications", "Email notifications"],
		["sms_notifications", "SMS notifications"],
		["whatsapp_notifications", "WhatsApp notifications"],
	] as const;
	return <form action={action} className="space-y-3">
		{preferences.map(([name, label]) => <label key={name} className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" name={name} defaultChecked={initial[name]} className="size-4 accent-[var(--green)]" />{label}</label>)}
		<p className="text-xs text-muted-foreground">Email, SMS, and WhatsApp delivery will activate when the church configures a provider.</p>
		<div className="flex items-center gap-3"><Button disabled={pending}><Bell className="size-4" />Save preferences</Button><Feedback state={state} /></div>
	</form>;
}