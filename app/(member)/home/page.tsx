import Link from "next/link";
import { ArrowRight, Database } from "lucide-react";
import { EmptyState, PageHeader, MoneyText, StatCard } from "@/components/shared/welfare-ui";
import { Button } from "@/components/ui/button";
import { getMemberLedger } from "@/lib/welfare/queries";

export default async function MemberHomePage() {
  const account = await getMemberLedger();
  if (!account) return <EmptyState icon={Database} title="Member account unavailable" description="Connect Supabase and sign in with an active member account to view your welfare ledger." />;

  return (
    <>
      <PageHeader eyebrow={`Member ${account.membershipNumber}`} title={`Welcome, ${account.name}.`} description="Your welfare contributions and balances, in one place." />
      <section className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Member balance summary">
        <StatCard label="Outstanding dues" value={<MoneyText amountMinor={account.outstandingDues} />} />
        <StatCard label="Available credit" value={<MoneyText amountMinor={account.availableCredit} />} />
        <StatCard label="Advance contributions" value={<MoneyText amountMinor={account.advanceContributions} />} />
      </section>
      <div className="flex flex-wrap gap-3">
        <Button asChild><Link href="/pay">Record a payment <ArrowRight className="size-4" /></Link></Button>
        <Button asChild variant="outline"><Link href="/account">View full account</Link></Button>
        <Button asChild variant="ghost"><Link href="/history">Payment history</Link></Button>
      </div>
    </>
  );
}