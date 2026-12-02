import { BusFront, CalendarClock, TicketCheck } from "lucide-react";
import { ExportActions } from "@/components/shared/export-actions";
import { PageHeader, StatCard } from "@/components/shared/welfare-ui";
import { demoBuses, demoSchedules, demoBookings, isDemoMode } from "@/lib/demo";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";

export default function TransportPage() {
  if (isDemoMode()) {
    const rows = [
      { Metric: "Active buses", Value: demoBuses.filter((bus) => bus.active).length },
      { Metric: "Upcoming schedules", Value: demoSchedules.length },
      { Metric: "Pending booking requests", Value: demoBookings.filter((booking) => booking.status === "pending").length },
      { Metric: "Booked seats", Value: demoSchedules.reduce((sum, schedule) => sum + schedule.booked, 0) },
    ];
    return (
      <>
        <PageHeader
          eyebrow="Transport management"
          title="Transport dashboard"
          description="Operational bus scheduling and booking capacity; no bus revenue is managed here."
        />
        <section className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Active buses" value={String(demoBuses.filter((bus) => bus.active).length)} />
          <StatCard label="Schedules" value={String(demoSchedules.length)} />
          <StatCard label="Pending requests" value={String(demoBookings.filter((booking) => booking.status === "pending").length)} />
          <StatCard label="Booked seats" value={String(demoSchedules.reduce((sum, schedule) => sum + schedule.booked, 0))} />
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

  return (
    <SectionPlaceholder
      eyebrow="Transport management"
      title="Transport dashboard"
      description="Manage buses, schedules, and booking requests. Bus revenue is not part of this module."
    />
  );
}