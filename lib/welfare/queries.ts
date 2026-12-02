import { createSupabaseServerClient } from "@/lib/supabase/server";
import { demoMemberLedger, demoPayments, isDemoMode } from "@/lib/demo";

const minor = (value: number | string | null | undefined) => Number(value ?? 0);

export async function getMemberLedger() {
  if (isDemoMode()) return demoMemberLedger;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: member } = await supabase
    .from("members")
    .select("id, membership_number, joined_on")
    .eq("profile_id", user.id)
    .maybeSingle();
  if (!member) return null;

  const [profileResult, obligationsResult, advanceResult, walletResult, overdraftResult] = await Promise.all([
    supabase.from("profiles").select("full_name, phone, status").eq("id", user.id).maybeSingle(),
    supabase.from("member_obligations").select("id, amount").eq("member_id", member.id),
    supabase.from("member_advances").select("cached_balance").eq("member_id", member.id).maybeSingle(),
    supabase.from("member_wallets").select("cached_balance").eq("member_id", member.id).maybeSingle(),
    supabase.from("overdraft_facilities").select("id, cached_balance, status, authorized_limit").eq("member_id", member.id),
  ]);

  const obligations = obligationsResult.data ?? [];
  const obligationIds = obligations.map((obligation) => obligation.id);
  const { data: allocations } = obligationIds.length
    ? await supabase.from("payment_allocations").select("target_id, amount").eq("target_type", "obligation").in("target_id", obligationIds)
    : { data: [] };
  const allocatedByObligation = new Map<string, number>();
  (allocations ?? []).forEach((allocation) => {
    allocatedByObligation.set(
      allocation.target_id,
      (allocatedByObligation.get(allocation.target_id) ?? 0) + minor(allocation.amount),
    );
  });

  const totalDues = obligations.reduce((sum, obligation) => sum + minor(obligation.amount), 0);
  const outstandingDues = obligations.reduce(
    (sum, obligation) => sum + Math.max(0, minor(obligation.amount) - (allocatedByObligation.get(obligation.id) ?? 0)),
    0,
  );

  return {
    memberId: member.id,
    membershipNumber: member.membership_number,
    joinedOn: member.joined_on,
    name: profileResult.data?.full_name ?? "Member",
    status: profileResult.data?.status ?? "pending",
    totalDues,
    outstandingDues,
    availableCredit: minor(walletResult.data?.cached_balance),
    advanceContributions: minor(advanceResult.data?.cached_balance),
    overdraftBalance: (overdraftResult.data ?? []).reduce((sum, facility) => sum + minor(facility.cached_balance), 0),
    overdraftFacilities: overdraftResult.data ?? [],
  };
}

export async function getMemberPaymentHistory() {
  if (isDemoMode()) return demoPayments;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data: member } = await supabase.from("members").select("id").eq("profile_id", user.id).maybeSingle();
  if (!member) return [];
  const { data } = await supabase
    .from("payments")
    .select("id, amount, method, reference, status, received_at")
    .eq("member_id", member.id)
    .order("received_at", { ascending: false })
    .limit(30);
  return data ?? [];
}