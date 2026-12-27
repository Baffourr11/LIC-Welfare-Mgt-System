import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type PaystackResponse<T> = {
  status?: boolean;
  message?: string;
  data?: T;
};

type PaystackInitialization = {
  authorization_url?: string;
  reference?: string;
};

type PaystackVerification = {
  status?: string;
  amount?: number;
  currency?: string;
  reference?: string;
};

export async function initializePaystackTransaction({
  email,
  amount,
  reference,
  callbackUrl,
  metadata,
}: {
  email: string;
  amount: number;
  reference: string;
  callbackUrl: string;
  metadata: Record<string, string | number>;
}) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) return { error: "Paystack is not configured yet. Add the server-side secret key to enable online payments." };

  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      amount,
      currency: "GHS",
      reference,
      callback_url: callbackUrl,
      metadata,
    }),
    cache: "no-store",
  });
  const payload = await response.json() as PaystackResponse<PaystackInitialization>;
  const authorizationUrl = payload.data?.authorization_url;
  if (
    !response.ok
    || payload.status !== true
    || typeof authorizationUrl !== "string"
    || payload.data?.reference !== reference
  ) {
    return { error: payload.message || "Paystack could not start checkout. Please try again." };
  }

  return { authorizationUrl };
}

export async function completeVerifiedPaystackPayment(reference: string) {
  const admin = createSupabaseAdminClient();
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!admin || !secretKey) {
    return { status: "unavailable" as const, error: "Payment processing is not configured." };
  }

  const { data: intent, error: intentError } = await admin
    .from("paystack_payment_intents")
    .select("reference, member_id, amount, currency, status")
    .eq("reference", reference)
    .maybeSingle();
  if (intentError) return { status: "error" as const, error: intentError.message };
  if (!intent) return { status: "not_found" as const };
  if (intent.status === "completed") return { status: "success" as const };
  if (intent.status === "failed") return { status: "failed" as const };

  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${secretKey}` },
      cache: "no-store",
    },
  );
  const payload = await response.json() as PaystackResponse<PaystackVerification>;
  const transaction = payload.data;

  if (!response.ok || payload.status !== true || !transaction) {
    return { status: "error" as const, error: payload.message || "Paystack transaction verification failed." };
  }
  if (transaction.status !== "success") {
    if (transaction.status === "failed" || transaction.status === "abandoned") {
      const { error } = await admin
        .from("paystack_payment_intents")
        .update({ status: "failed" })
        .eq("reference", reference)
        .eq("status", "pending");
      if (error) return { status: "error" as const, error: error.message };
      return { status: "failed" as const };
    }
    return { status: "pending" as const };
  }
  if (
    transaction.reference !== intent.reference
    || transaction.amount !== Number(intent.amount)
    || transaction.currency !== intent.currency
  ) {
    const { error } = await admin
      .from("paystack_payment_intents")
      .update({ status: "failed" })
      .eq("reference", reference)
      .eq("status", "pending");
    if (error) return { status: "error" as const, error: error.message };
    return { status: "failed" as const };
  }

  if (intent.status === "pending") {
    const { error } = await admin
      .from("paystack_payment_intents")
      .update({ status: "verified", verified_at: new Date().toISOString() })
      .eq("reference", reference)
      .eq("status", "pending");
    if (error) return { status: "error" as const, error: error.message };
  }

  const { error: completionError } = await admin.rpc("complete_paystack_payment", {
    payment_reference: reference,
  });
  if (completionError) return { status: "error" as const, error: completionError.message };

  return { status: "success" as const };
}
