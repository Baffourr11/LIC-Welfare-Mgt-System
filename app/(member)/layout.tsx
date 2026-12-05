import { redirect } from "next/navigation";
import { Suspense } from "react";
import { MemberShell } from "@/components/member/member-shell";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

async function MemberLayoutContent({ children }: Readonly<{ children: React.ReactNode }>) {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase!.auth.getUser();
    if (!user) redirect("/login");
    const { data: profile } = await supabase!.from("profiles").select("full_name, status, phone").eq("id", user.id).maybeSingle();
    if (profile?.status === "pending") redirect("/pending-approval");
    if (profile?.status !== "active") redirect("/login");
    if (!profile.phone?.trim()) redirect("/complete-profile");
    return <MemberShell accountName={profile.full_name || user.user_metadata?.full_name || user.email || "Member"} accountEmail={user.email ?? ""}>{children}</MemberShell>;
  }
  return <MemberShell accountName="Member" accountEmail="">{children}</MemberShell>;
}

export default function MemberLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--background)]" />}>
      <MemberLayoutContent>{children}</MemberLayoutContent>
    </Suspense>
  );
}