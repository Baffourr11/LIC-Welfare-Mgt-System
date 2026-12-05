import { Database } from "lucide-react";
import { EmptyState, MoneyText, PageHeader, StatusBadge } from "@/components/shared/welfare-ui";
import { ExportActions } from "@/components/shared/export-actions";
import { getMemberLedger } from "@/lib/welfare/queries";
import { Card } from "@/components/ui/card";

export default async function MemberAccountPage() {
  const account = await getMemberLedger();
  if (!account) return <EmptyState icon={Database} title="Account unavailable" description="Your account totals will appear after you sign in to an active member account." />;

  const figures = [
    ["Total dues", account.totalDues],
    ["Outstanding dues", account.outstandingDues],
    ["Available credit", account.availableCredit],
    ["Advance contributions", account.advanceContributions],
    ["Overdraft balance", account.overdraftBalance],
  ] as const;
  return (
    <>
      <PageHeader eyebrow={`Membership ${account.membershipNumber}`} title="Your account" description="Balances are derived from ledger entries. Available credit remains separate from dues and advances." />
      <div className="mb-5 flex items-center gap-3 text-sm text-muted-foreground"><span>Membership status</span><StatusBadge status={account.status as "pending" | "active" | "suspended"} /></div>
      <Card className="mb-5 grid gap-4 p-5 sm:grid-cols-2">
        <div><p className="text-xs font-medium text-muted-foreground">Member</p><p className="mt-1 text-sm font-semibold">{account.name}</p></div>
        <div><p className="text-xs font-medium text-muted-foreground">Phone</p><p className="mt-1 text-sm font-semibold">{account.phone || "Not provided"}</p></div>
        <div><p className="text-xs font-medium text-muted-foreground">Membership number</p><p className="mt-1 text-sm font-semibold">{account.membershipNumber}</p></div>
        <div><p className="text-xs font-medium text-muted-foreground">Joined</p><p className="mt-1 text-sm font-semibold">{new Date(`${account.joinedOn}T00:00:00`).toLocaleDateString("en-GH", { dateStyle: "medium" })}</p></div>
      </Card>
      <ExportActions filename="faith-chapel-member-account" rows={figures.map(([label, amount]) => ({ Account_item: label, Amount_GHS: amount / 100 }))} printTargetId="member-account-holdings" />
      <dl id="member-account-holdings" className="overflow-hidden rounded-xl bg-card shadow-[0_2px_8px_rgb(0_0_0/4%),_0_10px_28px_rgb(0_0_0/3%)] divide-y divide-[var(--line)]">
        {figures.map(([label, amount]) => <div key={label} className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="text-base font-semibold"><MoneyText amountMinor={amount} /></dd></div>)}
      </dl>
    </>
  );
}