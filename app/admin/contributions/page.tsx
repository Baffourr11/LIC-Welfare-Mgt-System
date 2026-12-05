import { Database, Layers3, UsersRound } from "lucide-react";
import { CycleForm } from "@/components/admin/cycle-form";
import { ExportActions } from "@/components/shared/export-actions";
import { EmptyState, MoneyText, PageHeader, StatCard, StatusBadge } from "@/components/shared/welfare-ui";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export default async function ContributionsPage() {
  const supabase = await createSupabaseServerClient();
  if (!isSupabaseConfigured() || !supabase) return <><PageHeader eyebrow="Ledger" title="Contributions" description="Manage contribution assessments and collection schemes." /><EmptyState icon={Database} title="Connect the welfare database" description="Apply the Supabase migrations and configure the project keys before managing contributions." /></>;

  const [{ data: cycles, error: cyclesError }, { data: obligations, error: obligationsError }] = await Promise.all([
    supabase.from("contribution_cycles").select("id, label, due_date, amount, status, created_at").order("due_date", { ascending: false }),
    supabase.from("member_obligations").select("id, member_id, amount, created_at, members(membership_number, profiles!members_profile_id_fkey(full_name)), contribution_cycles(label, due_date, status)").order("created_at", { ascending: false }).limit(1000),
  ]);
  const obligationRows = obligations ?? [];
  const obligationIds = obligationRows.map((obligation) => obligation.id);
  const { data: allocations, error: allocationsError } = obligationIds.length
    ? await supabase.from("payment_allocations").select("target_id, amount").eq("target_type", "obligation").in("target_id", obligationIds)
    : { data: [] };

  if (cyclesError || obligationsError || allocationsError) {
    return <><PageHeader eyebrow="Ledger" title="Contributions" description="Manage contribution assessments and collection schemes." /><EmptyState icon={Database} title="Contribution records unavailable" description="Check the database migrations and your contribution-management permission." /></>;
  }

  const allocatedByObligation = new Map<string, number>();
  (allocations ?? []).forEach((allocation) => allocatedByObligation.set(allocation.target_id, (allocatedByObligation.get(allocation.target_id) ?? 0) + Number(allocation.amount)));
  const assessments = obligationRows.map((obligation) => {
    const member = Array.isArray(obligation.members) ? obligation.members[0] : obligation.members;
    const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles;
    const cycle = Array.isArray(obligation.contribution_cycles) ? obligation.contribution_cycles[0] : obligation.contribution_cycles;
    const expected = Number(obligation.amount);
    const paid = Math.min(expected, allocatedByObligation.get(obligation.id) ?? 0);
    return {
      id: obligation.id,
      member: profile?.full_name ?? "Member",
      membershipNumber: member?.membership_number ?? "—",
      cycle: cycle?.label ?? "Contribution cycle",
      dueDate: cycle?.due_date ?? "",
      cycleStatus: cycle?.status ?? "closed",
      expected,
      paid,
      balance: Math.max(0, expected - paid),
      status: paid >= expected ? "Paid" : paid > 0 ? "Partial" : "Unpaid",
    };
  });
  const openAssessments = assessments.filter((assessment) => assessment.cycleStatus === "open");
  const expectedTotal = openAssessments.reduce((sum, assessment) => sum + assessment.expected, 0);
  const paidTotal = openAssessments.reduce((sum, assessment) => sum + assessment.paid, 0);
  const collectionRate = expectedTotal ? Math.min(100, Math.round(paidTotal / expectedTotal * 100)) : 0;
  const openSchemes = (cycles ?? []).filter((cycle) => cycle.status === "open").length;
  const rows = assessments.map((assessment) => ({ Member: assessment.member, Membership_Number: assessment.membershipNumber, Scheme: assessment.cycle, Due_Date: assessment.dueDate, Expected_GHS: assessment.expected / 100, Paid_GHS: assessment.paid / 100, Balance_GHS: assessment.balance / 100, Status: assessment.status }));

  return (
    <>
      <PageHeader eyebrow="Ledger" title="Contributions" description="Assess member dues, monitor collection progress, and manage contribution cycles." />
      <section className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Contribution summary">
        <StatCard label="Expected this cycle" value={<MoneyText amountMinor={expectedTotal} />} note={`${openAssessments.length} open assessments`} icon={Layers3} />
        <StatCard label="Collected this cycle" value={<MoneyText amountMinor={paidTotal} />} note="Allocated to open assessments" icon={Database} />
        <Card className="px-5 py-4"><div className="flex items-center justify-between gap-3"><p className="text-xs font-medium text-muted-foreground">Collection rate</p><p className="text-sm font-semibold tabular-nums">{collectionRate}%</p></div><div className="mt-5 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${collectionRate}%` }} /></div><p className="mt-2 text-xs text-muted-foreground">Payments applied to open dues</p></Card>
        <StatCard label="Active schemes" value={openSchemes.toLocaleString("en-GH")} note="Open contribution cycles" icon={UsersRound} />
      </section>
      <Tabs defaultValue="assessments">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <TabsList><TabsTrigger value="assessments">Assessments</TabsTrigger><TabsTrigger value="schemes">Contribution schemes</TabsTrigger></TabsList>
          <Badge variant="outline">Amounts in GHS</Badge>
        </div>
        <TabsContent value="assessments">
          <Card className="overflow-hidden">
            <CardHeader className="flex-row items-center justify-between gap-4 space-y-0 px-5 py-4 sm:px-6"><div className="space-y-1"><CardTitle className="text-base">Member assessments</CardTitle><CardDescription>Expected amounts, allocated payments, and remaining balances</CardDescription></div><ExportActions filename="faith-chapel-contribution-assessments" rows={rows} printTargetId="contribution-assessments" /></CardHeader>
            <CardContent className="p-0">
              {assessments.length ? <div id="contribution-assessments" className="overflow-x-auto"><table className="w-full min-w-[880px] text-left text-sm"><thead><tr><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Member</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Scheme / period</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Due date</th><th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Expected</th><th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Paid</th><th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Balance</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Status</th></tr></thead><tbody>
                {assessments.map((assessment) => <tr key={assessment.id}><td className="px-4 py-3"><p className="font-medium">{assessment.member}</p><p className="mt-0.5 font-mono text-xs text-muted-foreground">{assessment.membershipNumber}</p></td><td className="px-4 py-3">{assessment.cycle}</td><td className="px-4 py-3 text-muted-foreground">{assessment.dueDate ? new Date(`${assessment.dueDate}T00:00:00`).toLocaleDateString("en-GH", { dateStyle: "medium" }) : "—"}</td><td className="px-4 py-3 text-right tabular-nums"><MoneyText amountMinor={assessment.expected} /></td><td className="px-4 py-3 text-right tabular-nums"><MoneyText amountMinor={assessment.paid} /></td><td className="px-4 py-3 text-right font-semibold tabular-nums"><MoneyText amountMinor={assessment.balance} /></td><td className="px-4 py-3"><Badge variant={assessment.status === "Paid" ? "secondary" : assessment.status === "Partial" ? "outline" : "destructive"}>{assessment.status}</Badge></td></tr>)}
              </tbody></table></div> : <div className="px-5 py-8"><EmptyState icon={Database} title="No assessments yet" description="Create a contribution cycle to generate dues for active members." /></div>}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="schemes">
          <div className="grid items-start gap-5 xl:grid-cols-[0.8fr_1.2fr]">
            <section><h2 className="mb-3 text-sm font-semibold">Create a scheme</h2><CycleForm /></section>
            <Card className="overflow-hidden"><CardHeader className="px-5 py-4"><CardTitle className="text-base">Contribution schemes</CardTitle><CardDescription>Each cycle creates one assessment for every active member.</CardDescription></CardHeader><CardContent className="p-0">
              {(cycles ?? []).length ? <div className="overflow-x-auto"><table className="w-full min-w-[540px] text-left text-sm"><thead><tr><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Scheme</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Due date</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Status</th><th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Amount</th></tr></thead><tbody>{(cycles ?? []).map((cycle) => <tr key={cycle.id}><td className="px-4 py-3 font-medium">{cycle.label}</td><td className="px-4 py-3 text-muted-foreground">{new Date(`${cycle.due_date}T00:00:00`).toLocaleDateString("en-GH", { dateStyle: "medium" })}</td><td className="px-4 py-3"><StatusBadge status={cycle.status} /></td><td className="px-4 py-3 text-right font-semibold tabular-nums"><MoneyText amountMinor={Number(cycle.amount)} /></td></tr>)}</tbody></table></div> : <div className="px-5 py-8"><EmptyState icon={Layers3} title="No contribution schemes" description="Create the first scheme to assess active members." /></div>}
            </CardContent></Card>
          </div>
        </TabsContent>
      </Tabs>
    </>
  );

}