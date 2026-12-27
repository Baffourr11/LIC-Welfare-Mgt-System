import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type SearchResult = { kind: string; label: string; detail: string; href: string };

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim().slice(0, 80) ?? "";
  if (query.length < 2) return NextResponse.json({ results: [] satisfies SearchResult[] });

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ results: [] satisfies SearchResult[] }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const permissions = ["members.manage", "payments.manage", "assistance.manage"];
  const checks = await Promise.all(permissions.map((permission_key) =>
    supabase.rpc("has_permission", { uid: user.id, permission_key }),
  ));
  const [canManageMembers, canManagePayments, canManageAssistance] = checks.map(({ data }) => data === true);
  const pattern = `%${query.replaceAll("%", "\\%").replaceAll("_", "\\_")}%`;
  const results: SearchResult[] = [];

  if (canManageMembers) {
    const [membershipMatches, nameMatches, phoneMatches] = await Promise.all([
      supabase.from("members").select("id, profile_id, membership_number").ilike("membership_number", pattern).limit(5),
      supabase.from("profiles").select("id, full_name, phone").ilike("full_name", pattern).limit(5),
      supabase.from("profiles").select("id, full_name, phone").ilike("phone", pattern).limit(5),
    ]);
    const profiles = new Map<string, { full_name: string; phone: string | null }>();
    [...(nameMatches.data ?? []), ...(phoneMatches.data ?? [])].forEach((profile) => profiles.set(profile.id, { full_name: profile.full_name, phone: profile.phone }));
    const memberIds = new Set((membershipMatches.data ?? []).map((member) => member.id));
    const membersByProfile = profiles.size
      ? await supabase.from("members").select("id, profile_id, membership_number").in("profile_id", [...profiles.keys()]).limit(5)
      : { data: [] };
    const members = new Map<string, { id: string; profile_id: string; membership_number: string }>();
    [...(membershipMatches.data ?? []), ...(membersByProfile.data ?? [])].forEach((member) => members.set(member.id, member));
    for (const member of members.values()) {
      const profile = profiles.get(member.profile_id);
      if (memberIds.has(member.id) || profile) {
        const label = profile?.full_name ?? member.membership_number;
        results.push({
          kind: "Member",
          label,
          detail: [member.membership_number, profile?.phone].filter(Boolean).join(" · "),
          href: `/members?search=${encodeURIComponent(profile?.full_name ?? member.membership_number)}`,
        });
      }
    }
  }

  if (canManagePayments) {
    const isId = /^[0-9a-f-]{36}$/i.test(query);
    const paymentQuery = supabase.from("payments").select("id, reference, amount, received_at, members(membership_number, profiles!members_profile_id_fkey(full_name))").eq("status", "recorded");
    const { data: payments } = await (isId ? paymentQuery.eq("id", query) : paymentQuery.ilike("reference", pattern)).order("received_at", { ascending: false }).limit(5);
    (payments ?? []).forEach((payment) => {
      const member = Array.isArray(payment.members) ? payment.members[0] : payment.members;
      const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles;
      results.push({
        kind: "Payment",
        label: payment.reference || `Receipt ${payment.id.slice(0, 8).toUpperCase()}`,
        detail: `${profile?.full_name ?? "Member"} · ${new Intl.NumberFormat("en-GH", { style: "currency", currency: "GHS" }).format(Number(payment.amount) / 100)}`,
        href: `/finance?tab=payments&search=${encodeURIComponent(payment.reference ?? payment.id)}`,
      });
    });
  }

  if (canManageAssistance) {
    const { data: cases } = await supabase.from("welfare_requests").select("id, category, details, status").ilike("details", pattern).order("created_at", { ascending: false }).limit(5);
    (cases ?? []).forEach((caseRecord) => results.push({
      kind: "Assistance case",
      label: `${caseRecord.category} · ${caseRecord.id.slice(0, 8).toUpperCase()}`,
      detail: `${caseRecord.status} · ${caseRecord.details.slice(0, 72)}`,
      href: `/welfare/assistance?search=${encodeURIComponent(caseRecord.details.slice(0, 80))}`,
    }));
  }

  return NextResponse.json({ results: results.slice(0, 12) });
}
