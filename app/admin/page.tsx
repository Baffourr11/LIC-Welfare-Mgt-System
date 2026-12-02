import { Database, LockKeyhole, ShieldCheck } from "lucide-react";
import { EmptyState, PageHeader, StatCard } from "@/components/shared/welfare-ui";
import { Badge } from "@/components/ui/badge";
import { isDemoMode } from "@/lib/demo";

export default function AdminDashboard() {
  const demo = isDemoMode();

  if (demo) {
    return (
      <>
        <PageHeader
          eyebrow="Welfare administration"
          title="Good day, welfare team."
          description="Demo overview using clearly labeled sample welfare records."
        />
        <section className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Welfare summary">
          <StatCard label="Active members" value="18" note="Demo records" />
          <StatCard label="Collected this cycle" value="GH₵ 620.00" note="December 2026" />
          <StatCard label="Outstanding dues" value="GH₵ 280.00" note="56 obligations open" />
          <StatCard label="Pending approval" value="3" note="Awaiting review" />
        </section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-xl text-[var(--foreground)]">Welfare ledger</h2>
          <Badge className="border border-[#ecd9b8] bg-[#fff7e9] text-[#81551a]">Demo data</Badge>
        </div>
        <EmptyState
          icon={ShieldCheck}
          title="Explore the first-build workflows"
          description="Member, contribution, payment, credit, and deferred-module views are populated with sample data for preview."
        />
        <div className="mt-7 grid gap-3 md:grid-cols-2">
          <section className="flex gap-4 border border-[var(--line)] bg-white p-5">
            <span className="grid size-10 shrink-0 place-items-center rounded-md bg-[var(--mint)] text-[var(--green)]">
              <ShieldCheck className="size-5" />
            </span>
            <div>
              <h3 className="text-sm font-semibold">Permission-controlled access</h3>
              <p className="mt-1 text-sm leading-6 text-[var(--muted)]">Admin routes are gated by the signed-in user&apos;s permissions in Supabase mode.</p>
            </div>
          </section>
          <section className="flex gap-4 border border-[var(--line)] bg-white p-5">
            <span className="grid size-10 shrink-0 place-items-center rounded-md bg-[#faece7] text-[var(--coral)]">
              <LockKeyhole className="size-5" />
            </span>
            <div>
              <h3 className="text-sm font-semibold">Ledger-first money handling</h3>
              <p className="mt-1 text-sm leading-6 text-[var(--muted)]">Dues, credit, and advances remain separate in the real ledger.</p>
            </div>
          </section>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Welfare administration"
        title="Good day, welfare team."
        description="A clear view of member contributions, balances, and support activity."
      />
      <section className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Welfare summary">
        <StatCard label="Active members" value="—" note="Live data unavailable" />
        <StatCard label="Collected this cycle" value="—" note="Live data unavailable" />
        <StatCard label="Outstanding dues" value="—" note="Live data unavailable" />
        <StatCard label="Pending approval" value="—" note="Live data unavailable" />
      </section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-xl text-[var(--foreground)]">Welfare ledger</h2>
        <Badge className="border border-[#ecd9b8] bg-[#fff7e9] text-[#81551a]">Setup required</Badge>
      </div>
      <EmptyState
        icon={Database}
        title="Connect the welfare database"
        description="The dashboard is ready, but live member and ledger records are not available until Supabase is configured. No sample balances are shown."
      />
      <div className="mt-7 grid gap-3 md:grid-cols-2">
        <section className="flex gap-4 border border-[var(--line)] bg-white p-5">
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-[var(--mint)] text-[var(--green)]">
            <ShieldCheck className="size-5" />
          </span>
          <div>
            <h3 className="text-sm font-semibold">Permission-controlled access</h3>
            <p className="mt-1 text-sm leading-6 text-[var(--muted)]">Admin pages will be gated by the signed-in user&apos;s welfare permissions.</p>
          </div>
        </section>
        <section className="flex gap-4 border border-[var(--line)] bg-white p-5">
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-[#faece7] text-[var(--coral)]">
            <LockKeyhole className="size-5" />
          </span>
          <div>
            <h3 className="text-sm font-semibold">Ledger-first money handling</h3>
            <p className="mt-1 text-sm leading-6 text-[var(--muted)]">Payments, advances, and available credit remain separate ledger balances.</p>
          </div>
        </section>
      </div>
    </>
  );
}