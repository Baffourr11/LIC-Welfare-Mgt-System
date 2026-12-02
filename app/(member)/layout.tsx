import { redirect } from "next/navigation";
import { Suspense } from "react";
import { MemberShell } from "@/components/member/member-shell";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export default async function MemberLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase!.auth.getUser();
    if (!user) redirect("/login");
    const { data: profile } = await supabase!.from("profiles").select("status").eq("id", user.id).maybeSingle();
    if (profile?.status === "pending") redirect("/pending-approval");
    if (profile?.status !== "active") redirect("/login");
  }
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--background)]" />}>
      <MemberShell>{children}</MemberShell>
    </Suspense>
  );
}