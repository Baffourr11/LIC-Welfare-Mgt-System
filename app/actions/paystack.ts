"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { initializePaystackTransaction } from "@/lib/payments/paystack";
import { getMemberLedger } from "@/lib/welfare/queries";

export type PaystackActionState = {
  error?: string;
  authorizationUrl?: string;
};

function amountToMinor(value: FormDataEntryValue | null) {
  const raw = String(value ?? "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
  const amount = Math.round(Number(raw) * 100);
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

function siteOrigin(requestOrigin: string | null) {
  const origin = requestOrigin || process.env.NEXT_PUBLIC_SITE_URL;
  if (!origin) return null;
  try {
    const url = new URL(origin);
    return url.protocol === "http:" || url.protocol === "https:" ? url.origin : null;
  } catch {
    return null;
  }
}

export async function initializePaystackPaymentAction(
  _state: PaystackActionState,
  formData: FormData,
): Promise<PaystackActionState> {
  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();
  if (!supabase) return { error: "Supabase is not configured." };
  if (!admin) return { error: "Paystack checkout needs the server-only Supabase service-role key. Ask an administrator to configure it." };

  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) return { error: "Sign in with an email address before starting checkout." };
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("status")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError || profile?.status !== "active") {
    return { error: "An active member account is required to make a payment." };
  }
  const { data: member, error: memberError } = await supabase
    .from("members")
    .select("id")
    .eq("profile_id", user.id)
    .maybeSingle();
  if (memberError || !member) return { error: "The member account could not be found." };

  const amount = amountToMinor(formData.get("amount"));
  const remainderChoice = String(formData.get("remainder_choice") ?? "credit");
  const walletCredit = String(formData.get("wallet_credit_to_use") ?? "0").trim();
  const walletCreditMinor = walletCredit === "" || /^0(?:\.0{1,2})?$/.test(walletCredit)
    ? 0
    : amountToMinor(walletCredit);
  if (amount === null || !["advance", "credit"].includes(remainderChoice) || walletCreditMinor === null) {
    return { error: "Enter a positive payment amount and check the payment allocation." };
  }
  if (walletCreditMinor > 0) {
    const ledger = await getMemberLedger();
    if (
      !ledger
      || ledger.memberId !== member.id
      || walletCreditMinor > ledger.availableCredit
      || walletCreditMinor > ledger.outstandingDues
    ) {
      return { error: "The selected wallet credit is more than your available balance or outstanding dues." };
    }
  }

  const origin = siteOrigin((await headers()).get("origin"));
  if (!origin) return { error: "The app URL is unavailable. Set NEXT_PUBLIC_SITE_URL and try again." };
  if (!process.env.PAYSTACK_SECRET_KEY) {
    return { error: "Paystack is not configured yet. Add the server-side secret key to enable online payments." };
  }

  const reference = randomUUID();
  const { error: intentError } = await admin.from("paystack_payment_intents").insert({
    reference,
    member_id: member.id,
    amount,
    currency: "GHS",
    remainder_choice: remainderChoice,
    wallet_credit_to_use: walletCreditMinor,
  });
  if (intentError) return { error: "A secure payment session could not be created. Please try again." };

  try {
    const result = await initializePaystackTransaction({
      email: user.email,
      amount,
      reference,
      callbackUrl: `${origin}/api/payments/paystack/callback`,
      metadata: { member_id: member.id, reference },
    });
    if (result.error) {
      await admin.from("paystack_payment_intents")
        .update({ status: "failed" })
        .eq("reference", reference)
        .eq("status", "pending");
      return { error: result.error };
    }
    return { authorizationUrl: result.authorizationUrl };
  } catch (error) {
    console.error("Could not initialize Paystack checkout.", error);
    await admin.from("paystack_payment_intents")
      .update({ status: "failed" })
      .eq("reference", reference)
      .eq("status", "pending");
    return { error: "Could not connect to Paystack. Please try again." };
  }
}
