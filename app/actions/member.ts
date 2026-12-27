"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type MemberPortalState = { error?: string; success?: string };

async function getMemberClient() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { supabase: null, userId: null, error: "Supabase is not configured." };
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase: null, userId: null, error: "Sign in to continue." };
  const { data: profile } = await supabase.from("profiles").select("status").eq("id", user.id).maybeSingle();
  if (profile?.status !== "active") return { supabase: null, userId: null, error: "An active account is required." };
  return { supabase, userId: user.id, error: null };
}

export async function updateMemberProfileAction(_state: MemberPortalState, formData: FormData): Promise<MemberPortalState> {
  const access = await getMemberClient();
  if (access.error || !access.supabase) return { error: access.error ?? "Unable to connect." };
  const name = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  if (!name || name.length > 160 || phone.length > 40 || phone.replace(/\D/g, "").length < 7) return { error: "Enter a valid name and phone number with at least 7 digits." };

  const { error } = await access.supabase.rpc("update_my_profile", { new_full_name: name, new_phone: phone });
  if (error) return { error: error.message };
  revalidatePath("/profile");
  revalidatePath("/admin/profile");
  revalidatePath("/home");
  revalidatePath("/account");
  return { success: "Profile updated." };
}

export async function createMemberBookingAction(_state: MemberPortalState, formData: FormData): Promise<MemberPortalState> {
  const access = await getMemberClient();
  if (access.error || !access.supabase) return { error: access.error ?? "Unable to connect." };
  const scheduleId = String(formData.get("schedule_id") ?? "").trim();
  const seats = Number(formData.get("seats") ?? 1);
  if (!/^[0-9a-f-]{36}$/i.test(scheduleId) || !Number.isInteger(seats) || seats < 1 || seats > 6) return { error: "Choose a trip and request between 1 and 6 seats." };

  const { error } = await access.supabase.rpc("create_bus_booking", { target_schedule_id: scheduleId, requested_seats: seats });
  if (error) return { error: error.message };
  revalidatePath("/buses");
  revalidatePath("/bookings");
  revalidatePath("/transport");
  return { success: "Seat request submitted for review." };
}

export async function cancelMemberBookingAction(_state: MemberPortalState, formData: FormData): Promise<MemberPortalState> {
  const access = await getMemberClient();
  if (access.error || !access.supabase) return { error: access.error ?? "Unable to connect." };
  const bookingId = String(formData.get("booking_id") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(bookingId)) return { error: "Choose a valid booking." };

  const { error } = await access.supabase.rpc("cancel_own_bus_booking", { target_booking_id: bookingId });
  if (error) return { error: error.message };
  revalidatePath("/bookings");
  revalidatePath("/buses");
  return { success: "Pending booking cancelled." };
}
