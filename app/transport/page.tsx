import { BusFront, CalendarClock, TicketCheck } from "lucide-react";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";
import { ExportActions } from "@/components/shared/export-actions";
import { PageHeader, StatCard } from "@/components/shared/welfare-ui";
import { TransportScheduleForm } from "@/components/admin/operations-forms";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export default async function TransportPage() {
  const supabase = await createSupabaseServerClient();
  if (!isSupabaseConfigured() || !supabase) return <SectionPlaceholder eyebrow="Transport management" title="Transport dashboard" description="Manage buses, schedules, and booking requests. Bus revenue is not part of this module." />;

  const [busesResult, schedulesResult, bookingsResult, driversResult] = await Promise.all([
    supabase.from("buses").select("id, name, capacity, active"),
    supabase.from("bus_schedules").select("id, destination, departure_at, buses(id, name, capacity), drivers(full_name)").gte("departure_at", new Date().toISOString()).order("departure_at", { ascending: true }).limit(50),
    supabase.from("bus_bookings").select("id, status"),
    supabase.from("drivers").select("id, full_name").eq("active", true).order("full_name"),
  ]);
  const buses = busesResult.data ?? [];
  const schedules = schedulesResult.data ?? [];
  const bookings = bookingsResult.data ?? [];
  const drivers = driversResult.data ?? [];
  const pendingBookings = bookings.filter((booking) => booking.status === "pending").length;
  const rows = schedules.map((schedule) => { const bus = Array.isArray(schedule.buses) ? schedule.buses[0] : schedule.buses; return { Destination: schedule.destination, Departure: new Date(schedule.departure_at).toLocaleString("en-GH"), Bus: bus?.name ?? "Bus", Capacity: bus?.capacity ?? 0 }; });

  return (
    <>
      <PageHeader
        eyebrow="Transport management"
        title="Transport dashboard"
        description="Operational bus scheduling and booking capacity; no bus revenue is managed here."
      />
      <section className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard label="Upcoming trips" value={schedules.length.toLocaleString("en-GH")} note="Scheduled departures" icon={CalendarClock} />
        <StatCard label="Registered passengers" value={bookings.length.toLocaleString("en-GH")} note="Booking records" icon={TicketCheck} />
        <StatCard label="Active buses" value={buses.filter((bus) => bus.active).length.toLocaleString("en-GH")} note={`${pendingBookings} requests awaiting review`} icon={BusFront} />
      </section>
      <Tabs defaultValue="schedules">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><TabsList><TabsTrigger value="schedules">Routes & schedules</TabsTrigger><TabsTrigger value="passengers">Passenger manifest</TabsTrigger></TabsList><Button asChild size="sm" variant="outline"><Link href="/transport/bookings">Review {pendingBookings} booking requests</Link></Button></div>
        <TabsContent value="schedules">
          <div className="grid items-start gap-5 xl:grid-cols-[0.8fr_1.2fr]">
            <TransportScheduleForm buses={buses.filter((bus) => bus.active).map(({ id, name, capacity }) => ({ id, name, capacity }))} drivers={drivers.map(({ id, full_name }) => ({ id, name: full_name }))} />
            <Card className="overflow-hidden"><CardHeader className="flex-row items-center justify-between gap-3 space-y-0 px-5 py-4"><div className="space-y-1"><CardTitle className="text-base">Upcoming routes</CardTitle><CardDescription>Scheduled departures and vehicle capacity</CardDescription></div>{schedules.length > 0 && <ExportActions filename="faith-chapel-transport-schedules" rows={rows} printTargetId="transport-schedules" />}</CardHeader><CardContent className="p-0">
              {schedules.length ? <div id="transport-schedules" className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead><tr><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Route</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Departure</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Vehicle / driver</th><th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Capacity</th></tr></thead><tbody>
                {schedules.map((schedule) => { const bus = Array.isArray(schedule.buses) ? schedule.buses[0] : schedule.buses; const driver = Array.isArray(schedule.drivers) ? schedule.drivers[0] : schedule.drivers; return <tr key={schedule.id}><td className="px-4 py-3 font-medium">{schedule.destination}</td><td className="px-4 py-3 text-muted-foreground">{new Date(schedule.departure_at).toLocaleString("en-GH", { dateStyle: "medium", timeStyle: "short" })}</td><td className="px-4 py-3"><p className="font-medium">{bus?.name ?? "Bus"}</p><p className="text-xs text-muted-foreground">{driver?.full_name ?? "Driver unassigned"}</p></td><td className="px-4 py-3 text-right"><Badge variant="outline">{bus?.capacity ?? 0} seats</Badge></td></tr>; })}
              </tbody></table></div> : <div className="px-5 py-8"><p className="text-center text-sm text-muted-foreground">No upcoming trips are scheduled.</p></div>}
            </CardContent></Card>
          </div>
        </TabsContent>
        <TabsContent value="passengers">
          <Card><CardHeader><CardTitle className="text-base">Passenger manifest</CardTitle><CardDescription>Booking review and passenger details.</CardDescription></CardHeader><CardContent className="flex flex-wrap items-center justify-between gap-4"><p className="text-sm text-muted-foreground">{bookings.length.toLocaleString("en-GH")} booking records · {pendingBookings.toLocaleString("en-GH")} awaiting review</p><Button asChild><Link href="/transport/bookings">Open booking manifest</Link></Button></CardContent></Card>
        </TabsContent>
      </Tabs>
    </>
  );
}