import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

const staffPermissions = ["access.manage", "members.manage", "contributions.manage", "payments.manage", "credits.manage", "overdrafts.authorize", "assistance.manage", "expenses.manage", "reports.view", "notifications.send", "transport.manage", "events.manage", "giving.manage", "volunteers.manage", "care.manage", "facilities.manage", "members.bulk"];

async function AdminLayoutContent({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase!.auth.getUser();
    if (!user) redirect("/login");

    const { data: profile } = await supabase!.from("profiles").select("full_name, status, phone").eq("id", user.id).maybeSingle();
    if (profile?.status === "pending") redirect("/pending-approval");
    if (profile?.status !== "active") redirect("/login");
    if (!profile.phone?.trim()) redirect("/complete-profile");

    const checks = await Promise.all(staffPermissions.map((permission_key) =>
      supabase!.rpc("has_permission", { uid: user.id, permission_key }),
    ));
    if (!checks.some(({ data }) => data === true)) redirect("/home");
    return <AdminShell accountName={profile.full_name || user.user_metadata?.full_name || user.email || "Administrator"} accountEmail={user.email ?? ""}>{children}</AdminShell>;
  }

  return <AdminShell accountName="Administrator" accountEmail="">{children}</AdminShell>;
}

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--background)]" />}>
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </Suspense>
  );
}