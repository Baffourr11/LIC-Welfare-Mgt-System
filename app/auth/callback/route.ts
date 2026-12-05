import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const code = request.nextUrl.searchParams.get("code");
  if (!supabase || !code) {
    return NextResponse.redirect(new URL("/login?error=google", request.url));
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL("/login?error=google", request.url));

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login?error=google", request.url));

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("status, phone")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError || !profile || profile.status !== "active") {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL("/login?error=account", request.url));
  }

  const requestedPath = request.nextUrl.searchParams.get("next") || "/";
  if (!profile.phone?.trim()) {
    return NextResponse.redirect(new URL("/complete-profile", request.url));
  }

  const destination = new URL(requestedPath, request.url);
  if (destination.origin !== request.nextUrl.origin) {
    destination.pathname = "/";
    destination.search = "";
    destination.hash = "";
  }
  return NextResponse.redirect(destination);
}
