import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { AuthBrand } from "@/components/auth/auth-brand";
import { PhoneCompletionForm } from "@/components/auth/phone-completion-form";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function CompleteProfilePage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-background" />}>
      <CompleteProfileContent />
    </Suspense>
  );
}

async function CompleteProfileContent() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login");

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("phone, status")
    .eq("id", user.id)
    .maybeSingle();
  if (error || !profile || profile.status !== "active") redirect("/login?error=account");
  if (profile.phone?.trim()) redirect("/home");

  return (
    <main className="grid min-h-screen place-items-center bg-background px-5 py-12">
      <AuthBrand className="fixed left-6 top-6" />
      <Dialog open onOpenChange={() => undefined}>
        <DialogContent showCloseButton={false} aria-describedby="complete-profile-description">
          <p className="text-xs font-semibold tracking-wide text-primary">COMPLETE YOUR PROFILE</p>
          <DialogTitle className="mt-2 text-2xl">Add your phone number</DialogTitle>
          <DialogDescription id="complete-profile-description">
            We need your phone number for your member account. Add it once to continue to the dashboard.
          </DialogDescription>
          <PhoneCompletionForm initialPhone={profile.phone ?? ""} />
        </DialogContent>
      </Dialog>
    </main>
  );
}
