import { Database } from "lucide-react";
import { EmptyState, MoneyText, PageHeader, StatusBadge } from "@/components/shared/welfare-ui";
import { ExportActions } from "@/components/shared/export-actions";
import { getMemberPaymentHistory } from "@/lib/welfare/queries";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/demo";

export default async function MemberHistoryPage() {
  const payments = await getMemberPaymentHistory();
  if (!isSupabaseConfigured() && !isDemoMode()) return <EmptyState icon={Database} title="Payment history unavailable" description="Connect Supabase to view your recorded payments." />;
  return (
    <>
      <PageHeader eyebrow="Member services" title="Payment history" description="Recorded payments from your welfare ledger." />
      {!payments.length ? <EmptyState icon={Database} title="No payments recorded" description="Payments you record will appear here." /> : (
        <>
          <ExportActions filename="faith-chapel-payment-history" rows={payments.map((payment) => ({ Date: new Date(payment.received_at).toLocaleDateString("en-GH"), Method: payment.method, Reference: payment.reference ?? "", Status: payment.status, Amount_GHS: Number(payment.amount) / 100 }))} printTargetId="member-payment-history" />
          <div id="member-payment-history" className="overflow-x-auto border border-[var(--line)] bg-white">
            <table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-[#f7f9f6] text-xs uppercase text-[var(--muted)]"><tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Method</th><th className="px-4 py-3">Reference</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Amount</th></tr></thead>
              <tbody className="divide-y divide-[var(--line)]">{payments.map((payment) => <tr key={payment.id}><td className="px-4 py-3">{new Date(payment.received_at).toLocaleDateString("en-GH")}</td><td className="px-4 py-3 capitalize">{payment.method.replaceAll("_", " ")}</td><td className="px-4 py-3">{payment.reference || "—"}</td><td className="px-4 py-3"><StatusBadge status={payment.status === "recorded" ? "active" : "closed"} /></td><td className="px-4 py-3 text-right font-semibold"><MoneyText amountMinor={Number(payment.amount)} /></td></tr>)}</tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}