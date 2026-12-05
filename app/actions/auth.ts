"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AuthFormState = { error?: string; success?: string };

function validPhone(phone: string) {
  return phone.length <= 40 && phone.replace(/\D/g, "").length >= 7;
}

async function getSiteOrigin() {
  const requestOrigin = (await headers()).get("origin");
  const origin = requestOrigin || process.env.NEXT_PUBLIC_SITE_URL;
  if (!origin) return null;

  try {
    const url = new URL(origin);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

export async function signInAction(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase is not configured for this app yet." };

  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Email or password is incorrect." };

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Your session could not be verified. Please sign in again." };
  const { data: profile, error: profileError } = await supabase.from("profiles").select("status, phone").eq("id", user.id).maybeSingle();
  if (profileError) return { error: "Your account details could not be loaded. Please try again." };

  if (profile?.status === "pending") redirect("/pending-approval");
  if (profile?.status !== "active") {
    await supabase.auth.signOut();
    return { error: "This account is suspended or not yet available." };
  }
  if (!profile.phone?.trim()) redirect("/complete-profile");

  const staffPermissions = ["access.manage", "members.manage", "contributions.manage", "payments.manage", "credits.manage", "overdrafts.authorize", "assistance.manage", "expenses.manage", "reports.view", "notifications.send", "transport.manage"];
  const checks = await Promise.all(staffPermissions.map((permission_key) =>
    supabase.rpc("has_permission", { uid: user.id, permission_key }),
  ));
  if (checks.some(({ data }) => data === true)) redirect("/");

  redirect("/home");
}

export async function registerAction(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase is not configured for this app yet." };
  const origin = await getSiteOrigin();
  if (!origin) return { error: "The app URL is unavailable. Set NEXT_PUBLIC_SITE_URL and try again." };

  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!fullName || !email || !validPhone(phone) || password.length < 8) {
    return { error: "Enter your name, a valid phone number, a valid email, and a password of at least 8 characters." };
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, phone },
      emailRedirectTo: `${origin}/auth/callback?next=/home`,
    },
  });
  if (error) return { error: error.message };

  if (data.session) redirect("/home");
  return { success: "Your account is ready. Check your email to confirm your address, then sign in to access the member dashboard." };
}

export async function completeMemberProfileAction(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase is not configured for this app yet." };

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const phone = String(formData.get("phone") ?? "").trim();
  if (!validPhone(phone)) {
    return { error: "Enter a valid phone number with at least 7 digits." };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, status")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError || !profile) {
    return { error: "Your account details could not be loaded. Please try again." };
  }
  if (profile.status !== "active") {
    await supabase.auth.signOut();
    redirect("/login?error=account");
  }

  const { error } = await supabase.rpc("update_my_profile", {
    new_full_name: profile.full_name,
    new_phone: phone,
  });
  if (error) return { error: "Your phone number could not be saved. Please try again." };

  const staffPermissions = ["access.manage", "members.manage", "contributions.manage", "payments.manage", "credits.manage", "overdrafts.authorize", "assistance.manage", "expenses.manage", "reports.view", "notifications.send", "transport.manage"];
  const checks = await Promise.all(staffPermissions.map((permission_key) =>
    supabase.rpc("has_permission", { uid: user.id, permission_key }),
  ));
  if (checks.some(({ data }) => data === true)) redirect("/");
  redirect("/home");
}

export async function signInWithGoogleAction(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase is not configured for this app yet." };
  const origin = await getSiteOrigin();
  if (!origin) return { error: "The app URL is unavailable. Set NEXT_PUBLIC_SITE_URL and try again." };

  const requestedPath = String(formData.get("next") ?? "/");
  const nextPath = requestedPath === "/home" ? "/home" : "/";
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}` },
  });
  if (error) return { error: error.message };
  if (!data.url) return { error: "Google sign-in could not be started. Please try again." };

  redirect(data.url);
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase?.auth.signOut();
  redirect("/login");
}