import Link from "next/link";
import { AlertCircle, CircleHelp, Database, UsersRound } from "lucide-react";
import { ExportActions } from "@/components/shared/export-actions";
import { EmptyState, MoneyText, PageHeader, StatCard } from "@/components/shared/welfare-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

const dayMs = 24 * 60 * 60 * 1000;

export default async function OutstandingPage({ searchParams }: { searchParams?: Promise<{ search?: string; aging?: string }> }) {
	const params = await searchParams;
	const search = (params?.search ?? "").trim().slice(0, 80).toLowerCase();
	const aging = params?.aging ?? "all";
	const supabase = await createSupabaseServerClient();
	if (!isSupabaseConfigured() || !supabase) return <><PageHeader eyebrow="Ledger" title="Outstanding" description="Monitor arrears and help members settle uncovered obligations." /><EmptyState icon={Database} title="Connect the welfare database" description="Apply the Supabase migrations and configure project keys to load arrears." /></>;

	const { data: obligations, error } = await supabase.from("member_obligations").select("id, amount, member_id, members(membership_number, profiles!members_profile_id_fkey(full_name, phone)), contribution_cycles(label, due_date)").order("created_at", { ascending: true }).limit(2000);
	const ids = (obligations ?? []).map((obligation) => obligation.id);
	const { data: allocations, error: allocationError } = ids.length ? await supabase.from("payment_allocations").select("target_id, amount").eq("target_type", "obligation").in("target_id", ids) : { data: [], error: null };
	const allocatedByObligation = new Map<string, number>();
	(allocations ?? []).forEach((allocation) => allocatedByObligation.set(allocation.target_id, (allocatedByObligation.get(allocation.target_id) ?? 0) + Number(allocation.amount)));
	const today = new Date();
	const outstanding = (obligations ?? []).map((obligation) => {
		const member = Array.isArray(obligation.members) ? obligation.members[0] : obligation.members;
		const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles;
		const cycle = Array.isArray(obligation.contribution_cycles) ? obligation.contribution_cycles[0] : obligation.contribution_cycles;
		const dueDate = cycle?.due_date ?? "";
		const daysOverdue = dueDate ? Math.max(0, Math.floor((today.getTime() - new Date(`${dueDate}T00:00:00`).getTime()) / dayMs)) : 0;
		return { id: obligation.id, memberId: obligation.member_id, memberName: profile?.full_name ?? "Member", phone: profile?.phone ?? "", membershipNumber: member?.membership_number ?? "", cycle: cycle?.label ?? "Contribution cycle", dueDate, daysOverdue, outstandingMinor: Math.max(0, Number(obligation.amount) - (allocatedByObligation.get(obligation.id) ?? 0)) };
	}).filter((row) => row.outstandingMinor > 0);
	const totalOutstanding = outstanding.reduce((sum, row) => sum + row.outstandingMinor, 0);
	const membersInArrears = new Set(outstanding.map((row) => row.memberId)).size;
	const overdue30to60 = outstanding.filter((row) => row.daysOverdue >= 30 && row.daysOverdue < 60).reduce((sum, row) => sum + row.outstandingMinor, 0);
	const overdue90 = outstanding.filter((row) => row.daysOverdue >= 90).reduce((sum, row) => sum + row.outstandingMinor, 0);
	const filtered = outstanding.filter((row) => {
		const textMatch = !search || `${row.memberName} ${row.phone} ${row.membershipNumber} ${row.cycle}`.toLowerCase().includes(search);
		const ageMatch = aging === "1-30" ? row.daysOverdue >= 1 && row.daysOverdue <= 30
			: aging === "31-60" ? row.daysOverdue >= 31 && row.daysOverdue <= 60
				: aging === "61-90" ? row.daysOverdue >= 61 && row.daysOverdue < 90
					: aging === "90+" ? row.daysOverdue >= 90 : true;
		return textMatch && ageMatch;
	}).sort((first, second) => second.outstandingMinor - first.outstandingMinor);

	return (
		<>
			<PageHeader eyebrow="Ledger" title="Outstanding" description="Monitor arrears by member and due date. Balances reflect uncovered contribution obligations." />
			<section className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
				<StatCard label="Total arrears" value={<MoneyText amountMinor={totalOutstanding} />} note="Open obligation balance" icon={AlertCircle} />
				<StatCard label="Members in arrears" value={membersInArrears.toLocaleString("en-GH")} note="Distinct member accounts" icon={UsersRound} />
				<StatCard label="30–60 days overdue" value={<MoneyText amountMinor={overdue30to60} />} note="Aging balance" icon={AlertCircle} />
				<StatCard label="90+ days overdue" value={<MoneyText amountMinor={overdue90} />} note="Aging balance" icon={AlertCircle} />
			</section>
			{error || allocationError ? <EmptyState icon={Database} title="Arrears unavailable" description="Check the contribution/report permission and apply the latest database migration." /> : <>
				<form action="/ledger/outstanding" method="get" className="mb-4 flex flex-wrap items-center gap-2 rounded-lg bg-muted/60 p-3">
					<Input name="search" type="search" defaultValue={params?.search ?? ""} placeholder="Search member, phone or scheme" className="h-9 max-w-sm" />
					<select name="aging" defaultValue={aging} aria-label="Filter by overdue age"><option value="all">All aging</option><option value="1-30">1–30 days</option><option value="31-60">31–60 days</option><option value="61-90">61–90 days</option><option value="90+">90+ days</option></select>
					<Button type="submit" size="sm" variant="secondary">Apply filters</Button>
					{(search || aging !== "all") && <Button asChild size="sm" variant="ghost"><Link href="/finance?tab=outstanding">Clear</Link></Button>}
					<span className="ml-auto text-xs text-muted-foreground">{filtered.length.toLocaleString("en-GH")} obligations</span>
				</form>
				{filtered.length ? <>
					<ExportActions filename="faith-chapel-outstanding-dues" rows={filtered.map((row) => ({ Member: row.memberName, Phone: row.phone, Membership_Number: row.membershipNumber, Cycle: row.cycle, Due_Date: row.dueDate, Days_Overdue: row.daysOverdue, Outstanding_GHS: row.outstandingMinor / 100 }))} printTargetId="outstanding-table" />
					  <div id="outstanding-table" className="overflow-x-auto rounded-xl bg-card shadow-[0_2px_8px_rgb(0_0_0/4%),_0_10px_28px_rgb(0_0_0/3%)]"><table className="w-full min-w-[860px] text-left text-sm"><thead><tr><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Member</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Scheme</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Due date</th><th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Overdue</th><th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Amount owed</th><th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Actions</th></tr></thead><tbody>
						{filtered.map((row) => <tr key={row.id}><td className="px-4 py-3"><p className="font-medium">{row.memberName}</p><p className="mt-0.5 text-xs text-muted-foreground">{row.membershipNumber}{row.phone ? ` · ${row.phone}` : ""}</p></td><td className="px-4 py-3">{row.cycle}</td><td className="px-4 py-3 text-muted-foreground">{row.dueDate ? new Date(`${row.dueDate}T00:00:00`).toLocaleDateString("en-GH", { dateStyle: "medium" }) : "—"}</td><td className="px-4 py-3 text-right tabular-nums"><Badge variant={row.daysOverdue >= 90 ? "destructive" : "outline"}>{row.daysOverdue} days</Badge></td><td className="px-4 py-3 text-right font-semibold tabular-nums"><MoneyText amountMinor={row.outstandingMinor} /></td><td className="px-4 py-3 text-right"><Button asChild size="sm" variant="outline"><Link href={`/finance?tab=payments&search=${encodeURIComponent(row.membershipNumber)}`}>Settle</Link></Button></td></tr>)}
					</tbody></table></div>
				</> : <EmptyState icon={CircleHelp} title="No outstanding dues" description="No uncovered obligations match the selected filters." />}
			</>}
		</>
	);
}
