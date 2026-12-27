import { Database, WalletCards } from "lucide-react";
import { GivingFundForm, GivingRecordForm } from "@/components/church/church-life-forms";
import { EmptyState, MoneyText } from "@/components/shared/welfare-ui";
import { Card } from "@/components/ui/card";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export async function FinanceGivingPanel() {
  const supabase = await createSupabaseServerClient();
  if (!isSupabaseConfigured() || !supabase) return <EmptyState icon={Database} title="Giving records unavailable" description="Connect the church database to manage offerings and donations." />;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return <EmptyState icon={Database} title="Sign in to continue" description="An authorized giving account is required." />;
  const { data: allowed } = await supabase.rpc("has_permission", { uid: user.id, permission_key: "giving.manage" });
  if (allowed !== true) return <EmptyState icon={WalletCards} title="Giving access required" description="Ask an administrator for the giving-management permission." />;

  const [fundsResult, giftsResult, pledgesResult, membersResult] = await Promise.all([
    supabase.from("giving_funds").select("id, name, active").order("name"),
    supabase.from("giving_records").select("id, member_id, fund_id, amount, method, reference, received_at").order("received_at", { ascending: false }).limit(100),
    supabase.from("giving_pledges").select("id, member_id, fund_id, amount, frequency, status, created_at").order("created_at", { ascending: false }).limit(100),
    supabase.rpc("church_staff_member_directory"),
  ]);
  if (fundsResult.error || giftsResult.error || pledgesResult.error || membersResult.error) return <EmptyState icon={Database} title="Giving records could not be loaded" description="Check the church-life migration and giving-management access." />;

  const members = (membersResult.data ?? []) as { member_id: string; full_name: string; membership_number: string }[];
  const memberNames = new Map(members.map((member) => [member.member_id, `${member.full_name} · ${member.membership_number}`]));
  const funds = fundsResult.data ?? [];
  const fundNames = new Map(funds.map((fund) => [fund.id, fund.name]));
  const activeFunds = funds.filter((fund) => fund.active).map((fund) => ({ id: fund.id, label: fund.name }));
  const memberOptions = members.map((member) => ({ id: member.member_id, label: `${member.full_name} · ${member.membership_number}` }));

  return <div className="space-y-5">
    <section className="rounded-lg border bg-card p-5"><h2 className="mb-3 text-sm font-semibold">Offering and donation funds</h2><GivingFundForm /></section>
    {activeFunds.length > 0 && memberOptions.length > 0 && <section className="rounded-lg border bg-card p-5"><h2 className="mb-3 text-sm font-semibold">Record an offering or donation</h2><GivingRecordForm members={memberOptions} funds={activeFunds} /></section>}
    <div className="grid gap-5 xl:grid-cols-2">
      <Card className="divide-y overflow-hidden"><h2 className="px-4 py-3 text-sm font-semibold">Recent offerings and donations</h2>{giftsResult.data?.length ? giftsResult.data.map((gift) => <div key={gift.id} className="flex items-center justify-between gap-3 px-4 py-3"><div><p className="text-sm font-medium">{memberNames.get(gift.member_id) ?? "Member"} · {fundNames.get(gift.fund_id) ?? "Fund"}</p><p className="text-xs capitalize text-muted-foreground">{gift.method.replaceAll("_", " ")} · {new Date(gift.received_at).toLocaleDateString("en-GH")}{gift.reference ? ` · ${gift.reference}` : ""}</p></div><MoneyText amountMinor={Number(gift.amount)} className="shrink-0 text-sm font-semibold" /></div>) : <p className="px-4 py-6 text-sm text-muted-foreground">No gifts have been recorded yet.</p>}</Card>
      <Card className="divide-y overflow-hidden"><h2 className="px-4 py-3 text-sm font-semibold">Member pledges</h2>{pledgesResult.data?.length ? pledgesResult.data.map((pledge) => <div key={pledge.id} className="flex items-center justify-between gap-3 px-4 py-3"><div><p className="text-sm font-medium">{memberNames.get(pledge.member_id) ?? "Member"} · {fundNames.get(pledge.fund_id) ?? "Fund"}</p><p className="text-xs capitalize text-muted-foreground">{pledge.frequency} · {pledge.status}</p></div><MoneyText amountMinor={Number(pledge.amount)} className="shrink-0 text-sm font-semibold" /></div>) : <p className="px-4 py-6 text-sm text-muted-foreground">No member pledges yet.</p>}</Card>
    </div>
  </div>;
}
