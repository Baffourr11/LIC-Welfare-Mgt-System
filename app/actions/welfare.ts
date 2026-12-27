"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type WelfareActionState = { error?: string; success?: string };

function amountToMinor(value: FormDataEntryValue | null) {
  const raw = String(value ?? "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
  const amount = Math.round(Number(raw) * 100);
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

async function getAuthorizedUser(permission: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase is not configured.", supabase: null, userId: null };
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to continue.", supabase: null, userId: null };
  const { data: allowed, error } = await supabase.rpc("has_permission", {
    uid: user.id,
    permission_key: permission,
  });
  if (error || allowed !== true) return { error: "You do not have permission to do this.", supabase: null, userId: null };
  return { error: null, supabase, userId: user.id };
}

export async function createContributionCycleAction(
  _state: WelfareActionState,
  formData: FormData,
): Promise<WelfareActionState> {
  const access = await getAuthorizedUser("contributions.manage");
  if (access.error || !access.supabase) return { error: access.error ?? "Unable to connect." };

  const label = String(formData.get("label") ?? "").trim();
  const dueDate = String(formData.get("due_date") ?? "");
  const amount = amountToMinor(formData.get("amount"));
  if (!label || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || amount === null) {
    return { error: "Enter a cycle name, due date, and positive amount with up to two decimals." };
  }

  const { error } = await access.supabase.rpc("create_contribution_cycle", {
    cycle_label: label,
    cycle_due_date: dueDate,
    flat_amount: amount,
  });
  if (error) return { error: error.message };

  revalidatePath("/admin");
  revalidatePath("/admin/contributions");
  return { success: "Contribution cycle created and obligations generated." };
}

export async function recordPaymentAction(
  _state: WelfareActionState,
  formData: FormData,
): Promise<WelfareActionState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase is not configured." };
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to continue." };

  const targetMemberId = String(formData.get("member_id") ?? "").trim();
  const { data: member } = await supabase
    .from("members")
    .select("id")
    .eq(targetMemberId ? "id" : "profile_id", targetMemberId || user.id)
    .maybeSingle();
  if (!member) return { error: "The member account could not be found." };

  const { data: canManagePayments } = await supabase.rpc("has_permission", {
    uid: user.id,
    permission_key: "payments.manage",
  });
  if (member.id !== targetMemberId && targetMemberId && canManagePayments !== true) {
    return { error: "You do not have permission to record a payment for another member." };
  }

  const amount = amountToMinor(formData.get("amount"));
  const method = String(formData.get("method") ?? "cash");
  const remainderChoice = String(formData.get("remainder_choice") ?? "credit");
  const repaymentRaw = String(formData.get("overdraft_repayment") ?? "0");
  const creditRaw = String(formData.get("wallet_credit_to_use") ?? "0");
  const toMinorOrZero = (value: string) => value === "" || value === "0" ? 0 : amountToMinor(value);
  const repayment = toMinorOrZero(repaymentRaw);
  const credit = toMinorOrZero(creditRaw);
  if (amount === null || !["cash", "mobile_money", "bank"].includes(method)) {
    return { error: "Enter a positive amount and choose cash, mobile money, or bank." };
  }
  if (repayment === null || credit === null || !["advance", "credit"].includes(remainderChoice)) {
    return { error: "Check the repayment, credit, and remainder selections." };
  }

  const { error } = await supabase.rpc("record_member_payment", {
    target_member_id: member.id,
    payment_amount: amount,
    payment_method: method,
    payment_reference: String(formData.get("reference") ?? "").trim(),
    remainder_choice: remainderChoice,
    overdraft_repayment: repayment,
    overdraft_facility_id: String(formData.get("overdraft_facility_id") ?? "") || null,
    wallet_credit_to_use: credit,
  });
  if (error) return { error: error.message };

  revalidatePath("/home");
  revalidatePath("/account");
  revalidatePath("/history");
  revalidatePath("/finance");
  revalidatePath("/my-finance");
  revalidatePath("/admin");
  revalidatePath("/admin/payments");
  return { success: "Payment recorded and allocated to the ledger." };
}

export async function authorizeOverdraftAction(
  _state: WelfareActionState,
  formData: FormData,
): Promise<WelfareActionState> {
  const access = await getAuthorizedUser("overdrafts.authorize");
  if (access.error || !access.supabase) return { error: access.error ?? "Unable to connect." };

  const memberId = String(formData.get("member_id") ?? "").trim();
  const limit = amountToMinor(formData.get("limit"));
  const reason = String(formData.get("reason") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(memberId) || limit === null || reason.length === 0) {
    return { error: "Choose a member, enter a positive limit, and provide a reason." };
  }

  const { error } = await access.supabase.rpc("authorize_overdraft", {
    target_member_id: memberId,
    facility_limit: limit,
    approval_reason: reason,
  });
  if (error) return { error: error.message };

  revalidatePath("/admin/overdrafts");
  revalidatePath("/admin");
  revalidatePath("/account");
  return { success: "Overdraft facility authorized." };
}

export async function drawOverdraftAction(
  _state: WelfareActionState,
  formData: FormData,
): Promise<WelfareActionState> {
  const access = await getAuthorizedUser("overdrafts.authorize");
  if (access.error || !access.supabase) return { error: access.error ?? "Unable to connect." };

  const facilityId = String(formData.get("facility_id") ?? "").trim();
  const amount = amountToMinor(formData.get("amount"));
  if (!/^[0-9a-f-]{36}$/i.test(facilityId) || amount === null) {
    return { error: "Choose a facility and enter a positive draw amount." };
  }

  const { error } = await access.supabase.rpc("draw_overdraft", {
    target_facility_id: facilityId,
    draw_amount: amount,
  });
  if (error) return { error: error.message };

  revalidatePath("/admin/overdrafts");
  revalidatePath("/admin");
  revalidatePath("/account");
  return { success: "Overdraft amount drawn." };
}
