import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, Banknote, CalendarClock, Database, HandHeart, UsersRound, Wallet } from "lucide-react";
import { CollectionsChart, MemberStatusChart } from "@/components/admin/dashboard-charts";
import { EmptyState, MoneyText, PageHeader, StatCard } from "@/components/shared/welfare-ui";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAdminDashboardData } from "@/lib/welfare/queries";

export default async function AdminDashboard() {
  await connection();
  const data = await getAdminDashboardData();

  return (
    <>
      <PageHeader
        eyebrow="Welfare office"
        title="Analytics dashboard"
        description="A live overview of membership, contribution activity, and approvals."
      />
      {data === null ? (
        <EmptyState icon={Database} title="Connect the welfare database" description="Add the Supabase project settings to load live membership and contribution analytics." />
      ) : data.error ? (
        <EmptyState icon={Database} title="Dashboard data could not be loaded" description="Check that both Supabase migrations completed and your account has welfare reporting permissions." />
      ) : (
        <>
          <section className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Welfare summary">
            <StatCard label="Active members" value={data.activeMembers.toLocaleString("en-GH")} note="Approved accounts" icon={UsersRound} />
            <StatCard label="Collected this month" value={<MoneyText amountMinor={data.collectedThisMonth} />} note="Recorded payments" icon={Banknote} />
            <StatCard label="Outstanding arrears" value={data.outstandingArrears === null ? "—" : <MoneyText amountMinor={data.outstandingArrears} />} note={data.outstandingArrears === null ? "Requires ledger access" : "Uncovered obligations"} icon={Database} />
            <StatCard label="Welfare fund net" value={data.netFundThisMonth === null ? "—" : <MoneyText amountMinor={data.netFundThisMonth} />} note={data.netFundThisMonth === null ? "Requires reporting access" : "Net this month"} icon={Wallet} />
          </section>

          <section className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(300px,0.9fr)]">
            <Card className="min-w-0">
              <CardHeader className="flex-row items-start justify-between gap-4 space-y-0 px-5 pb-2 pt-5 sm:px-6">
                <div className="space-y-1">
                  <CardTitle className="text-base">Contribution activity</CardTitle>
                  <CardDescription>Recorded collections over the last six months</CardDescription>
                </div>
                <Badge variant="secondary" className="shrink-0">GHS</Badge>
              </CardHeader>
              <CardContent className="px-4 pb-5 pt-3 sm:px-6">
                <CollectionsChart data={data.monthlyCollections} />
              </CardContent>
            </Card>

            <Card className="min-w-0">
              <CardHeader className="flex-row items-start justify-between space-y-0 px-5 pb-2 pt-5 sm:px-6">
                <div className="space-y-1"><CardTitle className="text-base">Action queue</CardTitle><CardDescription>Items that may need your attention</CardDescription></div>
                <Badge variant="secondary">{data.pendingMembers + data.pendingAssistance.length}</Badge>
              </CardHeader>
              <CardContent className="px-5 pb-4 pt-1 sm:px-6">
                <ul className="divide-y">
                  {data.pendingMembers > 0 && <li><Link href="/members?status=pending" className="flex items-center gap-3 py-3 hover:text-primary"><span className="grid size-8 shrink-0 place-items-center rounded-md bg-secondary text-secondary-foreground"><UsersRound className="size-4" /></span><span className="min-w-0 flex-1"><span className="block text-sm font-medium">Member approvals</span><span className="block text-xs text-muted-foreground">{data.pendingMembers} awaiting review</span></span><ArrowRight className="size-4 text-muted-foreground" /></Link></li>}
                  {data.pendingAssistance.map((request) => <li key={request.id}><Link href={`/welfare/assistance?search=${encodeURIComponent(request.memberName)}`} className="flex items-center gap-3 py-3 hover:text-primary"><span className="grid size-8 shrink-0 place-items-center rounded-md bg-secondary text-secondary-foreground"><HandHeart className="size-4" /></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{request.category} · {request.memberName}</span><span className="block text-xs text-muted-foreground">Assistance request awaiting review</span></span><ArrowRight className="size-4 text-muted-foreground" /></Link></li>)}
                  {data.upcomingSchedules.map((schedule) => <li key={schedule.id}><Link href="/transport" className="flex items-center gap-3 py-3 hover:text-primary"><span className="grid size-8 shrink-0 place-items-center rounded-md bg-secondary text-secondary-foreground"><CalendarClock className="size-4" /></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{schedule.destination}</span><span className="block text-xs text-muted-foreground">{schedule.busName} · {new Date(schedule.departureAt).toLocaleDateString("en-GH", { dateStyle: "medium" })}</span></span><ArrowRight className="size-4 text-muted-foreground" /></Link></li>)}
                  {!data.pendingMembers && !data.pendingAssistance.length && !data.upcomingSchedules.length && <li className="py-8 text-center text-sm text-muted-foreground">Nothing is waiting on you right now.</li>}
                </ul>
              </CardContent>
            </Card>
          </section>

          <Card className="mt-5 min-w-0">
            <CardHeader className="px-5 pb-2 pt-5 sm:px-6"><CardTitle className="text-base">Membership status</CardTitle><CardDescription>Member accounts by approval status</CardDescription></CardHeader>
            <CardContent className="px-4 pb-4 pt-1 sm:px-6"><MemberStatusChart data={data.memberStatuses} /></CardContent>
          </Card>

          <Card className="mt-5 overflow-hidden">
            <CardHeader className="flex-row items-center justify-between gap-4 space-y-0 px-5 py-4 sm:px-6">
              <div className="space-y-1">
                <CardTitle className="text-base">Recent payments</CardTitle>
                <CardDescription>Latest recorded transactions in the welfare ledger</CardDescription>
              </div>
              <Link href="/finance?tab=payments" className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline">
                All payments <ArrowRight className="size-4" />
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {data.recentPayments.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead>
                      <tr>
                        <th className="px-5 py-3 text-xs font-medium text-muted-foreground sm:px-6">Member</th>
                        <th className="px-5 py-3 text-xs font-medium text-muted-foreground">Payment method</th>
                        <th className="px-5 py-3 text-xs font-medium text-muted-foreground">Date</th>
                        <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground sm:px-6">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recentPayments.map((payment) => (
                        <tr key={payment.id}>
                          <td className="px-5 py-3.5 sm:px-6">
                            <p className="font-medium text-foreground">{payment.memberName}</p>
                            <p className="mt-0.5 text-xs text-muted-foreground">{payment.membershipNumber || "Membership number unavailable"}</p>
                          </td>
                          <td className="px-5 py-3.5 capitalize text-muted-foreground">{payment.method === "gateway" ? "Paystack" : payment.method.replaceAll("_", " ")}</td>
                          <td className="px-5 py-3.5 text-muted-foreground">{new Date(payment.receivedAt).toLocaleDateString("en-GH", { day: "numeric", month: "short", year: "numeric" })}</td>
                          <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-foreground sm:px-6"><MoneyText amountMinor={payment.amount} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="border-t px-5 py-8 text-center text-sm text-muted-foreground">No payments have been recorded yet.</div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}
