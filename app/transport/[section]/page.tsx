import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";
import { ExportActions } from "@/components/shared/export-actions";
import { demoBuses, demoSchedules, demoBookings, isDemoMode } from "@/lib/demo";
import { PageHeader } from "@/components/shared/welfare-ui";
import { BookingActions } from "@/components/transport/booking-actions";

const sections = {
  buses: { title: "Buses", description: "Church buses and seating capacity; no bus revenue is managed here." },
  schedules: { title: "Schedules", description: "Departure, return, destination, bus, and available-seat schedules." },
  bookings: { title: "Bookings", description: "Member booking requests awaiting approval, rejection, or confirmation." },
  drivers: { title: "Drivers", description: "Bus driver records assigned to schedules." },
  reports: { title: "Booking reports", description: "Operational booking occupancy and approval summaries." },
} as const;

async function TransportSectionContent({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const content = sections[section as keyof typeof sections];
  if (!content) notFound();

  if (isDemoMode()) {
    if (section === "buses") return <><PageHeader eyebrow="Transport" title={content.title} description={content.description} /><ExportActions filename="faith-chapel-buses" rows={demoBuses.map((bus) => ({ Bus: bus.name, Capacity: bus.capacity, Active: bus.active }))} printTargetId="transport-buses" /><div id="transport-buses" className="overflow-x-auto border border-[var(--line)] bg-white"><table className="w-full min-w-[520px] text-left text-sm"><thead className="bg-[#f7f9f6] text-xs uppercase text-[var(--muted)]"><tr><th className="px-4 py-3">Bus</th><th className="px-4 py-3 text-right">Capacity</th></tr></thead><tbody className="divide-y divide-[var(--line)]">{demoBuses.map((bus) => <tr key={bus.id}><td className="px-4 py-3 font-medium">{bus.name}</td><td className="px-4 py-3 text-right">{bus.capacity}</td></tr>)}</tbody></table></div></>;
    if (section === "schedules") return <><PageHeader eyebrow="Transport" title={content.title} description={content.description} /><ExportActions filename="faith-chapel-schedules" rows={demoSchedules.map((schedule) => ({ Destination: schedule.destination, Bus: schedule.bus, Departure: schedule.departure_at, Return: schedule.return_at, Capacity: schedule.capacity, Booked: schedule.booked, Available: schedule.capacity - schedule.booked, Status: schedule.status }))} printTargetId="transport-schedules" /><div id="transport-schedules" className="overflow-x-auto border border-[var(--line)] bg-white"><table className="w-full min-w-[820px] text-left text-sm"><thead className="bg-[#f7f9f6] text-xs uppercase text-[var(--muted)]"><tr><th className="px-4 py-3">Destination</th><th className="px-4 py-3">Bus</th><th className="px-4 py-3">Departure</th><th className="px-4 py-3">Seats</th><th className="px-4 py-3">Status</th></tr></thead><tbody className="divide-y divide-[var(--line)]">{demoSchedules.map((schedule) => <tr key={schedule.id}><td className="px-4 py-3 font-medium">{schedule.destination}</td><td className="px-4 py-3">{schedule.bus}</td><td className="px-4 py-3">{new Date(schedule.departure_at).toLocaleString("en-GH")}</td><td className="px-4 py-3">{schedule.booked} / {schedule.capacity}</td><td className="px-4 py-3">{schedule.status}</td></tr>)}</tbody></table></div></>;
    if (section === "bookings") return <><PageHeader eyebrow="Transport" title={content.title} description={content.description} /><ExportActions filename="faith-chapel-bookings" rows={demoBookings.map((booking) => ({ Member: booking.member, Destination: booking.destination, Seats: booking.seats, Status: booking.status }))} printTargetId="transport-bookings" /><div id="transport-bookings" className="overflow-x-auto border border-[var(--line)] bg-white"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-[#f7f9f6] text-xs uppercase text-[var(--muted)]"><tr><th className="px-4 py-3">Member</th><th className="px-4 py-3">Destination</th><th className="px-4 py-3">Seats</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-[var(--line)]">{demoBookings.map((booking) => <tr key={booking.id}><td className="px-4 py-3 font-medium">{booking.member}</td><td className="px-4 py-3">{booking.destination}</td><td className="px-4 py-3">{booking.seats}</td><td className="px-4 py-3 capitalize">{booking.status}</td><td className="px-4 py-3 text-right"><BookingActions bookingId={booking.id} currentStatus={booking.status} /></td></tr>)}</tbody></table></div></>;
  }

  return <SectionPlaceholder eyebrow="Transport" title={content.title} description={content.description} />;
}

export default function TransportSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-52" />}>
      <TransportSectionContent params={params} />
    </Suspense>
  );
}