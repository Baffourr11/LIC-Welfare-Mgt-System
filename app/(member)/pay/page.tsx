import { Database } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/shared/welfare-ui";
import { PaymentForm } from "@/components/member/payment-form";
import { getMemberLedger } from "@/lib/welfare/queries";

export default async function MemberPayPage() {
  const account = await getMemberLedger();
  if (!account) return <EmptyState icon={Database} title="Payments unavailable" description="Sign in with an active member account after Supabase is configured to record a payment." />;
  return <><PageHeader eyebrow="Member services" title="Record a payment" description="Dues are covered oldest first. Choose separately whether any remainder becomes future advance or available credit." /><PaymentForm account={account} /></>;
}