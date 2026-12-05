import { BusFront, CalendarDays, Database } from "lucide-react";
import { MemberBookingForm } from "@/components/member/member-portal-forms";
import { EmptyState, PageHeader, StatCard } from "@/components/shared/welfare-ui";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

type MemberScheduleData = {
  schedule_id: string;
  destination: string;
  departure_at: string;
  bus_id: string;
  bus_name: string;
  capacity: number;
  seats_booked: number;
};

export default async function MemberBusSchedulesPage() {
  const supabase = await createSupabaseServerClient();
  if (!isSupabaseConfigured() || !supabase) return <><PageHeader eyebrow="Member services" title="Bus schedules" description="View upcoming church transport and request seats." /><EmptyState icon={Database} title="Transport unavailable" description="Connect Supabase and sign in with an active member account to view trips." /></>;

  const { data, error } = await supabase.rpc("get_member_bus_schedules");
  if (error) return <><PageHeader eyebrow="Member services" title="Bus schedules" description="View upcoming church transport and request seats." /><EmptyState icon={Database} title="Schedules are not ready" description="Apply the latest operations migration to enable member transport schedules." /></>;

  const schedules = (data ?? []) as MemberScheduleData[];
  const trips = schedules.map((schedule) => ({
    id: schedule.schedule_id,
    destination: schedule.destination,
    departureAt: schedule.departure_at,
    busName: schedule.bus_name,
    capacity: schedule.capacity,
    booked: Number(schedule.seats_booked),
  }));
  const availableTrips = trips.filter((trip) => trip.capacity > trip.booked);
  const seatsOpen = availableTrips.reduce((sum, trip) => sum + trip.capacity - trip.booked, 0);

  return (
    <>
      <PageHeader eyebrow="Member services" title="Bus schedules" description="Review upcoming church transport and request seats for a trip." />
      <section className="mb-5 grid gap-3 sm:grid-cols-2"><StatCard label="Upcoming trips" value={trips.length.toLocaleString("en-GH")} note="Available schedules" icon={CalendarDays} /><StatCard label="Seats available" value={seatsOpen.toLocaleString("en-GH")} note="Across upcoming trips" icon={BusFront} /></section>
      <div className="grid items-start gap-5 xl:grid-cols-[0.8fr_1.2fr]">
        <MemberBookingForm schedules={availableTrips} />
        <section className="space-y-3">
          {trips.length ? trips.map((trip) => <Card key={trip.id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-base font-semibold">{trip.destination}</h2><p className="mt-1 text-sm text-muted-foreground">{new Date(trip.departureAt).toLocaleString("en-GH", { dateStyle: "full", timeStyle: "short" })}</p></div><Badge variant={trip.capacity > trip.booked ? "secondary" : "outline"}>{Math.max(0, trip.capacity - trip.booked)} seats open</Badge></div><div className="mt-4 flex items-center justify-between border-t border-border/50 pt-3 text-sm"><span className="text-muted-foreground">{trip.busName}</span><span className="tabular-nums text-muted-foreground">{trip.booked} / {trip.capacity} passengers</span></div></Card>) : <EmptyState icon={CalendarDays} title="No upcoming trips" description="New church transport schedules will appear here." />}
        </section>
      </div>
    </>
  );
}
