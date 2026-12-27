import { CircleHelp, Database } from "lucide-react";
import { ExportActions } from "@/components/shared/export-actions";
import { EmptyState, MoneyText, PageHeader } from "@/components/shared/welfare-ui";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export default async function OutstandingPage() {
  const supabase = await createSupabaseServerClient();
  if (!isSupabaseConfigured() || !supabase) return <><PageHeader eyebrow="Ledger" title="Outstanding" description="Monitor arrears and help members settle uncovered obligations." /><EmptyState icon={Database} title="Connect the welfare database" description="Apply the Supabase migrations and configure project keys to load arrears." /></>;

  const { data: obligations, error } = await supabase.from("member_obligations").select("id, amount, created_at, member_id, members(membership_number, profiles!members_profile_id_fkey(full_name, phone)), contribution_cycles(label, due_date)").order("created_at", { ascending: true });
  const ids = (obligations ?? []).map((obligation) => obligation.id);
  const { data: allocations } = ids.length ? await supabase.from("payment_allocations").select("target_id, amount").eq("target_type", "obligation").in("target_id", ids) : { data: [] };
  const allocatedByObligation = new Map<string, number>();
  (allocations ?? []).forEach((allocation) => allocatedByObligation.set(allocation.target_id, (allocatedByObligation.get(allocation.target_id) ?? 0) + Number(allocation.amount)));
  const outstanding = (obligations ?? []).map((obligation) => {
    const member = Array.isArray(obligation.members) ? obligation.members[0] : obligation.members;
    const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles;
    const cycle = Array.isArray(obligation.contribution_cycles) ? obligation.contribution_cycles[0] : obligation.contribution_cycles;
    const outstandingMinor = Math.max(0, Number(obligation.amount) - (allocatedByObligation.get(obligation.id) ?? 0));
    return { ...obligation, id: obligation.id, memberId: obligation.member_id, memberName: profile?.full_name ?? "Member", phone: profile?.phone ?? "", membershipNumber: member?.membership_number ?? "", cycle: cycle?.label ?? "Contribution cycle", dueDate: cycle?.due_date ?? "", outstandingMinor };
  }).filter((row) => row.outstandingMinor > 0);

  return <><PageHeader eyebrow="Welfare ledger" title="Outstanding dues" description="Amounts shown here are obligations not yet covered by allocations." />{error ? <EmptyState icon={Database} title="Outstanding dues could not be loaded" description="Check the Supabase connection and reporting permission." /> : !outstanding.length ? <EmptyState icon={CircleHelp} title="No outstanding dues" description="There are no uncovered obligations in the live ledger." /> : <><ExportActions filename="faith-chapel-outstanding-dues" rows={outstanding.map((obligation) => { const member = Array.isArray(obligation.members) ? obligation.members[0] : obligation.members; const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles; const cycle = Array.isArray(obligation.contribution_cycles) ? obligation.contribution_cycles[0] : obligation.contribution_cycles; return { Member: profile?.full_name ?? "Member", Membership_Number: member?.membership_number ?? "", Cycle: cycle?.label ?? "", Due_Date: cycle?.due_date ?? "", Outstanding_GHS: obligation.outstandingMinor / 100 }; })} printTargetId="outstanding-table" /><div id="outstanding-table" className="overflow-x-auto border border-[var(--line)] bg-white"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-[#f7f9f6] text-xs uppercase text-muted-foreground"><tr><th className="px-4 py-3">Member</th><th className="px-4 py-3">Cycle</th><th className="px-4 py-3">Due date</th><th className="px-4 py-3 text-right">Outstanding</th></tr></thead><tbody className="divide-y divide-[var(--line)]">{outstanding.map((obligation) => { const member = Array.isArray(obligation.members) ? obligation.members[0] : obligation.members; const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles; const cycle = Array.isArray(obligation.contribution_cycles) ? obligation.contribution_cycles[0] : obligation.contribution_cycles; return <tr key={obligation.id}><td className="px-4 py-3"><p className="font-medium">{profile?.full_name ?? "Member"}</p><p className="font-mono text-xs text-muted-foreground">{member?.membership_number ?? "—"}</p></td><td className="px-4 py-3">{cycle?.label ?? "Contribution cycle"}</td><td className="px-4 py-3">{cycle?.due_date ? new Date(`${cycle.due_date}T00:00:00`).toLocaleDateString("en-GH") : "—"}</td><td className="px-4 py-3 text-right font-semibold"><MoneyText amountMinor={obligation.outstandingMinor} /></td></tr>; })}</tbody></table></div></>}
  </>;
}
