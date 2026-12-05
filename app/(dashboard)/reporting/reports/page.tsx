import { Database, FileChartColumnIncreasing } from "lucide-react";
import { ExportActions } from "@/components/shared/export-actions";
import { EmptyState, MoneyText, PageHeader, StatCard } from "@/components/shared/welfare-ui";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAdminDashboardData } from "@/lib/welfare/queries";

export default async function ReportsPage() {
  const data = await getAdminDashboardData();
  if (!data || data.error) return <><PageHeader eyebrow="Reporting" title="Reports" description="Review live collections and membership summaries." /><EmptyState icon={Database} title="Report data unavailable" description="Check the Supabase connection and reporting permissions." /></>;

  const exportRows = data.monthlyCollections.map((month) => ({ Month: month.month, Contributions_GHS: month.amount, Transactions: month.count }));
  return (
    <>
      <PageHeader eyebrow="Reporting" title="Reports" description="Live summaries from the welfare ledger. Export the current collection preview or print it to PDF." />
      <section className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard label="Active members" value={data.activeMembers.toLocaleString("en-GH")} note="Current approved accounts" icon={FileChartColumnIncreasing} />
        <StatCard label="Collected this month" value={<MoneyText amountMinor={data.collectedThisMonth} />} note="Recorded payments" icon={FileChartColumnIncreasing} />
        <StatCard label="Open cycles" value={data.openCycles.toLocaleString("en-GH")} note="Contribution assessments" icon={Database} />
      </section>
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-4 space-y-0 px-5 py-4 sm:px-6">
          <div className="space-y-1"><CardTitle className="text-base">Contribution collection summary</CardTitle><CardDescription>Monthly payment totals for the latest six months</CardDescription></div>
          <ExportActions filename="faith-chapel-collection-summary" rows={exportRows} printTargetId="report-preview" />
        </CardHeader>
        <CardContent className="p-0">
          <div id="report-preview" className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm"><thead><tr><th className="px-5 py-3 text-xs font-medium text-muted-foreground">Month</th><th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground">Contributions</th><th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground">Transactions</th></tr></thead><tbody>
              {data.monthlyCollections.map((month) => <tr key={month.month}><td className="px-5 py-3.5 font-medium">{month.month}</td><td className="px-5 py-3.5 text-right font-semibold tabular-nums"><MoneyText amountMinor={month.amount * 100} /></td><td className="px-5 py-3.5 text-right tabular-nums text-muted-foreground">{month.count}</td></tr>)}
            </tbody></table>
          </div>
        </CardContent>
      </Card>
      <p className="mt-3 text-xs text-muted-foreground">Collections and transaction counts include all recorded payments in each month.</p>
    </>
  );
}
