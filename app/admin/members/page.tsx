import Link from "next/link";
import { Database, UsersRound } from "lucide-react";
import { EmptyState, PageHeader, StatusBadge } from "@/components/shared/welfare-ui";
import { ExportActions } from "@/components/shared/export-actions";
import { MemberDetailsDialog } from "@/components/admin/member-details-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MemberCreateForm } from "@/components/admin/member-create-form";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export default async function MembersPage({ searchParams }: { searchParams?: Promise<{ search?: string; status?: string }> }) {
  const params = await searchParams;
  const search = (params?.search ?? "").trim().slice(0, 80);
  const statusFilter = ["active", "pending", "suspended"].includes(params?.status ?? "") ? params?.status : "all";
  const supabase = await createSupabaseServerClient();
  const { data: members, error } = supabase
    ? await supabase
        .from("members")
        .select("id, membership_number, joined_on, profiles!members_profile_id_fkey!inner(full_name, phone, status)")
        .order("created_at", { ascending: false })
    : { data: null, error: null };
  const visibleMembers = (members ?? []).filter((member) => {
    const profile = Array.isArray(member.profiles) ? member.profiles[0] : member.profiles;
    const searchText = `${profile?.full_name ?? ""} ${profile?.phone ?? ""} ${member.membership_number}`.toLowerCase();
    const matchesSearch = !search || searchText.includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || profile?.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <>
      <PageHeader
        eyebrow="Welfare administration"
        title="Members"
        description="View membership details and manage member accounts."
      />
      {!isSupabaseConfigured() ? (
        <EmptyState
          icon={Database}
          title="Connect the welfare database"
          description="Apply the Supabase migrations and configure the project keys to load member records."
        />
      ) : error ? (
        <EmptyState
          icon={Database}
          title="Members could not be loaded"
          description="Check the Supabase connection and member-management permission."
        />
      ) : (
        <>
          <MemberCreateForm />
          <form action="/members" method="get" className="mb-4 flex flex-wrap items-center gap-2 rounded-lg bg-muted/60 p-3">
            <Input name="search" type="search" defaultValue={search} placeholder="Search name, phone or member ID" className="h-9 max-w-sm" />
            <select name="status" defaultValue={statusFilter} aria-label="Filter by membership status"><option value="all">All statuses</option><option value="active">Active</option><option value="pending">New / pending</option><option value="suspended">Suspended</option></select>
            <Button type="submit" size="sm" variant="secondary">Search members</Button>
            {(search || statusFilter !== "all") && <Button asChild size="sm" variant="ghost"><Link href="/members">Clear</Link></Button>}
            <span className="ml-auto text-xs text-muted-foreground">{visibleMembers.length.toLocaleString("en-GH")} members</span>
          </form>
          {!visibleMembers.length ? (
            <EmptyState
              icon={UsersRound}
              title={search ? "No matching members" : "No members found"}
              description={search ? "Try a different name, phone number, or membership number." : "New member registrations will appear here automatically."}
            />
          ) : (
            <>
              <ExportActions
                filename="faith-chapel-members"
                rows={visibleMembers.map((member) => {
                  const profile = Array.isArray(member.profiles) ? member.profiles[0] : member.profiles;
                  return {
                    Member: profile?.full_name ?? "",
                    Phone: profile?.phone ?? "",
                    Membership_Number: member.membership_number,
                    Joined: member.joined_on,
                    Status: profile?.status ?? "",
                  };
                })}
                printTargetId="members-table"
              />
              <div id="members-table" className="overflow-x-auto border border-[var(--line)] bg-white">
                <table className="w-full min-w-[660px] text-left text-sm">
                  <thead className="bg-[#f7f9f6] text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Member</th>
                      <th className="px-4 py-3">Membership no.</th>
                      <th className="px-4 py-3">Joined</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line)]">
                    {visibleMembers.map((member) => {
                      const profile = Array.isArray(member.profiles) ? member.profiles[0] : member.profiles;
                      if (!profile) return null;
                      const status = profile.status as "pending" | "active" | "suspended";

                      return (
                        <tr key={member.id}>
                          <td className="px-4 py-3">
                            <MemberDetailsDialog member={{
                              name: profile.full_name,
                              phone: profile.phone,
                              membershipNumber: member.membership_number,
                              joinedOn: member.joined_on,
                              status,
                            }} />
                            <p className="mt-0.5 text-xs text-muted-foreground">{profile.phone || "No phone number"}</p>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs">{member.membership_number}</td>
                          <td className="px-4 py-3">{new Date(`${member.joined_on}T00:00:00`).toLocaleDateString("en-GH")}</td>
                          <td className="px-4 py-3"><StatusBadge status={status} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </>
  );
}