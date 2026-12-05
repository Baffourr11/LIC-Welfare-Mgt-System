import { NextRequest, NextResponse } from "next/server";
import { completeVerifiedPaystackPayment } from "@/lib/payments/paystack";

export async function GET(request: NextRequest) {
  const reference = request.nextUrl.searchParams.get("reference")
    || request.nextUrl.searchParams.get("trxref");
  const destination = new URL("/pay", request.url);

  if (!reference || reference.length > 120) {
    destination.searchParams.set("payment", "failed");
    return NextResponse.redirect(destination);
  }

  try {
    const result = await completeVerifiedPaystackPayment(reference);
    if (result.status === "success") {
      const history = new URL("/history", request.url);
      history.searchParams.set("payment", "success");
      return NextResponse.redirect(history);
    }
    destination.searchParams.set("payment", result.status === "failed" || result.status === "not_found" ? "failed" : "pending");
    if (result.status === "error" || result.status === "unavailable") {
      console.error("Could not complete verified Paystack payment.", result.error);
    }
  } catch (error) {
    console.error("Paystack callback processing failed.", error);
    destination.searchParams.set("payment", "pending");
  }
  return NextResponse.redirect(destination);
}
