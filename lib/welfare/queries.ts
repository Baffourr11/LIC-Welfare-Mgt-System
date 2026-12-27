import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const minor = (value: number | string | null | undefined) => Number(value ?? 0);

export async function getAdminDashboardData() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  await connection();
  const now = new Date();
  const currentMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const firstMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
  const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  const monthKeys = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(firstMonth.getUTCFullYear(), firstMonth.getUTCMonth() + index, 1));
    return {
      key: `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`,
      month: new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(date),
    };
  });

  const [contributionPermission, paymentPermission, reportPermission] = await Promise.all([
    supabase.rpc("has_permission", { uid: user.id, permission_key: "contributions.manage" }),
    supabase.rpc("has_permission", { uid: user.id, permission_key: "payments.manage" }),
    supabase.rpc("has_permission", { uid: user.id, permission_key: "reports.view" }),
  ]);
  const canViewArrears = contributionPermission.data === true || paymentPermission.data === true || reportPermission.data === true;

  const [activeMembersResult, pendingMembersResult, suspendedMembersResult, openCyclesResult, recentPaymentsResult, pendingAssistanceResult, upcomingSchedulesResult] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "suspended"),
    supabase.from("contribution_cycles").select("id", { count: "exact", head: true }).eq("status", "open"),
    supabase.from("payments").select("id, amount, method, reference, received_at, members(membership_number, profiles!members_profile_id_fkey(full_name))").eq("status", "recorded").order("received_at", { ascending: false }).limit(5),
    supabase.from("welfare_requests").select("id, category, details, requested_amount, created_at, members(membership_number, profiles!members_profile_id_fkey(full_name))").eq("status", "pending").order("created_at", { ascending: true }).limit(5),
    supabase.from("bus_schedules").select("id, destination, departure_at, buses(name)").gt("departure_at", now.toISOString()).order("departure_at", { ascending: true }).limit(5),
  ]);

  if ([activeMembersResult, pendingMembersResult, suspendedMembersResult, openCyclesResult, recentPaymentsResult, pendingAssistanceResult, upcomingSchedulesResult].some((result) => result.error)) {
    return { error: true as const };
  }

  const paymentRows: { amount: number; received_at: string }[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase
      .from("payments")
      .select("amount, received_at")
      .eq("status", "recorded")
      .gte("received_at", firstMonth.toISOString())
      .lt("received_at", nextMonth.toISOString())
      .order("received_at", { ascending: true })
      .range(offset, offset + 999);

    if (error) return { error: true as const };
    const batch = data ?? [];
    paymentRows.push(...batch.map((payment) => ({ amount: minor(payment.amount), received_at: payment.received_at })));
    if (batch.length < 1000) break;
  }

  const monthTotals = new Map(monthKeys.map(({ key }) => [key, { amount: 0, count: 0 }]));
  paymentRows.forEach((payment) => {
    const date = new Date(payment.received_at);
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
    const total = monthTotals.get(key);
    if (total) monthTotals.set(key, { amount: total.amount + payment.amount, count: total.count + 1 });
  });

  const activeMembers = activeMembersResult.count ?? 0;
  const pendingMembers = pendingMembersResult.count ?? 0;
  const suspendedMembers = suspendedMembersResult.count ?? 0;
  const currentMonthKey = `${currentMonth.getUTCFullYear()}-${String(currentMonth.getUTCMonth() + 1).padStart(2, "0")}`;
  let outstandingArrears: number | null = null;
  if (canViewArrears) {
    const obligationRows: { id: string; amount: number }[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await supabase.from("member_obligations").select("id, amount").range(offset, offset + 999);
      if (error) break;
      const batch = data ?? [];
      obligationRows.push(...batch.map((obligation) => ({ id: obligation.id, amount: minor(obligation.amount) })));
      if (batch.length < 1000) break;
    }
    const allocatedByObligation = new Map<string, number>();
    for (let offset = 0; offset < obligationRows.length; offset += 500) {
      const ids = obligationRows.slice(offset, offset + 500).map((obligation) => obligation.id);
      const { data, error } = await supabase.from("payment_allocations").select("target_id, amount").eq("target_type", "obligation").in("target_id", ids);
      if (error) {
        allocatedByObligation.clear();
        break;
      }
      (data ?? []).forEach((allocation) => allocatedByObligation.set(allocation.target_id, (allocatedByObligation.get(allocation.target_id) ?? 0) + minor(allocation.amount)));
    }
    if (obligationRows.length === 0 || allocatedByObligation.size > 0) {
      outstandingArrears = obligationRows.reduce((sum, obligation) => sum + Math.max(0, obligation.amount - (allocatedByObligation.get(obligation.id) ?? 0)), 0);
    }
  }

  let netFundThisMonth: number | null = null;
  if (reportPermission.data === true) {
    const { data: expenses, error: expensesError } = await supabase.from("welfare_expenses").select("amount").gte("created_at", currentMonth.toISOString()).lt("created_at", nextMonth.toISOString());
    if (!expensesError) {
      const expenseTotal = (expenses ?? []).reduce((sum, expense) => sum + minor(expense.amount), 0);
      netFundThisMonth = (monthTotals.get(currentMonthKey)?.amount ?? 0) - expenseTotal;
    }
  }

  return {
    error: false as const,
    activeMembers,
    pendingMembers,
    suspendedMembers,
    openCycles: openCyclesResult.count ?? 0,
    outstandingArrears,
    netFundThisMonth,
    collectedThisMonth: monthTotals.get(currentMonthKey)?.amount ?? 0,
    monthlyCollections: monthKeys.map(({ key, month }) => ({ month, amount: (monthTotals.get(key)?.amount ?? 0) / 100, count: monthTotals.get(key)?.count ?? 0 })),
    memberStatuses: [
      { name: "Active", value: activeMembers, color: "hsl(var(--primary))" },
      { name: "Pending", value: pendingMembers, color: "#d2a14e" },
      { name: "Suspended", value: suspendedMembers, color: "#c96a55" },
    ],
    recentPayments: (recentPaymentsResult.data ?? []).map((payment) => {
      const member = Array.isArray(payment.members) ? payment.members[0] : payment.members;
      const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles;
      return {
        id: payment.id,
        amount: minor(payment.amount),
        method: payment.method,
        reference: payment.reference,
        receivedAt: payment.received_at,
        memberName: profile?.full_name ?? "Member",
        membershipNumber: member?.membership_number ?? "",
      };
    }),
    pendingAssistance: (pendingAssistanceResult.data ?? []).map((request) => {
      const member = Array.isArray(request.members) ? request.members[0] : request.members;
      const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles;
      return { id: request.id, category: request.category, memberName: profile?.full_name ?? "Member", requestedAmount: minor(request.requested_amount), createdAt: request.created_at };
    }),
    upcomingSchedules: (upcomingSchedulesResult.data ?? []).map((schedule) => {
      const bus = Array.isArray(schedule.buses) ? schedule.buses[0] : schedule.buses;
      return { id: schedule.id, destination: schedule.destination, departureAt: schedule.departure_at, busName: bus?.name ?? "Bus" };
    }),
  };
}

export async function getMemberLedger() {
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

  const [profileResult, obligationsResult, advanceResult, walletResult, overdraftResult, recentPaymentsResult] = await Promise.all([
    supabase.from("profiles").select("full_name, phone, status").eq("id", user.id).maybeSingle(),
    supabase.from("member_obligations").select("id, amount, contribution_cycles(label, due_date)").eq("member_id", member.id),
    supabase.from("member_advances").select("cached_balance").eq("member_id", member.id).maybeSingle(),
    supabase.from("member_wallets").select("cached_balance").eq("member_id", member.id).maybeSingle(),
    supabase.from("overdraft_facilities").select("id, cached_balance, status, authorized_limit").eq("member_id", member.id),
    supabase.from("payments").select("id, amount, method, reference, status, received_at").eq("member_id", member.id).order("received_at", { ascending: false }).limit(5),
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
  const outstandingObligations = obligations
    .map((obligation) => {
      const cycle = Array.isArray(obligation.contribution_cycles)
        ? obligation.contribution_cycles[0]
        : obligation.contribution_cycles;
      const outstanding = Math.max(0, minor(obligation.amount) - (allocatedByObligation.get(obligation.id) ?? 0));
      return {
        id: obligation.id,
        label: cycle?.label ?? "Contribution cycle",
        dueDate: cycle?.due_date ?? "",
        outstanding,
      };
    })
    .filter((obligation) => obligation.outstanding > 0)
    .sort((first, second) => first.dueDate.localeCompare(second.dueDate))
    .slice(0, 5);

  return {
    memberId: member.id,
    membershipNumber: member.membership_number,
    joinedOn: member.joined_on,
    name: profileResult.data?.full_name ?? "Member",
    phone: profileResult.data?.phone ?? null,
    status: profileResult.data?.status ?? "pending",
    totalDues,
    outstandingDues,
    availableCredit: minor(walletResult.data?.cached_balance),
    advanceContributions: minor(advanceResult.data?.cached_balance),
    overdraftBalance: (overdraftResult.data ?? []).reduce((sum, facility) => sum + minor(facility.cached_balance), 0),
    overdraftFacilities: overdraftResult.data ?? [],
    outstandingObligations,
    recentPayments: recentPaymentsResult.data ?? [],
  };
}

export async function getMemberActivity() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: member } = await supabase.from("members").select("id").eq("profile_id", user.id).maybeSingle();
  if (!member) return [];

  const [paymentsResult, requestsResult, bookingsResult] = await Promise.all([
    supabase.from("payments").select("id, amount, method, status, received_at").eq("member_id", member.id).order("received_at", { ascending: false }).limit(5),
    supabase.from("welfare_requests").select("id, category, status, created_at").eq("member_id", member.id).order("created_at", { ascending: false }).limit(5),
    supabase.from("bus_bookings").select("id, seats, status, created_at, schedule:bus_schedules(destination)").eq("member_id", member.id).order("created_at", { ascending: false }).limit(5),
  ]);

  const paymentEvents = (paymentsResult.data ?? []).map((payment) => ({
    id: `payment-${payment.id}`,
    kind: "payment" as const,
    title: "Payment",
    detail: payment.status === "recorded" ? payment.method.replaceAll("_", " ") : `Payment ${payment.status}`,
    happenedAt: payment.received_at,
    href: "/my-finance?tab=payments",
    amountMinor: minor(payment.amount),
  }));
  const requestEvents = (requestsResult.data ?? []).map((request) => ({
    id: `request-${request.id}`,
    kind: "request" as const,
    title: request.category || "Welfare request",
    detail: `Request ${request.status}`,
    happenedAt: request.created_at,
    href: "/account",
  }));
  const bookingEvents = (bookingsResult.data ?? []).map((booking) => {
    const schedule = Array.isArray(booking.schedule) ? booking.schedule[0] : booking.schedule;
    return {
      id: `booking-${booking.id}`,
      kind: "booking" as const,
      title: schedule?.destination ?? "Transport booking",
      detail: `${booking.seats} ${booking.seats === 1 ? "seat" : "seats"} · ${booking.status}`,
      happenedAt: booking.created_at,
      href: "/bookings",
    };
  });

  return [...paymentEvents, ...requestEvents, ...bookingEvents]
    .sort((first, second) => Date.parse(second.happenedAt) - Date.parse(first.happenedAt))
    .slice(0, 8);
}

export async function getMemberPaymentHistory() {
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
