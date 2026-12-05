import Link from "next/link";
import { ArrowRight, CalendarDays, Clock3, Database, ReceiptText } from "lucide-react";
import { EmptyState, PageHeader, MoneyText, StatCard, StatusBadge } from "@/components/shared/welfare-ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getMemberLedger } from "@/lib/welfare/queries";

export default async function MemberHomePage() {
  const account = await getMemberLedger();
  if (!account) return <EmptyState icon={Database} title="Member account unavailable" description="Connect Supabase and sign in with an active member account to view your welfare ledger." />;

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
        <Button asChild><Link href="/pay">Record a payment <ArrowRight className="size-4" /></Link></Button>
        <Button asChild variant="outline"><Link href="/account">View full account</Link></Button>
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
            <Link href="/account" className="text-sm font-semibold text-[var(--green)] hover:underline">Account</Link>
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
              <h2 className="text-base font-semibold">Recent payments</h2>
              <p className="mt-1 text-sm text-muted-foreground">Latest activity on your account</p>
            </div>
            <Link href="/history" aria-label="View all payment history" title="View all payment history" className="grid size-9 shrink-0 place-items-center rounded-md text-[var(--green)] hover:bg-[var(--mint)]">
              <ReceiptText className="size-4" />
            </Link>
          </div>
          {account.recentPayments.length ? (
            <ul className="divide-y divide-[var(--line)]">
              {account.recentPayments.map((payment) => (
                <li key={payment.id} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-md bg-[var(--mint)] text-[var(--green)]"><Clock3 className="size-4" /></span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium capitalize">{payment.method === "gateway" ? "Paystack" : payment.method.replaceAll("_", " ")}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{new Date(payment.received_at).toLocaleDateString("en-GH", { dateStyle: "medium" })}</p>
                    </div>
                  </div>
                  <MoneyText amountMinor={Number(payment.amount)} className="shrink-0 text-sm font-semibold" />
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-sm text-muted-foreground">Your recorded payments will appear here.</p>
          )}
        </Card>
      </div>
    </>
  );
}