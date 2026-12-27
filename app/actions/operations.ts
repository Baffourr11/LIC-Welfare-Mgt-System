"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type OperationFormState = { error?: string; success?: string };

async function getAuthorizedUser(permission: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { supabase: null, userId: null, error: "Supabase is not configured." };
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase: null, userId: null, error: "Sign in to continue." };
  const { data: allowed, error } = await supabase.rpc("has_permission", {
    uid: user.id,
    permission_key: permission,
  });
  if (error || allowed !== true) return { supabase: null, userId: null, error: "You do not have permission to do this." };
  return { supabase, userId: user.id, error: null };
}

function amountToMinor(value: FormDataEntryValue | null) {
  const raw = String(value ?? "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
  const amount = Math.round(Number(raw) * 100);
  return Number.isSafeInteger(amount) && amount >= 0 ? amount : null;
}

export async function createAssistanceAction(_state: OperationFormState, formData: FormData): Promise<OperationFormState> {
  const access = await getAuthorizedUser("assistance.manage");
  if (access.error || !access.supabase || !access.userId) return { error: access.error ?? "Unable to connect." };

  const memberId = String(formData.get("member_id") ?? "").trim();
  const category = String(formData.get("category") ?? "general").trim();
  const details = String(formData.get("details") ?? "").trim();
  const requestedAmount = amountToMinor(formData.get("requested_amount"));
  if (!/^[0-9a-f-]{36}$/i.test(memberId) || !details || details.length > 2000 || requestedAmount === null) {
    return { error: "Choose a member and enter the request details and a valid amount." };
  }

  const { error } = await access.supabase.from("welfare_requests").insert({
    member_id: memberId,
    category,
    details,
    requested_amount: requestedAmount,
    status: "pending",
  });
  if (error) return { error: error.message };

  revalidatePath("/welfare/assistance");
  revalidatePath("/admin/assistance");
  return { success: "Assistance case created." };
}

export async function reviewAssistanceAction(_state: OperationFormState, formData: FormData): Promise<OperationFormState> {
  const access = await getAuthorizedUser("assistance.manage");
  if (access.error || !access.supabase || !access.userId) return { error: access.error ?? "Unable to connect." };

  const requestId = String(formData.get("request_id") ?? "").trim();
  const status = String(formData.get("status") ?? "");
  const approvedAmount = amountToMinor(formData.get("approved_amount"));
  const reviewNotes = String(formData.get("review_notes") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(requestId) || !["approved", "declined"].includes(status) || approvedAmount === null) {
    return { error: "Choose an outcome and enter a valid approved amount." };
  }

  const { error } = await access.supabase.from("welfare_requests").update({
    status,
    approved_amount: status === "approved" ? approvedAmount : null,
    review_notes: reviewNotes || null,
    reviewed_by: access.userId,
    reviewed_at: new Date().toISOString(),
  }).eq("id", requestId);
  if (error) return { error: error.message };

  revalidatePath("/welfare/assistance");
  revalidatePath("/admin/assistance");
  return { success: `Case ${status}.` };
}

export async function markAssistanceDisbursedAction(_state: OperationFormState, formData: FormData): Promise<OperationFormState> {
  const access = await getAuthorizedUser("assistance.manage");
  const requestId = String(formData.get("request_id") ?? "").trim();
  const method = String(formData.get("method") ?? "cash");
  if (access.error || !access.supabase) return { error: access.error ?? "Unable to connect." };
  if (!/^[0-9a-f-]{36}$/i.test(requestId) || !["cash", "mobile_money", "bank"].includes(method)) return { error: "Choose a valid disbursement method." };

  const { error } = await access.supabase.rpc("disburse_welfare_request", {
    target_request_id: requestId,
    disbursement_method: method,
    voucher_reference: String(formData.get("reference") ?? "").trim() || null,
  });
  if (error) return { error: error.message };

  revalidatePath("/welfare/assistance");
  revalidatePath("/admin/assistance");
  revalidatePath("/welfare/expenditure");
  revalidatePath("/admin/expenditure");
  return { success: "Case disbursed and expense recorded." };
}

export async function createExpenseAction(_state: OperationFormState, formData: FormData): Promise<OperationFormState> {
  const access = await getAuthorizedUser("expenses.manage");
  if (access.error || !access.supabase || !access.userId) return { error: access.error ?? "Unable to connect." };

  const amount = amountToMinor(formData.get("amount"));
  const payee = String(formData.get("payee") ?? "").trim();
  const category = String(formData.get("category") ?? "administrative");
  const description = String(formData.get("description") ?? "").trim();
  const method = String(formData.get("method") ?? "cash");
  if (amount === null || amount === 0 || !payee || !description || !["cash", "mobile_money", "bank"].includes(method)) {
    return { error: "Enter a valid amount, payee, description, and payment method." };
  }

  const { error } = await access.supabase.from("welfare_expenses").insert({
    amount,
    payee,
    category,
    description,
    method,
    reference: String(formData.get("reference") ?? "").trim() || null,
    status: "paid",
    recorded_by: access.userId,
  });
  if (error) return { error: error.message };

  revalidatePath("/welfare/expenditure");
  revalidatePath("/admin/expenditure");
  revalidatePath("/");
  return { success: "Expenditure recorded." };
}

export async function sendNotificationAction(_state: OperationFormState, formData: FormData): Promise<OperationFormState> {
  const access = await getAuthorizedUser("notifications.send");
  if (access.error || !access.supabase || !access.userId) return { error: access.error ?? "Unable to connect." };

  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (!title || title.length > 120 || !body || body.length > 4000) return { error: "Enter a title and message (up to 4,000 characters)." };

  const { data: notification, error } = await access.supabase.from("notifications").insert({
    title,
    body,
    created_by: access.userId,
  }).select("id").single();
  if (error || !notification) return { error: error?.message ?? "The announcement could not be created." };

  const { data: members, error: membersError } = await access.supabase
    .from("members")
    .select("id, profiles!members_profile_id_fkey!inner(status)")
    .eq("profiles.status", "active");
  if (membersError) return { error: membersError.message };

  if (members?.length) {
    const { error: logError } = await access.supabase.from("notification_logs").insert(
      members.map((member) => ({ notification_id: notification.id, member_id: member.id, status: "queued" })),
    );
    if (logError) return { error: logError.message };
  }

  revalidatePath("/communication/notifications");
  revalidatePath("/admin/notifications");
  return { success: `Announcement queued for ${members?.length ?? 0} active members.` };
}

export async function saveOrganizationSettingsAction(_state: OperationFormState, formData: FormData): Promise<OperationFormState> {
  const access = await getAuthorizedUser("access.manage");
  if (access.error || !access.supabase || !access.userId) return { error: access.error ?? "Unable to connect." };

  const organizationName = String(formData.get("organization_name") ?? "").trim();
  const currency = String(formData.get("currency") ?? "GHS");
  const fiscalYearStart = String(formData.get("fiscal_year_start") ?? "01-01");
  if (!organizationName || !["GHS", "USD", "GBP"].includes(currency) || !/^\d{2}-\d{2}$/.test(fiscalYearStart)) {
    return { error: "Enter a church name, supported currency, and fiscal year start date." };
  }

  const { error } = await access.supabase.from("organization_settings").upsert({
    setting_key: "organization",
    setting_value: { organizationName, currency, fiscalYearStart },
    updated_by: access.userId,
    updated_at: new Date().toISOString(),
  });
  if (error) return { error: error.message };

  revalidatePath("/system/settings");
  return { success: "Organization settings saved." };
}

export async function createTransportScheduleAction(_state: OperationFormState, formData: FormData): Promise<OperationFormState> {
  const access = await getAuthorizedUser("transport.manage");
  if (access.error || !access.supabase) return { error: access.error ?? "Unable to connect." };

  const busId = String(formData.get("bus_id") ?? "").trim();
  const driverId = String(formData.get("driver_id") ?? "").trim();
  const destination = String(formData.get("destination") ?? "").trim();
  const departureAt = new Date(String(formData.get("departure_at") ?? ""));
  if (!/^[0-9a-f-]{36}$/i.test(busId) || (driverId && !/^[0-9a-f-]{36}$/i.test(driverId)) || !destination || destination.length > 200 || Number.isNaN(departureAt.getTime()) || departureAt.getTime() <= Date.now()) {
    return { error: "Choose a bus, enter a future departure time, and add a destination." };
  }

  const { error } = await access.supabase.from("bus_schedules").insert({
    bus_id: busId,
    driver_id: driverId || null,
    departure_at: departureAt.toISOString(),
    destination,
  });
  if (error) return { error: error.message };

  revalidatePath("/transport");
  revalidatePath("/transport/schedules");
  return { success: "Transport schedule created." };
}