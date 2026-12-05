import { Database, UserRound } from "lucide-react";
import { MemberProfileForm } from "@/components/member/member-portal-forms";
import { EmptyState, PageHeader, StatCard, StatusBadge } from "@/components/shared/welfare-ui";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export default async function AdminProfilePage() {
  const supabase = await createSupabaseServerClient();
  if (!isSupabaseConfigured() || !supabase) {
    return (
      <>
        <PageHeader eyebrow="Account" title="My profile" description="Review and update your account information." />
        <EmptyState icon={Database} title="Profile unavailable" description="Connect Supabase to view and manage your profile." />
      </>
    );
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return <EmptyState icon={Database} title="Profile unavailable" description="Sign in to view your account information." />;
  }

  const [{ data: profile, error: profileError }, { data: member, error: memberError }] = await Promise.all([
    supabase.from("profiles").select("full_name, phone, status, created_at").eq("id", user.id).maybeSingle(),
    supabase.from("members").select("membership_number, joined_on").eq("profile_id", user.id).maybeSingle(),
  ]);
  if (profileError || memberError || !profile || !member) {
    return <EmptyState icon={Database} title="Profile data unavailable" description="Your profile or membership record could not be loaded." />;
  }

  return (
    <>
      <PageHeader eyebrow="Account" title="My profile" description="Manage your contact details and review your administrator account." />
      <section className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard label="Membership number" value={member.membership_number} note="Your church welfare ID" icon={UserRound} />
        <StatCard label="Account status" value={<span className="text-base"><StatusBadge status={profile.status as "pending" | "active" | "suspended"} /></span>} note="Current account status" icon={UserRound} />
        <StatCard label="Member since" value={new Date(`${member.joined_on}T00:00:00`).toLocaleDateString("en-GH", { month: "short", year: "numeric" })} note="Welfare membership date" icon={UserRound} />
      </section>
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_0.8fr]">
        <MemberProfileForm initialName={profile.full_name} initialPhone={profile.phone ?? ""} />
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Account access</CardTitle>
            <CardDescription>Authentication details linked to your administrator profile.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-xs text-muted-foreground">Sign-in email</p>
              <p className="mt-1 text-sm font-medium">{user.email}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Account created</p>
              <p className="mt-1 text-sm font-medium">{new Date(user.created_at).toLocaleDateString("en-GH", { dateStyle: "medium" })}</p>
            </div>
            <p className="text-xs text-muted-foreground">For sign-in email changes, contact the system administrator.</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
