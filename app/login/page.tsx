import { Suspense } from "react";
import Image from "next/image";
import { AuthBrand } from "@/components/auth/auth-brand";
import { AuthForm } from "@/components/auth/auth-form";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  return (
    <Suspense fallback={<main className="min-h-screen bg-background" />}>
      <LoginPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginPageContent({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const initialError = params.error === "google"
    ? "Google sign-in did not complete. Please try again."
    : params.error === "account"
      ? "This account is currently unavailable. Please contact the welfare office."
      : undefined;

  return (
    <main className="grid min-h-screen md:grid-cols-[minmax(320px,0.82fr)_1.18fr]">
      <aside className="relative isolate flex min-h-60 flex-col justify-between overflow-hidden bg-[var(--green-dark)] p-7 text-white md:min-h-screen md:p-10">
        <Image
          src="/login-community.jpg.jpg"
          alt=""
          fill
          priority
          sizes="(min-width: 768px) 40vw, 100vw"
          className="-z-10 object-cover opacity-30 mix-blend-luminosity"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#12251a]/90 via-[#183d28]/60 to-[#183d28]/25" />
        <AuthBrand className="relative z-10" />
        <div className="relative z-10 hidden max-w-sm md:block">
          <p className="text-4xl font-semibold leading-tight">
            Care for one another, faithfully.
          </p>
          <p className="mt-4 text-sm leading-6 text-white/70">
            A clear, accountable home for member welfare and contributions.
          </p>
        </div>
        <span className="relative z-10 text-xs text-white/60">
          Member care & ledger
        </span>
      </aside>
      <section className="flex items-center justify-center bg-background px-5 py-10 sm:px-8">
        <Card className="w-full max-w-md shadow-lg shadow-black/5">
          <CardHeader className="space-y-2 p-6 sm:p-8 sm:pb-6">
            <p className="text-xs font-semibold text-primary">WELCOME BACK</p>
            <h1 className="text-2xl font-semibold">Sign in to your account</h1>
            <CardDescription>Sign in with your email and password or continue with Google.</CardDescription>
          </CardHeader>
          <CardContent className="p-6 pt-0 sm:px-8 sm:pb-8">
            <AuthForm mode="login" initialError={initialError} />
          </CardContent>
        </Card>
      </section>
    </main>
  );
}