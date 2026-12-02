"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AuthFormState = { error?: string };

export async function signInAction(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase is not configured for this app yet." };

  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Email or password is incorrect." };

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Your session could not be verified. Please sign in again." };
  const { data: profile } = await supabase.from("profiles").select("status").eq("id", user.id).maybeSingle();

  if (profile?.status === "pending") redirect("/pending-approval");
  if (profile?.status !== "active") {
    await supabase.auth.signOut();
    return { error: "This account is suspended or not yet available." };
  }

  const staffPermissions = ["members.manage", "contributions.manage", "payments.manage", "credits.manage", "overdrafts.authorize", "reports.view"];
  const checks = await Promise.all(staffPermissions.map((permission_key) =>
    supabase.rpc("has_permission", { uid: user.id, permission_key }),
  ));
  if (checks.some(({ data }) => data === true)) redirect("/admin");

  redirect("/home");
}

export async function registerAction(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase is not configured for this app yet." };

  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!fullName || !email || password.length < 8) {
    return { error: "Enter your name, a valid email, and a password of at least 8 characters." };
  }

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, phone } },
  });
  if (error) return { error: error.message };

  redirect("/pending-approval");
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase?.auth.signOut();
  redirect("/login");
}