"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type TransportActionState = { error?: string; success?: string };

export async function updateBusBookingAction(
  _state: TransportActionState,
  formData: FormData,
): Promise<TransportActionState> {
  const bookingId = String(formData.get("booking_id") ?? "").trim();
  const status = String(formData.get("status") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(bookingId) || !["approved", "rejected", "cancelled"].includes(status)) {
    return { error: "Choose a valid booking and status." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase is not configured." };
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to continue." };

  const { data: allowed, error: permissionError } = await supabase.rpc("has_permission", {
    uid: user.id,
    permission_key: "transport.manage",
  });
  if (permissionError || allowed !== true) return { error: "You do not have permission to manage bookings." };

  const { error } = await supabase
    .from("bus_bookings")
    .update({ status, reviewed_by: user.id })
    .eq("id", bookingId);
  if (error) return { error: error.message };

  revalidatePath("/transport/bookings");
  revalidatePath("/transport");
  revalidatePath("/bookings");
  return { success: `Booking ${status}.` };
}
