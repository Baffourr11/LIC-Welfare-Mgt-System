import Link from "next/link";
import { Database, HandCoins, WalletCards } from "lucide-react";
import MemberCommunityPage from "@/components/church/member-community-page";
import { PaymentForm } from "@/components/member/payment-form";
import { EmptyState, MoneyText, PageHeader, StatCard, StatusBadge } from "@/components/shared/welfare-ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getMemberLedger, getMemberPaymentHistory } from "@/lib/welfare/queries";
import { isSupabaseConfigured } from "@/lib/supabase/server";

const financeTabs = ["overview", "contributions", "payments", "giving"] as const;

export default async function MemberFinancePage({ searchParams }: { searchParams?: Promise<{ tab?: string; payment?: string }> }) {
  const params = (await searchParams) ?? {};
  const activeTab = financeTabs.find((tab) => tab === params.tab) ?? "overview";
  const account = await getMemberLedger();
  if (!account) return <><PageHeader eyebrow="Member services" title="My finance" description="Your welfare contributions, payments, and giving." /><EmptyState icon={Database} title="Finance account unavailable" description="Sign in with an active member account to view your finance details." /></>;
  const payments = await getMemberPaymentHistory();

  return <>
    <PageHeader eyebrow={`Membership ${account.membershipNumber}`} title="My finance" description="Your contributions, payments, offerings, donations, and balances in one place." />
    <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-muted-foreground"><span>Account status</span><StatusBadge status={account.status as "pending" | "active" | "suspended"} /><span className="ml-auto">All amounts are in GHS</span></div>
    {!isSupabaseConfigured() ? <EmptyState icon={Database} title="Connect the welfare database" description="Configure Supabase to manage your finance account." /> : <Tabs defaultValue={activeTab}>
      <TabsList className="h-auto max-w-full flex-wrap justify-start gap-1">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="contributions">Contributions & dues</TabsTrigger>
        <TabsTrigger value="payments">Payments</TabsTrigger>
        <TabsTrigger value="giving">Offerings & donations</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Finance summary">
          <StatCard label="Total dues" value={<MoneyText amountMinor={account.totalDues} />} icon={HandCoins} />
          <StatCard label="Outstanding dues" value={<MoneyText amountMinor={account.outstandingDues} />} />
          <StatCard label="Available credit" value={<MoneyText amountMinor={account.availableCredit} />} icon={WalletCards} />
          <StatCard label="Advance contributions" value={<MoneyText amountMinor={account.advanceContributions} />} />
        </section>
        <div className="mt-4 flex flex-wrap gap-2"><Button asChild size="sm"><Link href="/my-finance?tab=payments">Make a payment</Link></Button><Button asChild size="sm" variant="outline"><Link href="/my-finance?tab=giving">Make a pledge</Link></Button></div>
      </TabsContent>
      <TabsContent value="contributions">
        <section className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2"><StatCard label="Total dues assessed" value={<MoneyText amountMinor={account.totalDues} />} /><StatCard label="Outstanding contributions" value={<MoneyText amountMinor={account.outstandingDues} />} /></div>
          <Card className="divide-y overflow-hidden"><h2 className="px-4 py-3 text-sm font-semibold">Unpaid contribution assessments</h2>{account.outstandingObligations.length ? account.outstandingObligations.map((obligation) => <div key={obligation.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"><div><p className="text-sm font-medium">{obligation.label}</p><p className="text-xs text-muted-foreground">Due {obligation.dueDate ? new Date(`${obligation.dueDate}T00:00:00`).toLocaleDateString("en-GH", { dateStyle: "medium" }) : "Date unavailable"}</p></div><div className="flex items-center gap-3"><MoneyText amountMinor={obligation.outstanding} className="text-sm font-semibold" /><Button asChild size="sm" variant="outline"><Link href="/my-finance?tab=payments">Pay</Link></Button></div></div>) : <p className="px-4 py-6 text-sm text-muted-foreground">You have no outstanding contribution assessments.</p>}</Card>
        </section>
      </TabsContent>
      <TabsContent value="payments">
        <section className="grid items-start gap-5 xl:grid-cols-[0.8fr_1.2fr]">
          <div><h2 className="mb-3 text-sm font-semibold">Make a welfare payment</h2><PaymentForm account={account} paymentStatus={params.payment} /></div>
          <Card className="overflow-hidden"><div className="border-b px-4 py-3"><h2 className="text-sm font-semibold">Payment history</h2><p className="mt-1 text-xs text-muted-foreground">Recorded welfare ledger payments</p></div>{payments.length ? <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="bg-muted/50 text-xs text-muted-foreground"><tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Method</th><th className="px-4 py-3">Reference</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Amount</th></tr></thead><tbody className="divide-y">{payments.map((payment) => <tr key={payment.id}><td className="px-4 py-3">{new Date(payment.received_at).toLocaleDateString("en-GH")}</td><td className="px-4 py-3 capitalize">{payment.method === "gateway" ? "Paystack" : payment.method.replaceAll("_", " ")}</td><td className="px-4 py-3">{payment.reference || "—"}</td><td className="px-4 py-3"><StatusBadge status={payment.status === "recorded" ? "active" : "closed"} /></td><td className="px-4 py-3 text-right font-semibold"><MoneyText amountMinor={Number(payment.amount)} /></td></tr>)}</tbody></table></div> : <p className="px-4 py-6 text-sm text-muted-foreground">No payments recorded yet.</p>}</Card>
        </section>
      </TabsContent>
      <TabsContent value="giving"><MemberCommunityPage section="giving" showPageHeader={false} showSectionTabs={false} /></TabsContent>
    </Tabs>}
  </>;
}
