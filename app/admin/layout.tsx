import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

const staffPermissions = ["members.manage", "contributions.manage", "payments.manage", "credits.manage", "reports.view"];

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase!.auth.getUser();
    if (!user) redirect("/login");

    const { data: profile } = await supabase!.from("profiles").select("status").eq("id", user.id).maybeSingle();
    if (profile?.status === "pending") redirect("/pending-approval");
    if (profile?.status !== "active") redirect("/login");

    const checks = await Promise.all(staffPermissions.map((permission_key) =>
      supabase!.rpc("has_permission", { uid: user.id, permission_key }),
    ));
    if (!checks.some(({ data }) => data === true)) redirect("/home");
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--background)]" />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}