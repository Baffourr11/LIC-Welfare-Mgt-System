import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { completeVerifiedPaystackPayment } from "@/lib/payments/paystack";

type PaystackEvent = {
  event?: string;
  data?: { reference?: string };
};

export async function POST(request: NextRequest) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const signature = request.headers.get("x-paystack-signature");
  if (!secretKey || !signature || !/^[a-f\d]{128}$/i.test(signature)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  const body = await request.text();
  const expected = createHmac("sha512", secretKey).update(body).digest();
  const received = Buffer.from(signature, "hex");
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let event: PaystackEvent;
  try {
    event = JSON.parse(body) as PaystackEvent;
  } catch {
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }
  if (event.event !== "charge.success") return NextResponse.json({ received: true });

  const reference = event.data?.reference;
  if (!reference || reference.length > 120) {
    return NextResponse.json({ error: "Payment reference is missing." }, { status: 400 });
  }

  try {
    const result = await completeVerifiedPaystackPayment(reference);
    if (result.status === "error" || result.status === "unavailable") {
      console.error("Paystack webhook processing failed.", result.error);
      return NextResponse.json({ error: "Payment could not be processed yet." }, { status: 503 });
    }
    return NextResponse.json({ received: true, status: result.status });
  } catch (error) {
    console.error("Paystack webhook processing failed.", error);
    return NextResponse.json({ error: "Payment could not be processed yet." }, { status: 503 });
  }
}
