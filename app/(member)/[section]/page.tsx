import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";
import { demoNotifications, demoSchedules, demoBookings, isDemoMode } from "@/lib/demo";
import { ExportActions } from "@/components/shared/export-actions";
import { PageHeader } from "@/components/shared/welfare-ui";

const sections = {
  profile: {
    title: "Profile",
    description: "Member profile editing is not part of this first build.",
  },
  notifications: {
    title: "Notifications",
    description: "Notifications are deferred until the ledger tests pass and messaging is added.",
  },
  buses: {
    title: "Bus schedules",
    description: "Bus browsing is deferred; booking capacity rules are defined in the database schema.",
  },
  bookings: {
    title: "Bus bookings",
    description: "Bus booking requests are deferred in this first build.",
  },
} as const;

async function MemberSectionContent({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const content = sections[section as keyof typeof sections];
  if (!content) notFound();

  if (isDemoMode()) {
    if (section === "notifications") return <><PageHeader eyebrow="Member services" title="Notifications" description="Announcements and account notifications." /><ExportActions filename="faith-chapel-member-notifications" rows={demoNotifications.map((item) => ({ Title: item.title, Message: item.body, Date: new Date(item.created_at).toLocaleDateString("en-GH") }))} printTargetId="member-notifications" /><div id="member-notifications" className="space-y-3">{demoNotifications.map((item) => <article key={item.id} className="border border-[var(--line)] bg-white p-4"><h2 className="text-sm font-semibold">{item.title}</h2><p className="mt-1 text-sm text-[var(--muted)]">{item.body}</p><p className="mt-3 text-xs text-[var(--muted)]">{new Date(item.created_at).toLocaleString("en-GH")}</p></article>)}</div></>;
    if (section === "buses") return <><PageHeader eyebrow="Member services" title="Bus schedules" description="View available schedules and submit a seat request." /><ExportActions filename="faith-chapel-member-schedules" rows={demoSchedules.map((schedule) => ({ Destination: schedule.destination, Bus: schedule.bus, Departure: schedule.departure_at, Available_seats: schedule.capacity - schedule.booked }))} printTargetId="member-schedules" /><div id="member-schedules" className="grid gap-3 md:grid-cols-2">{demoSchedules.map((schedule) => <article key={schedule.id} className="border border-[var(--line)] bg-white p-5"><h2 className="font-semibold">{schedule.destination}</h2><p className="mt-1 text-sm text-[var(--muted)]">{schedule.bus}</p><p className="mt-3 text-sm">Departure: {new Date(schedule.departure_at).toLocaleString("en-GH")}</p><p className="mt-1 text-sm">Available seats: {schedule.capacity - schedule.booked}</p></article>)}</div></>;
    if (section === "bookings") return <><PageHeader eyebrow="Member services" title="My bookings" description="Your requested bus seats and current approval status." /><ExportActions filename="faith-chapel-member-bookings" rows={demoBookings.map((booking) => ({ Destination: booking.destination, Seats: booking.seats, Status: booking.status }))} printTargetId="member-bookings" /><div id="member-bookings" className="overflow-x-auto border border-[var(--line)] bg-white"><table className="w-full min-w-[600px] text-left text-sm"><thead className="bg-[#f7f9f6] text-xs uppercase text-[var(--muted)]"><tr><th className="px-4 py-3">Destination</th><th className="px-4 py-3">Seats</th><th className="px-4 py-3">Status</th></tr></thead><tbody className="divide-y divide-[var(--line)]">{demoBookings.map((booking) => <tr key={booking.id}><td className="px-4 py-3">{booking.destination}</td><td className="px-4 py-3">{booking.seats}</td><td className="px-4 py-3 capitalize">{booking.status}</td></tr>)}</tbody></table></div></>;
  }

  return (
    <SectionPlaceholder
      eyebrow="Member services"
      title={content.title}
      description={content.description}
    />
  );
}

export default function MemberSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-52" />}>
      <MemberSectionContent params={params} />
    </Suspense>
  );
}