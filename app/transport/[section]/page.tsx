import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";
import { PageHeader } from "@/components/shared/welfare-ui";
import { ExportActions } from "@/components/shared/export-actions";
import { BookingActions } from "@/components/transport/booking-actions";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

const sections = {
  buses: { title: "Buses", description: "Church buses and seating capacity; no bus revenue is managed here." },
  schedules: { title: "Schedules", description: "Departure, return, destination, bus, and available-seat schedules." },
  bookings: { title: "Bookings", description: "Member booking requests awaiting approval, rejection, or confirmation." },
  drivers: { title: "Drivers", description: "Bus driver records assigned to schedules." },
  reports: { title: "Booking reports", description: "Operational booking occupancy and approval summaries." },
} as const;

async function TransportSectionContent({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const content = sections[section as keyof typeof sections];
  if (!content) notFound();
  if (section === "schedules") redirect("/transport");
  if (section === "reports") redirect("/reporting/reports");
  const supabase = await createSupabaseServerClient();
  if (!isSupabaseConfigured() || !supabase) return <SectionPlaceholder eyebrow="Transport" title={content.title} description="Connect Supabase to load live transport records." />;

  if (section === "buses") {
    const { data: buses } = await supabase.from("buses").select("id, name, capacity, active").order("name");
    const rows = (buses ?? []).map((bus) => ({ Bus: bus.name, Capacity: bus.capacity, Active: bus.active }));
    return <><PageHeader eyebrow="Transport" title={content.title} description={content.description} /><ExportActions filename="faith-chapel-buses" rows={rows} printTargetId="transport-buses" /><div id="transport-buses" className="overflow-x-auto border border-[var(--line)] bg-white"><table className="w-full min-w-[520px] text-left text-sm"><thead className="bg-[#f7f9f6] text-xs uppercase text-muted-foreground"><tr><th className="px-4 py-3">Bus</th><th className="px-4 py-3 text-right">Capacity</th></tr></thead><tbody className="divide-y divide-[var(--line)]">{(buses ?? []).map((bus) => <tr key={bus.id}><td className="px-4 py-3 font-medium">{bus.name}</td><td className="px-4 py-3 text-right">{bus.capacity}</td></tr>)}</tbody></table></div></>;
  }

  if (section === "bookings") {
    const { data: bookings } = await supabase.from("bus_bookings").select("id, seats, status, schedules:bus_schedules(destination, departure_at), members(membership_number, profiles!members_profile_id_fkey(full_name))").order("created_at", { ascending: false });
    const rows = (bookings ?? []).map((booking) => { const schedule = Array.isArray(booking.schedules) ? booking.schedules[0] : booking.schedules; const member = Array.isArray(booking.members) ? booking.members[0] : booking.members; const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles; return { Member: profile?.full_name ?? "Member", Membership_Number: member?.membership_number ?? "", Destination: schedule?.destination ?? "", Seats: booking.seats, Status: booking.status }; });
    return <><PageHeader eyebrow="Transport" title={content.title} description={content.description} /><ExportActions filename="faith-chapel-bookings" rows={rows} printTargetId="transport-bookings" /><div id="transport-bookings" className="overflow-x-auto border border-[var(--line)] bg-white"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-[#f7f9f6] text-xs uppercase text-muted-foreground"><tr><th className="px-4 py-3">Member</th><th className="px-4 py-3">Destination</th><th className="px-4 py-3">Seats</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-[var(--line)]">{(bookings ?? []).map((booking) => { const schedule = Array.isArray(booking.schedules) ? booking.schedules[0] : booking.schedules; const member = Array.isArray(booking.members) ? booking.members[0] : booking.members; const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles; return <tr key={booking.id}><td className="px-4 py-3 font-medium">{profile?.full_name ?? "Member"}</td><td className="px-4 py-3">{schedule?.destination ?? "—"}</td><td className="px-4 py-3">{booking.seats}</td><td className="px-4 py-3 capitalize">{booking.status}</td><td className="px-4 py-3 text-right"><BookingActions bookingId={booking.id} currentStatus={booking.status} /></td></tr>; })}</tbody></table></div></>;
  }

  if (section === "drivers") {
    const { data: drivers, error } = await supabase.from("drivers").select("id, full_name, phone, active").order("full_name");
    if (error) return <><PageHeader eyebrow="Transport" title={content.title} description={content.description} /><SectionPlaceholder eyebrow="Transport" title="Driver records unavailable" description="Check the transport-management permission and database migration." /></>;
    const rows = (drivers ?? []).map((driver) => ({ Driver: driver.full_name, Phone: driver.phone ?? "", Active: driver.active }));
    return <><PageHeader eyebrow="Transport" title={content.title} description={content.description} /><ExportActions filename="faith-chapel-drivers" rows={rows} printTargetId="transport-drivers" />{drivers?.length ? <div id="transport-drivers" className="overflow-x-auto rounded-xl bg-card shadow-[0_2px_8px_rgb(0_0_0/4%),_0_10px_28px_rgb(0_0_0/3%)]"><table className="w-full min-w-[560px] text-left text-sm"><thead><tr><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Driver</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Phone</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Status</th></tr></thead><tbody>{drivers.map((driver) => <tr key={driver.id}><td className="px-4 py-3 font-medium">{driver.full_name}</td><td className="px-4 py-3 text-muted-foreground">{driver.phone ?? "—"}</td><td className="px-4 py-3">{driver.active ? "Active" : "Inactive"}</td></tr>)}</tbody></table></div> : <SectionPlaceholder eyebrow="Transport" title="No drivers yet" description="Driver records will appear here after they are added." />}</>;
  }

  return notFound();
}

export default function TransportSectionPage({ params }: { params: Promise<{ section: string }> }) {
  return <Suspense fallback={<div className="min-h-52" />}><TransportSectionContent params={params} /></Suspense>;
}