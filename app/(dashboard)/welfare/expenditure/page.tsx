import { Database, Wallet } from "lucide-react";
import { ExpenditureForm } from "@/components/admin/operations-forms";
import { EmptyState, MoneyText, PageHeader, StatCard } from "@/components/shared/welfare-ui";
import { Badge } from "@/components/ui/badge";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export default async function ExpenditurePage() {
  const supabase = await createSupabaseServerClient();
  if (!isSupabaseConfigured() || !supabase) return <><PageHeader eyebrow="Welfare operations" title="Expenditure" description="Track welfare payouts and operational expenses separately from member contributions." /><EmptyState icon={Database} title="Connect the welfare database" description="Configure Supabase and apply the operations migration to manage expenditure." /></>;

  const { data: expenses, error } = await supabase.from("welfare_expenses").select("id, amount, description, payee, category, method, reference, status, created_at").order("created_at", { ascending: false }).limit(200);
  const records = expenses ?? [];
  const now = new Date();
  const currentMonth = records.filter((expense) => {
    const date = new Date(expense.created_at);
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  }).reduce((sum, expense) => sum + Number(expense.amount), 0);
  const yearToDate = records.filter((expense) => new Date(expense.created_at).getFullYear() === now.getFullYear()).reduce((sum, expense) => sum + Number(expense.amount), 0);

  return (
    <>
      <PageHeader eyebrow="Welfare operations" title="Expenditure" description="Record and review welfare payouts and operating expenses." />
      <section className="mb-5 grid gap-3 sm:grid-cols-2" aria-label="Expenditure summary">
        <StatCard label="This month" value={<MoneyText amountMinor={currentMonth} />} note="Recorded expenditure" icon={Wallet} />
        <StatCard label="Year to date" value={<MoneyText amountMinor={yearToDate} />} note={`${records.length} recent records`} icon={Database} />
      </section>
      {error ? <EmptyState icon={Database} title="Expense records unavailable" description="Apply the operations migration and check your expenditure permission." /> : (
        <div className="grid items-start gap-5 xl:grid-cols-[0.8fr_1.2fr]">
          <ExpenditureForm />
          <section className="overflow-hidden rounded-xl bg-card shadow-[0_2px_8px_rgb(0_0_0/4%),_0_10px_28px_rgb(0_0_0/3%)]">
            <div className="border-b px-5 py-4"><h2 className="text-base font-semibold">Expense ledger</h2><p className="mt-1 text-sm text-muted-foreground">Latest recorded vouchers and welfare payouts</p></div>
            {records.length ? <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead><tr><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Payee / Description</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Category</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Date</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Status</th><th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Amount</th></tr></thead><tbody>
              {records.map((expense) => <tr key={expense.id}><td className="px-4 py-3"><p className="font-medium">{expense.payee}</p><p className="mt-0.5 max-w-[240px] truncate text-xs text-muted-foreground">{expense.description}{expense.reference ? ` · ${expense.reference}` : ""}</p></td><td className="px-4 py-3"><Badge variant="secondary" className="capitalize">{expense.category}</Badge></td><td className="px-4 py-3 text-muted-foreground">{new Date(expense.created_at).toLocaleDateString("en-GH", { dateStyle: "medium" })}</td><td className="px-4 py-3"><Badge variant="outline" className="capitalize">{expense.status}</Badge></td><td className="px-4 py-3 text-right font-semibold tabular-nums"><MoneyText amountMinor={Number(expense.amount)} /></td></tr>)}
            </tbody></table></div> : <div className="px-5 py-10"><EmptyState icon={Wallet} title="No expenditure recorded" description="Your first expense will appear in the ledger." /></div>}
          </section>
        </div>
      )}
    </>
  );
}
