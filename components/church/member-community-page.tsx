import Link from "next/link";
import { CalendarDays, Database, DoorOpen, HandHeart, UsersRound, WalletCards } from "lucide-react";
import { CareRequestForm, EventRegistrationButton, GivingPledgeForm, MemberPreferencesForm, RoomBookingForm, VolunteerAvailabilityForm } from "@/components/church/church-life-forms";
import { EmptyState, MoneyText, PageHeader, StatusBadge } from "@/components/shared/welfare-ui";
import { Card } from "@/components/ui/card";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { getMemberLedger } from "@/lib/welfare/queries";

function displayDate(value: string) {
	return new Date(value).toLocaleString("en-GH", { dateStyle: "medium", timeStyle: "short" });
}

export const communitySections = ["events", "giving", "volunteering", "care", "rooms", "directory"] as const;
export type CommunitySection = "overview" | typeof communitySections[number];

const tabs: { id: CommunitySection; label: string; href: string }[] = [
	{ id: "overview", label: "Overview", href: "/community" },
	{ id: "events", label: "Events", href: "/community/events" },
	{ id: "volunteering", label: "Volunteering", href: "/community/volunteering" },
	{ id: "care", label: "Pastoral care", href: "/community/care" },
	{ id: "rooms", label: "Room bookings", href: "/community/rooms" },
	{ id: "directory", label: "Directory & preferences", href: "/community/directory" },
];

export default async function MemberCommunityPage({ section = "overview", showPageHeader = true, showSectionTabs = true }: { section?: CommunitySection; showPageHeader?: boolean; showSectionTabs?: boolean }) {
	const [account, supabase] = await Promise.all([getMemberLedger(), createSupabaseServerClient()]);
	if (!isSupabaseConfigured() || !supabase || !account) return <><PageHeader eyebrow="Member services" title="Community" description="Events, giving, volunteering, and church support." /><EmptyState icon={Database} title="Community services unavailable" description="Sign in with an active account after the church-life migration has been applied." /></>;
	const { data: { user } } = await supabase.auth.getUser();
	if (!user) return <EmptyState icon={Database} title="Sign in to continue" description="Your church community services require an active member account." />;

	const [eventsResult, registrationsResult, attendanceResult, fundsResult, pledgesResult, givingResult, ministriesResult, availabilityResult, assignmentsResult, careResult, roomsResult, bookingsResult, preferencesResult, directoryResult, draftsResult] = await Promise.all([
		supabase.from("church_events").select("id, title, description, event_type, starts_at, ends_at, location, capacity").eq("status", "published").gte("ends_at", new Date().toISOString()).order("starts_at").limit(40),
		supabase.from("event_registrations").select("event_id, status").eq("member_id", account.memberId),
		supabase.from("event_attendance").select("event_id").eq("member_id", account.memberId),
		supabase.from("giving_funds").select("id, name, description").eq("active", true).order("name"),
		supabase.from("giving_pledges").select("id, amount, frequency, due_on, status, created_at, fund:giving_funds(name)").eq("member_id", account.memberId).order("created_at", { ascending: false }).limit(50),
		supabase.from("giving_records").select("id, amount, method, reference, received_at, fund:giving_funds(name)").eq("member_id", account.memberId).order("received_at", { ascending: false }).limit(30),
		supabase.from("volunteer_ministries").select("id, name, description").eq("active", true).order("name"),
		supabase.from("volunteer_availability").select("id, available_from, available_to, status, ministry:volunteer_ministries(name)").eq("member_id", account.memberId).order("available_from", { ascending: false }).limit(30),
		supabase.from("volunteer_assignments").select("id, role, starts_at, status, ministry:volunteer_ministries(name), event:church_events(title)").eq("member_id", account.memberId).order("starts_at", { ascending: false }).limit(30),
		supabase.from("care_requests").select("id, category, status, created_at").eq("member_id", account.memberId).order("created_at", { ascending: false }).limit(30),
		supabase.from("church_rooms").select("id, name, location, capacity").eq("active", true).order("name"),
		supabase.from("room_bookings").select("id, starts_at, ends_at, purpose, status, room:church_rooms(name)").eq("requested_by", user.id).order("starts_at", { ascending: false }).limit(30),
		supabase.from("member_preferences").select("directory_visible, household_visible, in_app_notifications, email_notifications, sms_notifications, whatsapp_notifications").eq("profile_id", user.id).maybeSingle(),
		supabase.rpc("member_directory"),
		supabase.from("form_drafts").select("form_key, data").eq("owner_id", user.id),
	]);

	const registrations = new Map((registrationsResult.data ?? []).map((row) => [row.event_id, row.status]));
	const attendance = new Set((attendanceResult.data ?? []).map((row) => row.event_id));
	const funds = (fundsResult.data ?? []).map((fund) => ({ id: fund.id, label: fund.name }));
	const ministries = (ministriesResult.data ?? []).map((ministry) => ({ id: ministry.id, label: ministry.name }));
	const rooms = (roomsResult.data ?? []).map((room) => ({ id: room.id, label: room.name }));
	const preferences = preferencesResult.data ?? { directory_visible: false, household_visible: false, in_app_notifications: true, email_notifications: false, sms_notifications: false, whatsapp_notifications: false };
	const directory = (directoryResult.data ?? []) as { member_id: string; full_name: string; household_name: string | null }[];
	const drafts = new Map((draftsResult.data ?? []).map((draft) => [draft.form_key, draft.data as Record<string, string>]));

	return <>
		{showPageHeader && <PageHeader eyebrow={`Member ${account.membershipNumber}`} title="Community" description={section === "overview" ? "Your church events, giving, volunteering, care, and bookings in one place." : "Stay connected with your church community."} />}
		{showSectionTabs && <nav aria-label="Community sections" className="mb-6 flex gap-2 overflow-x-auto border-b pb-3 text-sm">
			{tabs.map((tab) => <Link key={tab.id} href={tab.href} aria-current={section === tab.id ? "page" : undefined} className={`shrink-0 rounded-md px-3 py-2 ${section === tab.id ? "bg-[var(--green)] text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>{tab.label}</Link>)}
		</nav>}
		{section === "overview" && <section className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="Community overview">
			{[
				{ title: "Events", summary: `${eventsResult.data?.length ?? 0} upcoming events`, href: "/community/events", icon: CalendarDays },
				{ title: "Giving", summary: `${funds.length} active giving funds`, href: "/my-finance?tab=giving", icon: WalletCards },
				{ title: "Volunteering", summary: `${ministries.length} active ministries`, href: "/community/volunteering", icon: UsersRound },
				{ title: "Pastoral care", summary: `${careResult.data?.length ?? 0} requests`, href: "/community/care", icon: HandHeart },
				{ title: "Room bookings", summary: `${bookingsResult.data?.length ?? 0} of your requests`, href: "/community/rooms", icon: DoorOpen },
				{ title: "Directory & preferences", summary: `${directory.length} members visible`, href: "/community/directory", icon: UsersRound },
			].map(({ title, summary, href, icon: Icon }) => <Link key={href} href={href} className="group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Card className="flex h-full items-center gap-4 p-5 transition-colors group-hover:bg-muted/50"><span className="grid size-10 shrink-0 place-items-center rounded-md bg-[var(--mint)] text-[var(--green)]"><Icon className="size-5" /></span><span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span><span className="mt-1 block text-sm text-muted-foreground">{summary}</span></span><span aria-hidden="true" className="text-lg text-muted-foreground">→</span></Card></Link>)}
		</section>}
		<div className="space-y-8">
			{section === "events" && <section id="events" className="scroll-mt-20">
				<div className="mb-3 flex items-center gap-2"><CalendarDays className="size-5 text-[var(--green)]" /><h2 className="text-lg font-semibold">Services & events</h2></div>
				{eventsResult.error ? <p role="alert" className="rounded-lg border border-destructive/30 bg-card px-5 py-6 text-center text-sm text-muted-foreground">Events could not be loaded. Refresh the page or contact the church administrator.</p> : (eventsResult.data ?? []).length ? <div className="divide-y rounded-lg border bg-card">{eventsResult.data?.map((event) => <article key={event.id} className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5"><div className="min-w-0 flex-1"><p className="font-medium">{event.title}</p><p className="mt-1 text-sm text-muted-foreground">{displayDate(event.starts_at)} · {event.location || "Location to be announced"}</p>{event.description && <p className="mt-2 text-sm text-muted-foreground">{event.description}</p>}</div><div className="flex shrink-0 items-center gap-3">{attendance.has(event.id) ? <StatusBadge status="approved" /> : registrations.has(event.id) ? <StatusBadge status={registrations.get(event.id) as "pending" | "approved"} /> : <EventRegistrationButton eventId={event.id} />}</div></article>)}</div> : <p className="rounded-lg border bg-card px-5 py-8 text-center text-sm text-muted-foreground">There are no upcoming events yet.</p>}
			</section>}

			{section === "giving" && <section id="giving" className="grid scroll-mt-20 items-start gap-5 lg:grid-cols-[1fr_1fr]">
				<div><div className="mb-3 flex items-center gap-2"><WalletCards className="size-5 text-[var(--green)]" /><h2 className="text-lg font-semibold">Giving & pledges</h2></div><Card className="p-5">{funds.length ? <GivingPledgeForm funds={funds} draft={drafts.get("giving-pledge")} /> : <p className="text-sm text-muted-foreground">Giving funds will appear here when the church sets them up.</p>}</Card></div>
				<div className="space-y-4"><div><h3 className="mb-2 text-sm font-semibold">My pledges</h3>{(pledgesResult.data ?? []).length ? <ul className="divide-y rounded-lg border bg-card">{pledgesResult.data?.map((pledge) => { const fund = Array.isArray(pledge.fund) ? pledge.fund[0] : pledge.fund; return <li key={pledge.id} className="flex items-center justify-between gap-3 px-4 py-3"><div><p className="text-sm font-medium">{fund?.name ?? "Giving fund"}</p><p className="text-xs capitalize text-muted-foreground">{pledge.frequency} · {pledge.status}</p></div><MoneyText amountMinor={Number(pledge.amount)} className="text-sm font-semibold" /></li>; })}</ul> : <p className="rounded-lg border bg-card px-4 py-5 text-sm text-muted-foreground">Your pledges will appear here.</p>}</div>
					<div><h3 className="mb-2 text-sm font-semibold">Giving history</h3>{(givingResult.data ?? []).length ? <ul className="divide-y rounded-lg border bg-card">{givingResult.data?.map((gift) => { const fund = Array.isArray(gift.fund) ? gift.fund[0] : gift.fund; return <li key={gift.id} className="flex items-center justify-between gap-3 px-4 py-3"><div><p className="text-sm font-medium">{fund?.name ?? "Giving"}</p><p className="text-xs text-muted-foreground">{displayDate(gift.received_at)}</p></div><MoneyText amountMinor={Number(gift.amount)} className="text-sm font-semibold" /></li>; })}</ul> : <p className="rounded-lg border bg-card px-4 py-5 text-sm text-muted-foreground">Your recorded gifts will appear here.</p>}</div>
				</div>
			</section>}

			{section === "volunteering" && <section id="volunteering" className="grid scroll-mt-20 items-start gap-5 lg:grid-cols-2">
				<div><div className="mb-3 flex items-center gap-2"><UsersRound className="size-5 text-[var(--green)]" /><h2 className="text-lg font-semibold">Volunteer availability</h2></div><Card className="p-5">{ministries.length ? <VolunteerAvailabilityForm ministries={ministries} draft={drafts.get("volunteer-availability")} /> : <p className="text-sm text-muted-foreground">Ministries will appear here when the church sets them up.</p>}</Card></div>
				<div><h3 className="mb-2 text-sm font-semibold">Assignments</h3>{(assignmentsResult.data ?? []).length ? <ul className="divide-y rounded-lg border bg-card">{assignmentsResult.data?.map((assignment) => { const ministry = Array.isArray(assignment.ministry) ? assignment.ministry[0] : assignment.ministry; const event = Array.isArray(assignment.event) ? assignment.event[0] : assignment.event; return <li key={assignment.id} className="flex items-center justify-between gap-3 px-4 py-3"><div><p className="text-sm font-medium">{assignment.role} · {ministry?.name ?? "Ministry"}</p><p className="text-xs text-muted-foreground">{event?.title ?? "Church service"} · {displayDate(assignment.starts_at)}</p></div><StatusBadge status={assignment.status as "pending" | "approved" | "rejected"} /></li>; })}</ul> : <p className="rounded-lg border bg-card px-4 py-5 text-sm text-muted-foreground">Volunteer assignments will appear here.</p>}</div>
			</section>}

			{section === "care" && <section id="care" className="grid scroll-mt-20 items-start gap-5 lg:grid-cols-[1fr_0.8fr]">
				<div><div className="mb-3 flex items-center gap-2"><HandHeart className="size-5 text-[var(--green)]" /><h2 className="text-lg font-semibold">Pastoral care</h2></div><Card className="p-5"><p className="mb-4 text-sm text-muted-foreground">Your request is visible only to you and authorized pastoral care staff.</p><CareRequestForm draft={drafts.get("pastoral-care")} /></Card></div>
				<div><h3 className="mb-2 text-sm font-semibold">My requests</h3>{(careResult.data ?? []).length ? <ul className="divide-y rounded-lg border bg-card">{careResult.data?.map((request) => <li key={request.id} className="flex items-center justify-between gap-3 px-4 py-3"><div><p className="text-sm font-medium capitalize">{request.category.replaceAll("_", " ")}</p><p className="text-xs text-muted-foreground">Sent {displayDate(request.created_at)}</p></div><StatusBadge status={request.status as "pending" | "approved" | "rejected"} /></li>)}</ul> : <p className="rounded-lg border bg-card px-4 py-5 text-sm text-muted-foreground">Your private care requests will appear here.</p>}</div>
			</section>}

			{section === "rooms" && <section id="rooms" className="grid scroll-mt-20 items-start gap-5 lg:grid-cols-[1fr_0.8fr]">
				<div><div className="mb-3 flex items-center gap-2"><DoorOpen className="size-5 text-[var(--green)]" /><h2 className="text-lg font-semibold">Room bookings</h2></div><Card className="p-5">{rooms.length ? <RoomBookingForm rooms={rooms} draft={drafts.get("room-booking")} /> : <p className="text-sm text-muted-foreground">Available rooms will appear here.</p>}</Card></div>
				<div><h3 className="mb-2 text-sm font-semibold">My requests</h3>{(bookingsResult.data ?? []).length ? <ul className="divide-y rounded-lg border bg-card">{bookingsResult.data?.map((booking) => { const room = Array.isArray(booking.room) ? booking.room[0] : booking.room; return <li key={booking.id} className="flex items-center justify-between gap-3 px-4 py-3"><div><p className="text-sm font-medium">{room?.name ?? "Room"} · {booking.purpose}</p><p className="text-xs text-muted-foreground">{displayDate(booking.starts_at)} to {displayDate(booking.ends_at)}</p></div><StatusBadge status={booking.status as "pending" | "approved" | "rejected"} /></li>; })}</ul> : <p className="rounded-lg border bg-card px-4 py-5 text-sm text-muted-foreground">Your room requests will appear here.</p>}</div>
			</section>}

			{section === "directory" && <section id="directory" className="grid scroll-mt-20 items-start gap-5 lg:grid-cols-[1fr_0.8fr]">
				<div><div className="mb-3 flex items-center gap-2"><UsersRound className="size-5 text-[var(--green)]" /><h2 className="text-lg font-semibold">Member directory</h2></div><div className="divide-y rounded-lg border bg-card">{directory.length ? directory.map((person) => <div key={person.member_id} className="px-4 py-3"><p className="text-sm font-medium">{person.full_name}</p><p className="text-xs text-muted-foreground">{person.household_name ?? "Church member"}</p></div>) : <p className="px-4 py-6 text-sm text-muted-foreground">Members who opt in will appear here. Your contact details are never listed.</p>}</div></div>
				<div><h2 className="mb-3 text-lg font-semibold">Privacy & notifications</h2><Card className="p-5"><MemberPreferencesForm initial={preferences} /></Card></div>
			</section>}
		</div>
	</>;
}
