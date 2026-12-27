import Link from "next/link";
import { CalendarDays, Database, DoorOpen, HandHeart, UsersRound, WalletCards } from "lucide-react";
import { AttendanceButton, CareNoteForm, CareReviewForm, ChurchEventForm, ChurchRoomForm, MinistryForm, RoomBookingReviewForm, VolunteerAssignmentForm } from "@/components/church/church-life-forms";
import { EmptyState, PageHeader, StatusBadge } from "@/components/shared/welfare-ui";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

const permissionKeys = ["events.manage", "giving.manage", "volunteers.manage", "care.manage", "facilities.manage", "members.bulk", "reports.view"];

function displayDate(value: string) {
	return new Date(value).toLocaleString("en-GH", { dateStyle: "medium", timeStyle: "short" });
}

export default async function ChurchLifePage() {
	const supabase = await createSupabaseServerClient();
	if (!isSupabaseConfigured() || !supabase) return <><PageHeader eyebrow="Community" title="Church life" description="Coordinate services, giving, volunteers, care, and facilities." /><EmptyState icon={Database} title="Connect the church database" description="Configure Supabase and apply the church-life migration to enable these workflows." /></>;
	const { data: { user } } = await supabase.auth.getUser();
	if (!user) return <EmptyState icon={Database} title="Sign in to continue" description="Church Life requires an authorized staff account." />;
	const permissionResults = await Promise.all(permissionKeys.map((permission_key) => supabase.rpc("has_permission", { uid: user.id, permission_key })));
	const can: Record<string, boolean> = Object.fromEntries(permissionKeys.map((key, index) => [key, permissionResults[index].data === true]));
	if (!permissionKeys.some((key) => can[key])) return <><PageHeader eyebrow="Community" title="Church life" description="Coordinate services, giving, volunteers, care, and facilities." /><EmptyState icon={HandHeart} title="No church-life access" description="Ask an administrator to assign a church workflow permission to your account." /></>;

	const [eventsResult, registrationsResult, attendanceResult, ministriesResult, availabilityResult, assignmentsResult, careResult, notesResult, roomsResult, bookingsResult, memberOptionsResult, auditResult] = await Promise.all([
		supabase.from("church_events").select("id, title, event_type, starts_at, ends_at, location, status, capacity").order("starts_at", { ascending: false }).limit(80),
		supabase.from("event_registrations").select("id, event_id, member_id, status").order("registered_at", { ascending: false }).limit(500),
		supabase.from("event_attendance").select("event_id, member_id, checked_in_at").order("checked_in_at", { ascending: false }).limit(500),
		supabase.from("volunteer_ministries").select("id, name, active").order("name"),
		supabase.from("volunteer_availability").select("id, member_id, ministry_id, available_from, available_to, status").order("created_at", { ascending: false }).limit(100),
		supabase.from("volunteer_assignments").select("id, member_id, ministry_id, event_id, role, starts_at, status").order("starts_at", { ascending: false }).limit(100),
		supabase.from("care_requests").select("id, member_id, category, summary, preferred_contact, status, assigned_to, created_at").order("created_at", { ascending: false }).limit(100),
		supabase.from("care_notes").select("id, request_id, note, author_id, created_at").order("created_at", { ascending: false }).limit(200),
		supabase.from("church_rooms").select("id, name, location, capacity, active").order("name"),
		supabase.from("room_bookings").select("id, room_id, requested_by, starts_at, ends_at, purpose, status").order("starts_at", { ascending: false }).limit(100),
		supabase.rpc("church_staff_member_directory"),
		can["reports.view"] ? supabase.from("audit_logs").select("id, actor_id, action, entity_type, entity_id, details, created_at").order("created_at", { ascending: false }).limit(40) : Promise.resolve({ data: [], error: null }),
	]);

	const events = eventsResult.data ?? [];
	const registrations = registrationsResult.data ?? [];
	const attendance = attendanceResult.data ?? [];
	const ministries = ministriesResult.data ?? [];
	const members: { member_id: string; full_name: string; membership_number: string }[] = memberOptionsResult.data ?? [];
	const memberLabels = new Map(members.map((member) => [member.member_id, `${member.full_name} · ${member.membership_number}`]));
	const ministryLabels = new Map(ministries.map((ministry) => [ministry.id, ministry.name]));
	const roomLabels = new Map((roomsResult.data ?? []).map((room) => [room.id, room.name]));
	const eventOptions = events.map((event) => ({ id: event.id, label: `${event.title} · ${displayDate(event.starts_at)}` }));
	const memberOptions = members.map((member) => ({ id: member.member_id, label: `${member.full_name} · ${member.membership_number}` }));
	const ministryOptions = ministries.filter((ministry) => ministry.active).map((ministry) => ({ id: ministry.id, label: ministry.name }));
	const attendanceKeys = new Set(attendance.map((row) => `${row.event_id}:${row.member_id}`));

	return <>
		<PageHeader eyebrow="Community" title="Church life" description="One workspace for services, giving, volunteering, care, and facilities." />
		<nav aria-label="Church life sections" className="mb-6 flex gap-2 overflow-x-auto border-b pb-3 text-sm">{[["events", "Events & attendance"], ["giving", "Giving"], ["volunteers", "Volunteers"], ["care", "Pastoral care"], ["facilities", "Facilities"], ["audit", "Audit history"]].map(([id, label]) => <a key={id} href={`#${id}`} className="shrink-0 rounded-md px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground">{label}</a>)}</nav>
		<div className="space-y-8">
			{can["events.manage"] && <section id="events" className="scroll-mt-20">
				<div className="mb-3 flex items-center gap-2"><CalendarDays className="size-5 text-[var(--green)]" /><h2 className="text-lg font-semibold">Services, events & attendance</h2></div>
				<div className="mb-4 rounded-lg border bg-card p-5"><ChurchEventForm /></div>
				<div className="space-y-3">{events.map((event) => {
					const eventRegistrations = registrations.filter((registration) => registration.event_id === event.id);
					return <Card key={event.id} className="p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">{event.title}</h3><p className="mt-1 text-sm text-muted-foreground">{displayDate(event.starts_at)} · {event.location || "Location not set"} · {event.event_type}</p></div><StatusBadge status={event.status === "published" ? "approved" : "pending"} /></div><div className="mt-4 border-t pt-3"><p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Registrations ({eventRegistrations.length})</p>{eventRegistrations.length ? <ul className="divide-y">{eventRegistrations.map((registration) => <li key={registration.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span className="text-sm">{memberLabels.get(registration.member_id) ?? "Member"}</span>{attendanceKeys.has(`${event.id}:${registration.member_id}`) ? <span className="text-xs text-muted-foreground">Checked in</span> : <AttendanceButton eventId={event.id} memberId={registration.member_id} />}</li>)}</ul> : <p className="text-sm text-muted-foreground">No registrations yet.</p>}</div></Card>;
				})}</div>
			</section>}

			{can["giving.manage"] && <section id="giving" className="scroll-mt-20 rounded-lg border bg-card p-5">
				<div className="mb-2 flex items-center gap-2"><WalletCards className="size-5 text-[var(--green)]" /><h2 className="text-lg font-semibold">Offerings & donations</h2></div>
				<p className="mb-4 text-sm text-muted-foreground">Funds, member pledges, and gift records are managed in the Finance workspace.</p>
				<Button asChild size="sm"><Link href="/finance?tab=giving">Open offerings & donations</Link></Button>
			</section>}

			{can["volunteers.manage"] && <section id="volunteers" className="scroll-mt-20">
				<div className="mb-3 flex items-center gap-2"><UsersRound className="size-5 text-[var(--green)]" /><h2 className="text-lg font-semibold">Ministries & volunteers</h2></div>
				<div className="mb-4 rounded-lg border bg-card p-5"><MinistryForm /></div>
				{ministryOptions.length > 0 && memberOptions.length > 0 && <div className="mb-4 rounded-lg border bg-card p-5"><h3 className="mb-4 text-sm font-semibold">Assign a volunteer</h3><VolunteerAssignmentForm members={memberOptions} ministries={ministryOptions} events={eventOptions} /></div>}
				<div className="grid gap-5 xl:grid-cols-2"><div><h3 className="mb-2 text-sm font-semibold">Availability</h3><div className="divide-y rounded-lg border bg-card">{(availabilityResult.data ?? []).length ? availabilityResult.data?.map((row) => <div key={row.id} className="px-4 py-3"><p className="text-sm font-medium">{memberLabels.get(row.member_id) ?? "Member"} · {ministryLabels.get(row.ministry_id) ?? "Ministry"}</p><p className="text-xs text-muted-foreground">{row.available_from}{row.available_to ? ` to ${row.available_to}` : " onward"} · {row.status}</p></div>) : <p className="px-4 py-6 text-sm text-muted-foreground">Volunteer availability will appear here.</p>}</div></div><div><h3 className="mb-2 text-sm font-semibold">Assignments</h3><div className="divide-y rounded-lg border bg-card">{(assignmentsResult.data ?? []).length ? assignmentsResult.data?.map((row) => <div key={row.id} className="px-4 py-3"><p className="text-sm font-medium">{row.role} · {memberLabels.get(row.member_id) ?? "Member"}</p><p className="text-xs text-muted-foreground">{ministryLabels.get(row.ministry_id) ?? "Ministry"} · {displayDate(row.starts_at)} · {row.status}</p></div>) : <p className="px-4 py-6 text-sm text-muted-foreground">Volunteer assignments will appear here.</p>}</div></div></div>
			</section>}

			{can["care.manage"] && <section id="care" className="scroll-mt-20">
				<div className="mb-3 flex items-center gap-2"><HandHeart className="size-5 text-[var(--green)]" /><h2 className="text-lg font-semibold">Confidential pastoral care</h2></div>
				<div className="space-y-3">{(careResult.data ?? []).length ? careResult.data?.map((request) => <Card key={request.id} className="p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-medium">{memberLabels.get(request.member_id) ?? "Member"} · {request.category.replaceAll("_", " ")}</p><p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{request.summary}</p><p className="mt-2 text-xs text-muted-foreground">{request.preferred_contact.replaceAll("_", " ")} · {displayDate(request.created_at)}</p></div><StatusBadge status={request.status === "closed" ? "approved" : "pending"} /></div><div className="mt-4 space-y-3 border-t pt-3"><CareReviewForm requestId={request.id} status={request.status} /><CareNoteForm requestId={request.id} />{(notesResult.data ?? []).filter((note) => note.request_id === request.id).map((note) => <p key={note.id} className="rounded-md bg-muted/50 p-3 text-sm"><span className="mb-1 block text-xs text-muted-foreground">Confidential note · {displayDate(note.created_at)}</span>{note.note}</p>)}</div></Card>) : <p className="rounded-lg border bg-card px-4 py-6 text-sm text-muted-foreground">No open pastoral care requests.</p>}</div>
			</section>}

			{can["facilities.manage"] && <section id="facilities" className="scroll-mt-20">
				<div className="mb-3 flex items-center gap-2"><DoorOpen className="size-5 text-[var(--green)]" /><h2 className="text-lg font-semibold">Rooms & bookings</h2></div>
				<div className="mb-4 rounded-lg border bg-card p-5"><ChurchRoomForm /></div>
				<div className="grid gap-5 xl:grid-cols-2"><div><h3 className="mb-2 text-sm font-semibold">Rooms</h3><div className="divide-y rounded-lg border bg-card">{(roomsResult.data ?? []).length ? roomsResult.data?.map((room) => <div key={room.id} className="flex items-center justify-between gap-3 px-4 py-3"><div><p className="text-sm font-medium">{room.name}</p><p className="text-xs text-muted-foreground">{room.location || "Location not set"}{room.capacity ? ` · ${room.capacity} people` : ""}</p></div><StatusBadge status={room.active ? "approved" : "cancelled"} /></div>) : <p className="px-4 py-6 text-sm text-muted-foreground">Rooms will appear here.</p>}</div></div><div><h3 className="mb-2 text-sm font-semibold">Booking requests</h3><div className="divide-y rounded-lg border bg-card">{(bookingsResult.data ?? []).length ? bookingsResult.data?.map((booking) => <div key={booking.id} className="space-y-2 px-4 py-3"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium">{roomLabels.get(booking.room_id) ?? "Room"} · {memberLabels.get(booking.requested_by) ?? "Member"}</p><p className="mt-1 text-xs text-muted-foreground">{booking.purpose} · {displayDate(booking.starts_at)} to {displayDate(booking.ends_at)}</p></div><StatusBadge status={booking.status === "approved" ? "approved" : booking.status === "declined" ? "rejected" : "pending"} /></div>{booking.status === "pending" && <RoomBookingReviewForm bookingId={booking.id} />}</div>) : <p className="px-4 py-6 text-sm text-muted-foreground">Room bookings will appear here.</p>}</div></div></div>
			</section>}

			{can["reports.view"] && <section id="audit" className="scroll-mt-20"><h2 className="mb-3 text-lg font-semibold">Audit history</h2><div className="divide-y rounded-lg border bg-card">{(auditResult.data ?? []).filter((row) => row.details && typeof row.details === "object" && "area" in row.details && row.details.area === "church_life" || row.action.startsWith("member." )).length ? (auditResult.data ?? []).filter((row) => row.details && typeof row.details === "object" && "area" in row.details && row.details.area === "church_life" || row.action.startsWith("member." )).map((row) => <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"><div><p className="text-sm font-medium">{row.action.replaceAll("_", " ")} · {row.entity_type}</p><p className="text-xs text-muted-foreground">{row.entity_id ?? "Record"}</p></div><time className="text-xs text-muted-foreground">{displayDate(row.created_at)}</time></div>) : <p className="px-4 py-6 text-sm text-muted-foreground">Church workflow changes will be recorded here.</p>}</div></section>}
		</div>
	</>;
}
