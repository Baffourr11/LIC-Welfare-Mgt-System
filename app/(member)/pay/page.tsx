import { Database } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/shared/welfare-ui";
import { PaymentForm } from "@/components/member/payment-form";
import { getMemberLedger } from "@/lib/welfare/queries";

export default async function MemberPayPage({
  searchParams,
}: {
  searchParams?: Promise<{ payment?: string }>;
}) {
  const account = await getMemberLedger();
  if (!account) return <EmptyState icon={Database} title="Payments unavailable" description="Sign in with an active member account after Supabase is configured to record a payment." />;
  const { payment } = (await searchParams) ?? {};
  return <><PageHeader eyebrow="Member services" title="Make a payment" description="Pay your welfare dues securely with Paystack. Payments are allocated to the oldest outstanding dues first." /><PaymentForm account={account} paymentStatus={payment} /></>;
}