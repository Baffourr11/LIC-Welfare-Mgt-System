import Link from "next/link";
import { BusFront, Database, TicketCheck } from "lucide-react";
import { MemberBookingCancel } from "@/components/member/member-portal-forms";
import { EmptyState, PageHeader, StatCard } from "@/components/shared/welfare-ui";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getMemberLedger } from "@/lib/welfare/queries";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export default async function MemberBookingsPage() {
  const account = await getMemberLedger();
  const supabase = await createSupabaseServerClient();
  if (!isSupabaseConfigured() || !supabase || !account) return <><PageHeader eyebrow="Member services" title="My bookings" description="Review your church transport seat requests." /><EmptyState icon={Database} title="Bookings unavailable" description="Sign in with an active member account after Supabase is configured." /></>;

  const { data: bookings, error } = await supabase.from("bus_bookings").select("id, seats, status, created_at, schedule:bus_schedules(destination, departure_at, buses(name))").eq("member_id", account.memberId).order("created_at", { ascending: false }).limit(100);
  const rows = bookings ?? [];
  const pending = rows.filter((booking) => booking.status === "pending").length;
  const approved = rows.filter((booking) => booking.status === "approved").length;

  return (
    <>
      <PageHeader eyebrow={`Member ${account.membershipNumber}`} title="My bookings" description="Review transport seat requests and manage pending bookings." />
      <section className="mb-5 grid gap-3 sm:grid-cols-3"><StatCard label="Total requests" value={rows.length.toLocaleString("en-GH")} note="Your transport bookings" icon={TicketCheck} /><StatCard label="Awaiting review" value={pending.toLocaleString("en-GH")} note="Pending requests" icon={Database} /><StatCard label="Approved seats" value={rows.filter((booking) => booking.status === "approved").reduce((sum, booking) => sum + booking.seats, 0).toLocaleString("en-GH")} note={`${approved} approved trips`} icon={BusFront} /></section>
      {error ? <EmptyState icon={Database} title="Bookings could not be loaded" description="Check the operations migration and your member session." /> : rows.length ? <Card className="overflow-hidden"><CardHeader className="px-5 py-4"><CardTitle className="text-base">Booking history</CardTitle><CardDescription>Your trip requests and current status</CardDescription></CardHeader><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead><tr><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Trip</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Departure</th><th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Seats</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Status</th><th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Action</th></tr></thead><tbody>
        {rows.map((booking) => { const schedule = Array.isArray(booking.schedule) ? booking.schedule[0] : booking.schedule; const bus = Array.isArray(schedule?.buses) ? schedule.buses[0] : schedule?.buses; return <tr key={booking.id}><td className="px-4 py-3"><p className="font-medium">{schedule?.destination ?? "Church transport"}</p><p className="mt-0.5 text-xs text-muted-foreground">{bus?.name ?? "Bus"}</p></td><td className="px-4 py-3 text-muted-foreground">{schedule?.departure_at ? new Date(schedule.departure_at).toLocaleString("en-GH", { dateStyle: "medium", timeStyle: "short" }) : "—"}</td><td className="px-4 py-3 text-right tabular-nums">{booking.seats}</td><td className="px-4 py-3"><Badge variant={booking.status === "approved" ? "secondary" : booking.status === "rejected" ? "destructive" : "outline"} className="capitalize">{booking.status}</Badge></td><td className="px-4 py-3 text-right"><MemberBookingCancel bookingId={booking.id} status={booking.status} /></td></tr>; })}
      </tbody></table></div></CardContent></Card> : <Card><CardContent className="flex flex-col items-center py-10 text-center"><BusFront className="mb-3 size-8 text-muted-foreground" /><h2 className="font-semibold">No transport bookings</h2><p className="mt-1 text-sm text-muted-foreground">Browse upcoming trips and request a seat.</p><Button asChild className="mt-4"><Link href="/buses">View bus schedules</Link></Button></CardContent></Card>}
    </>
  );
}
