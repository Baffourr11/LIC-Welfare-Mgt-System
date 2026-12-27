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
  if (!fullName || !email || phone.length > 40 || phone.replace(/\D/g, "").length < 7 || password.length < 8) {
    return { error: "Enter a name, valid phone number, email, and temporary password of at least 8 characters." };
  }
  const detailsError = validateMemberDetails(formData);
  if (detailsError) return { error: detailsError };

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

  const details = readMemberDetails(formData);
  const { error: profileUpdateError } = await access.supabase.from("profiles").update({
    status: "active",
    full_name: fullName,
    phone: phone || null,
    ...details,
  }).eq("id", data.user.id);
  if (profileUpdateError) {
    await admin.auth.admin.deleteUser(data.user.id);
    return { error: `Profile details could not be saved, so the new account was removed. ${profileUpdateError.message}` };
  }

  const { error: memberUpdateError } = await access.supabase.from("members").update({
    approved_by: access.user.id,
    approved_at: new Date().toISOString(),
  }).eq("profile_id", data.user.id);
  if (memberUpdateError) {
    await admin.auth.admin.deleteUser(data.user.id);
    return { error: `Membership details could not be saved, so the new account was removed. ${memberUpdateError.message}` };
  }

  revalidatePath("/admin/members");
  revalidatePath("/members");
  revalidatePath("/admin");
  return { success: `${fullName} was created as an active member.` };
}

const detailFields = [
  "gender", "marital_status", "occupation", "house_number", "residential_address",
  "digital_address", "hometown", "nationality", "emergency_contact_name", "emergency_contact_phone",
] as const;

function readMemberDetails(formData: FormData) {
  const details: Record<string, string | null> = {};
  for (const field of detailFields) {
    const value = String(formData.get(field) ?? "").trim();
    details[field] = value || null;
  }
  const dateOfBirth = String(formData.get("date_of_birth") ?? "").trim();
  details.date_of_birth = dateOfBirth || null;
  return details;
}

function validateMemberDetails(formData: FormData) {
  const details = readMemberDetails(formData);
  if (details.gender && !["Female", "Male", "Prefer not to say"].includes(details.gender)) return "Choose a valid gender option.";
  if (details.marital_status && !["Single", "Married", "Divorced", "Widowed", "Separated"].includes(details.marital_status)) return "Choose a valid marital status.";
  for (const [field, value] of Object.entries(details)) {
    if (value && value.length > (field === "residential_address" ? 500 : 160)) return "Member details are too long. Shorten the text and try again.";
  }
  const dateOfBirth = details.date_of_birth;
  if (dateOfBirth) {
    const parsedDate = new Date(`${dateOfBirth}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || Number.isNaN(parsedDate.valueOf()) || parsedDate.toISOString().slice(0, 10) !== dateOfBirth || dateOfBirth > new Date().toISOString().slice(0, 10)) return "Enter a valid date of birth that is not in the future.";
  }
  return null;
}

export async function updateMemberDetailsAction(
  _state: MemberActionState,
  formData: FormData,
): Promise<MemberActionState> {
  const access = await requireMemberManager();
  if (access.error || !access.supabase || !access.user) {
    return { error: access.error ?? "Unable to manage members." };
  }

  const profileId = String(formData.get("profile_id") ?? "").trim();
  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(profileId) || !fullName || fullName.length > 160 || (phone && (phone.length > 40 || phone.replace(/\D/g, "").length < 7))) {
    return { error: "Enter a valid name, phone number, and date of birth." };
  }
  const detailsError = validateMemberDetails(formData);
  if (detailsError) return { error: detailsError };

  const { data: updated, error } = await access.supabase.from("profiles").update({
    full_name: fullName,
    phone: phone || null,
    ...readMemberDetails(formData),
  }).eq("id", profileId).select("id").maybeSingle();
  if (error || !updated) return { error: "Member details could not be saved. Check that the member profile migration has been applied." };
  revalidatePath("/admin/members");
  revalidatePath("/members");
  revalidatePath("/profile");
  return { success: "Member details updated." };
}
