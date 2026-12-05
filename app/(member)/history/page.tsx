import { Database } from "lucide-react";
import { EmptyState, MoneyText, PageHeader, StatusBadge } from "@/components/shared/welfare-ui";
import { getMemberPaymentHistory } from "@/lib/welfare/queries";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export default async function MemberHistoryPage({
  searchParams,
}: {
  searchParams?: Promise<{ payment?: string }>;
}) {
  const payments = await getMemberPaymentHistory();
  const { payment } = (await searchParams) ?? {};
  if (!isSupabaseConfigured()) return <EmptyState icon={Database} title="Payment history unavailable" description="Connect Supabase to view your recorded payments." />;
  return (
    <>
      <PageHeader eyebrow="Member services" title="Payment history" description="Recorded payments from your welfare ledger." />
      {payment === "success" && <p role="status" className="mb-4 rounded-md bg-[var(--mint)] px-3 py-2 text-sm text-[var(--green-dark)]">Paystack confirmed your payment and it has been added to your ledger.</p>}
      {!payments.length ? <EmptyState icon={Database} title="No payments recorded" description="Payments you record will appear here." /> : (
        <div className="overflow-x-auto border border-[var(--line)] bg-white">
          <table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-[#f7f9f6] text-xs uppercase text-muted-foreground"><tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Method</th><th className="px-4 py-3">Reference</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Amount</th></tr></thead>
            <tbody className="divide-y divide-[var(--line)]">{payments.map((payment) => <tr key={payment.id}><td className="px-4 py-3">{new Date(payment.received_at).toLocaleDateString("en-GH")}</td><td className="px-4 py-3 capitalize">{payment.method === "gateway" ? "Paystack" : payment.method.replaceAll("_", " ")}</td><td className="px-4 py-3">{payment.reference || "—"}</td><td className="px-4 py-3"><StatusBadge status={payment.status === "recorded" ? "active" : "closed"} /></td><td className="px-4 py-3 text-right font-semibold"><MoneyText amountMinor={Number(payment.amount)} /></td></tr>)}</tbody>
          </table>
        </div>
      )}
    </>
  );
}