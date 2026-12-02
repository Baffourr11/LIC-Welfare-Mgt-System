import { ArrowLeftRight, Database } from "lucide-react";
import { EmptyState, MoneyText, PageHeader } from "@/components/shared/welfare-ui";
import { Badge } from "@/components/ui/badge";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { demoAdminPayments, isDemoMode } from "@/lib/demo";
import { ExportActions } from "@/components/shared/export-actions";

export default async function PaymentsPage() {
  const demo = isDemoMode();
  const supabase = await createSupabaseServerClient();
  const { data: payments, error } = supabase
    ? await supabase
        .from("payments")
        .select("id, amount, method, reference, status, received_at, members!inner(membership_number, profiles!inner(full_name))")
        .order("received_at", { ascending: false })
        .limit(100)
    : { data: null, error: null };

  const demoPayments = demo ? demoAdminPayments : null;
  const effectivePayments = demo ? demoPayments : payments;

  return (
    <>
      <PageHeader
        eyebrow="Welfare ledger"
        title="Payments"
        description="Recent payments recorded to member accounts. Each payment is allocated to dues, advance contributions, or available credit."
      />
      {!isSupabaseConfigured() && !demo ? (
        <EmptyState
          icon={Database}
          title="Connect the welfare database"
          description="Apply the Supabase migrations and configure the project keys to load payment records."
        />
      ) : error ? (
        <EmptyState
          icon={Database}
          title="Payments could not be loaded"
          description="Check the Supabase connection and payment-management permission."
        />
      ) : !effectivePayments?.length ? (
        <EmptyState
          icon={ArrowLeftRight}
          title="No payments recorded"
          description="Recorded payments will appear here after they are allocated to the ledger."
        />
      ) : (
        <>
          <ExportActions filename="faith-chapel-payments" rows={effectivePayments.map((payment) => ({ Received: new Date(payment.received_at).toLocaleDateString("en-GH"), Method: payment.method, Reference: payment.reference ?? "", Status: payment.status, Amount_GHS: Number(payment.amount) / 100 }))} printTargetId="payments-table" />
          <div id="payments-table" className="overflow-x-auto border border-[var(--line)] bg-white">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#f7f9f6] text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Received</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {effectivePayments.map((payment) => {
                  const member = Array.isArray(payment.members) ? payment.members[0] : payment.members;
                  const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles;
                  return (
                    <tr key={payment.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium">{profile?.full_name ?? "Member"}</p>
                        <p className="mt-0.5 font-mono text-xs text-[var(--muted)]">{member?.membership_number ?? "—"}</p>
                      </td>
                      <td className="px-4 py-3">{new Date(payment.received_at).toLocaleDateString("en-GH")}</td>
                      <td className="px-4 py-3 capitalize">{payment.method.replaceAll("_", " ")}</td>
                      <td className="px-4 py-3 text-[var(--muted)]">{payment.reference || "—"}</td>
                      <td className="px-4 py-3">
                        <Badge className={payment.status === "recorded" ? "bg-[var(--mint)] text-[var(--green-dark)]" : "bg-[#edf0ed] text-[#58645c]"}>
                          {payment.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold"><MoneyText amountMinor={Number(payment.amount)} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}