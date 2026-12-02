import { Database } from "lucide-react";
import { CycleForm } from "@/components/admin/cycle-form";
import { EmptyState, MoneyText, PageHeader, StatusBadge } from "@/components/shared/welfare-ui";
import { ExportActions } from "@/components/shared/export-actions";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { demoCycles, isDemoMode } from "@/lib/demo";

export default async function ContributionsPage() {
  const demo = isDemoMode();
  const supabase = await createSupabaseServerClient();
  const { data: cycles } = demo
    ? { data: demoCycles }
    : supabase
      ? await supabase.from("contribution_cycles").select("id, label, due_date, amount, status").order("due_date", { ascending: false })
      : { data: null };

  return (
    <>
      <PageHeader eyebrow="Welfare ledger" title="Contribution cycles" description="Each cycle uses one flat amount and creates one obligation per active member. Existing cycles retain their original amount." />
      {(isSupabaseConfigured() || demo) && <section className="mb-8"><h2 className="mb-3 text-base font-semibold">Create a cycle</h2><CycleForm /></section>}
      {!cycles?.length ? <EmptyState icon={Database} title={isSupabaseConfigured() ? "No contribution cycles yet" : "Connect the welfare database"} description={isSupabaseConfigured() ? "Create the first cycle to generate obligations for active members." : "Apply the Supabase migration and configure the project keys before creating cycles."} /> : (
        <>
          <ExportActions filename="faith-chapel-contribution-cycles" rows={cycles.map((cycle) => ({ Cycle: cycle.label, Due_Date: cycle.due_date, Status: cycle.status, Flat_Amount_GHS: Number(cycle.amount) / 100 }))} printTargetId="contribution-cycles-table" />
          <div id="contribution-cycles-table" className="overflow-x-auto border border-[var(--line)] bg-white"><table className="w-full min-w-[580px] text-left text-sm"><thead className="bg-[#f7f9f6] text-xs uppercase text-[var(--muted)]"><tr><th className="px-4 py-3">Cycle</th><th className="px-4 py-3">Due date</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Flat amount</th></tr></thead><tbody className="divide-y divide-[var(--line)]">{cycles.map((cycle) => <tr key={cycle.id}><td className="px-4 py-3 font-medium">{cycle.label}</td><td className="px-4 py-3">{new Date(`${cycle.due_date}T00:00:00`).toLocaleDateString("en-GH")}</td><td className="px-4 py-3"><StatusBadge status={cycle.status} /></td><td className="px-4 py-3 text-right font-semibold"><MoneyText amountMinor={Number(cycle.amount)} /></td></tr>)}</tbody></table></div>
        </>
      )}
    </>
  );
}