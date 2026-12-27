import Link from "next/link";
import { ArrowLeftRight, Database } from "lucide-react";
import { AdminPaymentForm } from "@/components/admin/operations-forms";
import { EmptyState, MoneyText, PageHeader } from "@/components/shared/welfare-ui";
import { ExportActions } from "@/components/shared/export-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export default async function PaymentsPage({ searchParams }: { searchParams?: Promise<{ search?: string }> }) {
  const searchParamsValue = await searchParams;
  const search = (searchParamsValue?.search ?? "").trim().slice(0, 80).toLowerCase();
  const supabase = await createSupabaseServerClient();
  const [{ data: payments, error }, { data: members, error: membersError }] = supabase
    ? await Promise.all([
        supabase.from("payments").select("id, amount, method, reference, status, received_at, members!inner(membership_number, profiles!members_profile_id_fkey!inner(full_name))").order("received_at", { ascending: false }).limit(100),
        supabase.from("members").select("id, membership_number, profiles!members_profile_id_fkey!inner(full_name, status)").eq("profiles.status", "active").order("membership_number"),
      ])
    : [{ data: null, error: null }, { data: null, error: null }];
  const memberOptions = (members ?? []).map((member) => {
    const profile = Array.isArray(member.profiles) ? member.profiles[0] : member.profiles;
    return { id: member.id, membershipNumber: member.membership_number, name: profile?.full_name ?? "Member" };
  });
  const visiblePayments = (payments ?? []).filter((payment) => {
    if (!search) return true;
    const member = Array.isArray(payment.members) ? payment.members[0] : payment.members;
    const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles;
    return `${payment.reference ?? ""} ${payment.id} ${profile?.full_name ?? ""} ${member?.membership_number ?? ""}`.toLowerCase().includes(search);
  });

  return (
    <>
      <PageHeader
        eyebrow="Welfare ledger"
        title="Payments"
        description="Recent payments recorded to member accounts. Each payment is allocated to dues, advance contributions, or available credit."
      />
      {!isSupabaseConfigured() ? (
        <EmptyState
          icon={Database}
          title="Connect the welfare database"
          description="Apply the Supabase migrations and configure the project keys to load payment records."
        />
      ) : error || membersError ? (
        <EmptyState
          icon={Database}
          title="Payments could not be loaded"
          description="Check the Supabase connection, apply the operations migration, and verify payment-management access."
        />
      ) : (
        <>
          <div className="grid items-start gap-5 xl:grid-cols-[0.8fr_1.2fr]">
            <AdminPaymentForm members={memberOptions} />
            <Card className="min-w-0 overflow-hidden">
              <CardHeader className="space-y-1 px-5 py-4"><CardTitle className="text-base">Payment ledger</CardTitle><CardDescription>Search recent receipts and member transactions.</CardDescription></CardHeader>
              <CardContent className="p-0">
                <form action="/finance" method="get" className="flex flex-wrap items-center gap-2 bg-muted/50 p-3">
                  <input type="hidden" name="tab" value="payments" />
                  <Input name="search" type="search" defaultValue={searchParamsValue?.search ?? ""} placeholder="Search receipt, member or reference" className="h-9 max-w-sm" />
                  <Button type="submit" size="sm" variant="secondary">Search</Button>
                  {search && <Button asChild size="sm" variant="ghost"><Link href="/finance?tab=payments">Clear</Link></Button>}
                  <span className="ml-auto text-xs text-muted-foreground">{visiblePayments.length.toLocaleString("en-GH")} recent records</span>
                </form>
                {!visiblePayments.length ? <div className="px-5 py-8"><EmptyState icon={ArrowLeftRight} title={search ? "No matching payments" : "No payments recorded"} description={search ? "Try a different member name, membership number, or reference." : "Recorded payments will appear here after they are allocated to the ledger."} /></div> : <>
                  <ExportActions filename="faith-chapel-payments" rows={visiblePayments.map((payment) => ({ Received: new Date(payment.received_at).toLocaleDateString("en-GH"), Method: payment.method === "gateway" ? "Paystack" : payment.method, Reference: payment.reference ?? "", Status: payment.status, Amount_GHS: Number(payment.amount) / 100 }))} printTargetId="payments-table" />
                  <div id="payments-table" className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-left text-sm">
                      <thead><tr><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Member</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Received</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Method</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Reference</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Status</th><th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Amount</th></tr></thead>
                      <tbody>{visiblePayments.map((payment) => {
                        const member = Array.isArray(payment.members) ? payment.members[0] : payment.members;
                        const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles;
                        return <tr key={payment.id}><td className="px-4 py-3"><p className="font-medium">{profile?.full_name ?? "Member"}</p><p className="mt-0.5 font-mono text-xs text-muted-foreground">{member?.membership_number ?? "—"}</p></td><td className="px-4 py-3">{new Date(payment.received_at).toLocaleDateString("en-GH")}</td><td className="px-4 py-3 capitalize">{payment.method === "gateway" ? "Paystack" : payment.method.replaceAll("_", " ")}</td><td className="px-4 py-3 text-muted-foreground">{payment.reference || "—"}</td><td className="px-4 py-3"><Badge variant={payment.status === "recorded" ? "secondary" : "outline"}>{payment.status}</Badge></td><td className="px-4 py-3 text-right font-semibold tabular-nums"><MoneyText amountMinor={Number(payment.amount)} /></td></tr>;
                      })}</tbody>
                    </table>
                  </div>
                </>}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </>
  );
}
