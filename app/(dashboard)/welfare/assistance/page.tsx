import Link from "next/link";
import { Database, HandHeart } from "lucide-react";
import { AssistanceRequestForm, AssistanceReviewForm } from "@/components/admin/operations-forms";
import { EmptyState, MoneyText, PageHeader, StatCard } from "@/components/shared/welfare-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export default async function AssistancePage({ searchParams }: { searchParams?: Promise<{ search?: string }> }) {
  const searchParamsValue = await searchParams;
  const search = (searchParamsValue?.search ?? "").trim().slice(0, 80).toLowerCase();
  const supabase = await createSupabaseServerClient();
  if (!isSupabaseConfigured() || !supabase) return <><PageHeader eyebrow="Welfare operations" title="Assistance" description="Review member requests and record welfare support." /><EmptyState icon={Database} title="Connect the welfare database" description="Configure Supabase and apply the operations migration to manage assistance cases." /></>;

  const [{ data: members, error: membersError }, { data: requests, error: requestsError }] = await Promise.all([
    supabase.from("members").select("id, membership_number, profiles!members_profile_id_fkey!inner(full_name, status)").eq("profiles.status", "active").order("membership_number"),
    supabase.from("welfare_requests").select("id, member_id, category, details, status, requested_amount, approved_amount, review_notes, created_at, members(membership_number, profiles!members_profile_id_fkey(full_name))").order("created_at", { ascending: false }).limit(100),
  ]);
  const memberOptions = (members ?? []).map((member) => {
    const profile = Array.isArray(member.profiles) ? member.profiles[0] : member.profiles;
    return { id: member.id, membershipNumber: member.membership_number, name: profile?.full_name ?? "Member" };
  });
  const pendingCount = (requests ?? []).filter((request) => request.status === "pending").length;
  const approvedCount = (requests ?? []).filter((request) => request.status === "approved").length;
  const totalApproved = (requests ?? []).reduce((sum, request) => sum + Number(request.approved_amount ?? 0), 0);
  const visibleRequests = (requests ?? []).filter((request) => {
    if (!search) return true;
    const member = Array.isArray(request.members) ? request.members[0] : request.members;
    const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles;
    return `${request.id} ${request.category} ${request.details} ${request.status} ${member?.membership_number ?? ""} ${profile?.full_name ?? ""}`.toLowerCase().includes(search);
  });

  return (
    <>
      <PageHeader eyebrow="Welfare operations" title="Assistance" description="Review member requests and record approved support with an auditable decision." />
      <section className="mb-5 grid gap-3 sm:grid-cols-3" aria-label="Assistance summary">
        <StatCard label="Pending review" value={pendingCount.toLocaleString("en-GH")} note="Cases awaiting a decision" icon={HandHeart} />
        <StatCard label="Approved" value={approvedCount.toLocaleString("en-GH")} note="Awaiting disbursement" icon={HandHeart} />
        <StatCard label="Approved total" value={<MoneyText amountMinor={totalApproved} />} note="Across current case records" icon={Database} />
      </section>
      <form action="/welfare/assistance" method="get" className="mb-4 flex flex-wrap items-center gap-2 rounded-lg bg-muted/60 p-3">
        <Input name="search" type="search" defaultValue={searchParamsValue?.search ?? ""} placeholder="Search member, case or category" className="h-9 max-w-sm" />
        <Button type="submit" size="sm" variant="secondary">Search cases</Button>
        {search && <Button asChild size="sm" variant="ghost"><Link href="/welfare/assistance">Clear</Link></Button>}
        <span className="ml-auto text-xs text-muted-foreground">{visibleRequests.length.toLocaleString("en-GH")} cases</span>
      </form>
      {membersError || requestsError ? <EmptyState icon={Database} title="Assistance records unavailable" description="Check that the operations migration has been applied and that your account has assistance permissions." /> : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)]">
          <AssistanceRequestForm members={memberOptions} />
          <section className="overflow-hidden rounded-xl bg-card shadow-[0_2px_8px_rgb(0_0_0/4%),_0_10px_28px_rgb(0_0_0/3%)]">
            <div className="border-b px-5 py-4"><h2 className="text-base font-semibold">Assistance cases</h2><p className="mt-1 text-sm text-muted-foreground">Recent requests and review status</p></div>
            {visibleRequests.length ? <div className="overflow-x-auto"><table className="w-full min-w-[840px] text-left text-sm"><thead><tr><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Case / Member</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Request</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Status</th><th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Amount</th><th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Review</th></tr></thead><tbody>
              {visibleRequests.map((request) => {
                const member = Array.isArray(request.members) ? request.members[0] : request.members;
                const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles;
                return <tr key={request.id}>
                  <td className="px-4 py-3"><p className="font-medium">{profile?.full_name ?? "Member"}</p><p className="mt-0.5 text-xs text-muted-foreground">{member?.membership_number ?? ""} · {new Date(request.created_at).toLocaleDateString("en-GH", { dateStyle: "medium" })}</p></td>
                  <td className="max-w-[240px] px-4 py-3"><Badge variant="secondary" className="mb-1 capitalize">{request.category}</Badge><p className="line-clamp-2 text-xs text-muted-foreground">{request.details}</p></td>
                  <td className="px-4 py-3"><Badge variant={request.status === "approved" || request.status === "disbursed" ? "secondary" : request.status === "declined" ? "destructive" : "outline"} className="capitalize">{request.status}</Badge></td>
                  <td className="px-4 py-3 text-right tabular-nums"><div><MoneyText amountMinor={Number(request.requested_amount)} /></div>{request.approved_amount !== null && <div className="mt-0.5 text-xs text-muted-foreground">Approved <MoneyText amountMinor={Number(request.approved_amount)} /></div>}</td>
                  <td className="px-4 py-3 text-right"><AssistanceReviewForm requestId={request.id} requestedAmount={Number(request.requested_amount)} status={request.status} /></td>
                </tr>;
              })}
            </tbody></table></div> : <div className="px-5 py-10"><EmptyState icon={HandHeart} title="No assistance cases" description="New requests will appear here for review." /></div>}
          </section>
        </div>
      )}
    </>
  );
}
