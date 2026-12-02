import { Database } from "lucide-react";
import { EmptyState, MoneyText, PageHeader, StatusBadge } from "@/components/shared/welfare-ui";
import { ExportActions } from "@/components/shared/export-actions";
import { getMemberLedger } from "@/lib/welfare/queries";

export default async function MemberAccountPage() {
  const account = await getMemberLedger();
  if (!account) return <EmptyState icon={Database} title="Account unavailable" description="Your account totals will appear after you sign in to an active member account." />;

  const figures = [
    ["Total dues", account.totalDues],
    ["Outstanding dues", account.outstandingDues],
    ["Available credit", account.availableCredit],
    ["Advance contributions", account.advanceContributions],
  ] as const;
  return (
    <>
      <PageHeader eyebrow={`Membership ${account.membershipNumber}`} title="Your account" description="Balances are derived from ledger entries. Available credit remains separate from dues and advances." />
      <div className="mb-5 flex items-center gap-3 text-sm text-[var(--muted)]"><span>Membership status</span><StatusBadge status={account.status as "pending" | "active" | "suspended"} /></div>
      <ExportActions filename="faith-chapel-member-account" rows={figures.map(([label, amount]) => ({ Account_item: label, Amount_GHS: amount / 100 }))} printTargetId="member-account-holdings" />
      <dl id="member-account-holdings" className="divide-y divide-[var(--line)] border-y border-[var(--line)] bg-white">
        {figures.map(([label, amount]) => <div key={label} className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6"><dt className="text-sm text-[var(--muted)]">{label}</dt><dd className="text-base font-semibold"><MoneyText amountMinor={amount} /></dd></div>)}
      </dl>
    </>
  );
}