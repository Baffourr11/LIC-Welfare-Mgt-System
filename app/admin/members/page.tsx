import { Check, Database, UsersRound } from "lucide-react";
import { approvePendingMemberAction } from "@/app/actions/members";
import { EmptyState, PageHeader, StatusBadge } from "@/components/shared/welfare-ui";
import { Button } from "@/components/ui/button";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { MemberCreateForm } from "@/components/admin/member-create-form";
import { demoMembers, isDemoMode } from "@/lib/demo";
import { ExportActions } from "@/components/shared/export-actions";

export default async function MembersPage() {
  const demo = isDemoMode();
  const supabase = await createSupabaseServerClient();
  const { data: members, error } = demo
    ? {
        data: demoMembers.map((member) => ({
          id: member.id,
          membership_number: member.membership_number,
          joined_on: member.joined_on,
          profiles: member.profile,
        })),
        error: null,
      }
    : supabase
        ? await supabase
            .from("members")
            .select("id, membership_number, joined_on, profiles!inner(full_name, phone, status)")
            .order("created_at", { ascending: false })
        : { data: null, error: null };

  return (
    <>
      <PageHeader
        eyebrow="Welfare administration"
        title="Members"
        description="Review membership status and approve people who have registered for welfare membership."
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
          description="Check the Supabase connection and the member-management permission."
        />
      ) : !members?.length ? (
        <>
          <MemberCreateForm />
          <EmptyState
            icon={UsersRound}
            title="No members found"
            description="New self-registrations will appear here for approval."
          />
        </>
      ) : (
        <>
          <MemberCreateForm />
          <ExportActions
            filename="faith-chapel-members"
            rows={members.map((member) => {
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
              <thead className="bg-[#f7f9f6] text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Membership no.</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {members.map((member) => {
                  const profile = Array.isArray(member.profiles) ? member.profiles[0] : member.profiles;
                  if (!profile) return null;
                  const status = profile.status as "pending" | "active" | "suspended";

                  return (
                    <tr key={member.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium">{profile.full_name}</p>
                        <p className="mt-0.5 text-xs text-[var(--muted)]">{profile.phone || "No phone number"}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{member.membership_number}</td>
                      <td className="px-4 py-3">{new Date(`${member.joined_on}T00:00:00`).toLocaleDateString("en-GH")}</td>
                      <td className="px-4 py-3"><StatusBadge status={status} /></td>
                      <td className="px-4 py-3 text-right">
                        {status === "pending" ? (
                          <form action={approvePendingMemberAction}>
                            <input type="hidden" name="member_id" value={member.id} />
                            <Button type="submit" size="sm">
                              <Check className="size-4" aria-hidden="true" /> Approve
                            </Button>
                          </form>
                        ) : <span className="text-xs text-[var(--muted)]">No action</span>}
                      </td>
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