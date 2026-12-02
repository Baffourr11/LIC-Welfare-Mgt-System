"use server";

import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type MemberActionState = { error?: string; success?: string };

async function requireMemberManager() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase is not configured.", supabase: null, user: null };
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to continue.", supabase: null, user: null };
  const { data: allowed, error } = await supabase.rpc("has_permission", {
    uid: user.id,
    permission_key: "members.manage",
  });
  if (error || allowed !== true) return { error: "You do not have permission to manage members.", supabase: null, user: null };
  return { error: null, supabase, user };
}

export async function createActiveMemberAction(
  _state: MemberActionState,
  formData: FormData,
): Promise<MemberActionState> {
  const access = await requireMemberManager();
  if (access.error || !access.supabase || !access.user) {
    return { error: access.error ?? "Unable to manage members." };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    return { error: "Direct member creation requires a server-only SUPABASE_SERVICE_ROLE_KEY." };
  }

  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!fullName || !email || password.length < 8) {
    return { error: "Enter a name, email, and temporary password of at least 8 characters." };
  }

  const admin = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, phone },
  });
  if (error || !data.user) {
    return { error: error?.message ?? "The member account could not be created." };
  }

  await admin.from("profiles").update({
    status: "active",
    full_name: fullName,
    phone: phone || null,
  }).eq("id", data.user.id);

  await admin.from("members").update({
    approved_by: access.user.id,
    approved_at: new Date().toISOString(),
  }).eq("profile_id", data.user.id);

  await admin.from("audit_logs").insert({
    actor_id: access.user.id,
    action: "member.created_active",
    entity_type: "member",
    entity_id: data.user.id,
    details: { email },
  });

  revalidatePath("/admin/members");
  revalidatePath("/admin");
  return { success: `${fullName} was created as an active member.` };
}

export async function approvePendingMemberAction(formData: FormData) {
  const memberId = String(formData.get("member_id") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(memberId)) return;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return;

  await supabase.rpc("approve_member", { target_member_id: memberId });
  revalidatePath("/admin/members");
  revalidatePath("/admin");
}