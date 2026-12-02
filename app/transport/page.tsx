import { BusFront, CalendarClock, TicketCheck } from "lucide-react";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";
import { ExportActions } from "@/components/shared/export-actions";
import { PageHeader, StatCard } from "@/components/shared/welfare-ui";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export default async function TransportPage() {
  const supabase = await createSupabaseServerClient();
  if (!isSupabaseConfigured() || !supabase) return <SectionPlaceholder eyebrow="Transport management" title="Transport dashboard" description="Manage buses, schedules, and booking requests. Bus revenue is not part of this module." />;

  const [busesResult, schedulesResult, bookingsResult] = await Promise.all([
    supabase.from("buses").select("id, active"),
    supabase.from("bus_schedules").select("id"),
    supabase.from("bus_bookings").select("id, status"),
  ]);
  const buses = busesResult.data ?? [];
  const schedules = schedulesResult.data ?? [];
  const bookings = bookingsResult.data ?? [];
  const rows = [{ Metric: "Active buses", Value: buses.filter((bus) => bus.active).length }, { Metric: "Schedules", Value: schedules.length }, { Metric: "Pending requests", Value: bookings.filter((booking) => booking.status === "pending").length }];

  return (
    <>
      <PageHeader
        eyebrow="Transport management"
        title="Transport dashboard"
        description="Operational bus scheduling and booking capacity; no bus revenue is managed here."
      />
      <section className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Active buses" value={String(rows[0].Value)} />
        <StatCard label="Schedules" value={String(rows[1].Value)} />
        <StatCard label="Pending requests" value={String(rows[2].Value)} />
      </section>
      <ExportActions filename="faith-chapel-transport-dashboard" rows={rows} printTargetId="transport-dashboard" />
      <div id="transport-dashboard" className="grid gap-3 md:grid-cols-3">
        <section className="flex gap-3 border border-[var(--line)] bg-white p-5">
          <BusFront className="size-5 text-[var(--green)]" />
          <div>
            <h2 className="text-sm font-semibold">Bus fleet</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Manage buses and capacity.</p>
          </div>
        </section>
        <section className="flex gap-3 border border-[var(--line)] bg-white p-5">
          <CalendarClock className="size-5 text-[var(--green)]" />
          <div>
            <h2 className="text-sm font-semibold">Schedules</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Set departure and return trips.</p>
          </div>
        </section>
        <section className="flex gap-3 border border-[var(--line)] bg-white p-5">
          <TicketCheck className="size-5 text-[var(--green)]" />
          <div>
            <h2 className="text-sm font-semibold">Booking requests</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Approve or reject member seats.</p>
          </div>
        </section>
      </div>
    </>
  );
}