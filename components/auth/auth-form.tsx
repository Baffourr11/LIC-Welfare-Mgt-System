"use client";

import Link from "next/link";
import { useActionState } from "react";
import { KeyRound, UserRoundPlus } from "lucide-react";
import { registerAction, signInAction, signInWithGoogleAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ActionToast } from "@/components/shared/action-toast";

export function AuthForm({
  mode,
  initialError,
}: {
  mode: "login" | "register";
  initialError?: string;
}) {
  const isRegister = mode === "register";
  const [state, formAction, pending] = useActionState(
    isRegister ? registerAction : signInAction,
    {},
  );
  const [googleState, googleAction, googlePending] = useActionState(signInWithGoogleAction, {});

  return (
    <div className="space-y-4">
      <ActionToast state={state} />
      <ActionToast state={googleState} />
      {initialError && <p role="alert" className="rounded-md bg-[#fae7e2] px-3 py-2 text-sm text-[#914331]">{initialError}</p>}
      <form action={formAction} className="space-y-4">
        {isRegister && (
          <>
            <label className="block space-y-1.5 text-sm font-medium" htmlFor="full_name">
              Full name
              <Input id="full_name" name="full_name" autoComplete="name" required />
            </label>
            <label className="block space-y-1.5 text-sm font-medium" htmlFor="phone">
              Phone number
              <Input id="phone" name="phone" type="tel" autoComplete="tel" minLength={7} maxLength={40} required />
            </label>
          </>
        )}
        <label className="block space-y-1.5 text-sm font-medium" htmlFor="email">
          Email address
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </label>
        <label className="block space-y-1.5 text-sm font-medium" htmlFor="password">
          Password
          <Input id="password" name="password" type="password" minLength={8} autoComplete={isRegister ? "new-password" : "current-password"} required />
        </label>
        {state.error && <p role="alert" className="rounded-md bg-[#fae7e2] px-3 py-2 text-sm text-[#914331]">{state.error}</p>}
        {state.success && <p role="status" className="rounded-md bg-[var(--mint)] px-3 py-2 text-sm text-[var(--green-dark)]">{state.success}</p>}
        <Button className="w-full" disabled={pending}>
          {isRegister ? <UserRoundPlus className="size-4" /> : <KeyRound className="size-4" />}
          {pending ? "Please wait..." : isRegister ? "Create account" : "Sign in"}
        </Button>
      </form>
      <div className="relative py-1">
        <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-[var(--line)]" /></div>
        <div className="relative flex justify-center"><span className="bg-card px-2 text-xs text-muted-foreground">or continue with</span></div>
      </div>
      <form action={googleAction}>
        <input type="hidden" name="next" value={isRegister ? "/home" : "/"} />
        {googleState.error && <p role="alert" className="mb-3 rounded-md bg-[#fae7e2] px-3 py-2 text-sm text-[#914331]">{googleState.error}</p>}
        <Button type="submit" variant="outline" className="w-full" disabled={googlePending}>
          <GoogleMark />
          {googlePending ? "Connecting to Google..." : "Continue with Google"}
        </Button>
      </form>
      <p className="pt-1 text-center text-sm text-muted-foreground">
        {isRegister ? "Already registered? " : "New to Faith Chapel Welfare? "}
        <Link className="font-semibold text-[var(--green)] underline-offset-4 hover:underline" href={isRegister ? "/login" : "/register"}>
          {isRegister ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="size-4">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" transform="translate(0 4)" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.75 7.18l7.73 6C44.43 38.01 46.98 31.91 46.98 24.55Z" />
      <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.9 23.9 0 0 0 0 21.56l7.98-6.19Z" transform="translate(0 4)" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.18 2.3-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" transform="translate(0 -4)" />
    </svg>
  );
}