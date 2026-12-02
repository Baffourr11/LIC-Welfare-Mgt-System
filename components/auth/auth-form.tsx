"use client";

import Link from "next/link";
import { useActionState } from "react";
import { KeyRound, UserRoundPlus } from "lucide-react";
import { registerAction, signInAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const [state, formAction, pending] = useActionState(
    isRegister ? registerAction : signInAction,
    {},
  );

  return (
    <form action={formAction} className="space-y-4">
      {isRegister && (
        <>
          <label className="block space-y-1.5 text-sm font-medium" htmlFor="full_name">
            Full name
            <Input id="full_name" name="full_name" autoComplete="name" required />
          </label>
          <label className="block space-y-1.5 text-sm font-medium" htmlFor="phone">
            Phone <span className="font-normal text-[var(--muted)]">(optional)</span>
            <Input id="phone" name="phone" type="tel" autoComplete="tel" />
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
      <Button className="w-full" disabled={pending}>
        {isRegister ? <UserRoundPlus className="size-4" /> : <KeyRound className="size-4" />}
        {pending ? "Please wait..." : isRegister ? "Create account" : "Sign in"}
      </Button>
      <p className="pt-1 text-center text-sm text-[var(--muted)]">
        {isRegister ? "Already registered? " : "New to Faith Chapel Welfare? "}
        <Link className="font-semibold text-[var(--green)] underline-offset-4 hover:underline" href={isRegister ? "/login" : "/register"}>
          {isRegister ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}