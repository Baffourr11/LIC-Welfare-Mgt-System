import Link from "next/link";
import { Activity, ArrowRight, Banknote, BusFront, CalendarDays, Database, HandHeart, ReceiptText } from "lucide-react";
import { EmptyState, PageHeader, MoneyText, StatCard, StatusBadge } from "@/components/shared/welfare-ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getMemberActivity, getMemberLedger } from "@/lib/welfare/queries";

export default async function MemberHomePage() {
  const account = await getMemberLedger();
  if (!account) return <EmptyState icon={Database} title="Member account unavailable" description="Connect Supabase and sign in with an active member account to view your welfare ledger." />;
  const activity = await getMemberActivity();

  return (
    <>
      <PageHeader eyebrow={`Member ${account.membershipNumber}`} title={`Welcome, ${account.name}.`} description="Your welfare contributions and balances, in one place." />
      <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2">Membership <StatusBadge status={account.status as "pending" | "active" | "suspended"} /></span>
        <span className="inline-flex items-center gap-2"><CalendarDays className="size-4" /> Joined {new Date(`${account.joinedOn}T00:00:00`).toLocaleDateString("en-GH", { dateStyle: "medium" })}</span>
      </div>
      <section className="mb-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Member balance summary">
        <StatCard label="Outstanding dues" value={<MoneyText amountMinor={account.outstandingDues} />} />
        <StatCard label="Available credit" value={<MoneyText amountMinor={account.availableCredit} />} />
        <StatCard label="Advance contributions" value={<MoneyText amountMinor={account.advanceContributions} />} />
        <StatCard label="Overdraft balance" value={<MoneyText amountMinor={account.overdraftBalance} />} />
      </section>
      <div className="mb-7 flex flex-wrap gap-3">
        <Button asChild><Link href="/my-finance?tab=payments">Record a payment <ArrowRight className="size-4" /></Link></Button>
        <Button asChild variant="outline"><Link href="/my-finance">View full account</Link></Button>
      </div>
      <nav aria-label="Member shortcuts" className="mb-7 flex flex-wrap gap-2">
        <Button asChild size="sm" variant="secondary"><Link href="/profile">My profile</Link></Button>
        <Button asChild size="sm" variant="secondary"><Link href="/buses">Bus schedules</Link></Button>
        <Button asChild size="sm" variant="secondary"><Link href="/bookings">My bookings</Link></Button>
        <Button asChild size="sm" variant="secondary"><Link href="/notifications">Notifications</Link></Button>
      </nav>
      <div className="grid items-start gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b border-[var(--line)] px-5 py-4">
            <div>
              <h2 className="text-base font-semibold">Outstanding contributions</h2>
              <p className="mt-1 text-sm text-muted-foreground">Your next unpaid obligations</p>
            </div>
            <Link href="/my-finance?tab=contributions" className="text-sm font-semibold text-[var(--green)] hover:underline">Finance</Link>
          </div>
          {account.outstandingObligations.length ? (
            <ul className="divide-y divide-[var(--line)]">
              {account.outstandingObligations.map((obligation) => (
                <li key={obligation.id} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{obligation.label}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Due {obligation.dueDate ? new Date(`${obligation.dueDate}T00:00:00`).toLocaleDateString("en-GH", { dateStyle: "medium" }) : "Date unavailable"}</p>
                  </div>
                  <MoneyText amountMinor={obligation.outstanding} className="shrink-0 text-sm font-semibold" />
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-sm text-muted-foreground">You have no outstanding contributions.</p>
          )}
        </Card>
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b border-[var(--line)] px-5 py-4">
            <div>
              <h2 className="text-base font-semibold">Recent activity</h2>
              <p className="mt-1 text-sm text-muted-foreground">Payments, welfare requests, and transport bookings</p>
            </div>
            <Link href="/my-finance?tab=payments" aria-label="View payment history" title="View payment history" className="grid size-9 shrink-0 place-items-center rounded-md text-[var(--green)] hover:bg-[var(--mint)]">
              <ReceiptText className="size-4" />
            </Link>
          </div>
          {activity.length ? (
            <ol className="divide-y divide-[var(--line)]" aria-label="Recent account activity">
              {activity.map((item) => {
                const Icon = item.kind === "payment" ? Banknote : item.kind === "request" ? HandHeart : BusFront;
                return (
                  <li key={item.id} className="flex items-center gap-3 px-5 py-4">
                    <span className="grid size-9 shrink-0 place-items-center rounded-md bg-[var(--mint)] text-[var(--green)]"><Icon className="size-4" aria-hidden="true" /></span>
                    <Link href={item.href} className="min-w-0 flex-1 hover:text-[var(--green)]">
                      <span className="block truncate text-sm font-medium">{item.title}</span>
                      <span className="mt-1 block truncate text-xs capitalize text-muted-foreground">{item.detail}</span>
                    </Link>
                    <div className="shrink-0 text-right">
                      {"amountMinor" in item && <MoneyText amountMinor={item.amountMinor} className="block text-sm font-semibold" />}
                      <time dateTime={item.happenedAt} className="mt-1 block text-xs text-muted-foreground">{new Date(item.happenedAt).toLocaleDateString("en-GH", { dateStyle: "medium" })}</time>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="px-5 py-8 text-center">
              <Activity className="mx-auto size-5 text-muted-foreground" aria-hidden="true" />
              <p className="mt-2 text-sm text-muted-foreground">Your account activity will appear here.</p>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
