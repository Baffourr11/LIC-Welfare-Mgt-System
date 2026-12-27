import Image from "next/image";
import { AuthBrand } from "@/components/auth/auth-brand";
import { AuthForm } from "@/components/auth/auth-form";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";

export default function RegisterPage() {
  return (
    <main className="grid min-h-screen md:grid-cols-[minmax(320px,0.82fr)_1.18fr]">
      <aside className="relative isolate flex min-h-60 flex-col justify-between overflow-hidden bg-[var(--green-dark)] p-7 text-white md:min-h-screen md:p-10">
        <Image src="/login-community.jpg.jpg" alt="" fill priority sizes="(min-width: 768px) 42vw, 100vw" className="-z-10 object-cover opacity-30 mix-blend-luminosity" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#12251a]/90 via-[#183d28]/60 to-[#183d28]/25" />
        <AuthBrand />
        <div className="hidden max-w-sm md:block"><p className="text-4xl font-semibold leading-tight">A community that looks after its own.</p><p className="mt-4 text-sm leading-6 text-white/70">Create your member account to get started.</p></div>
        <span className="text-xs text-white/60">Member care & ledger</span>
      </aside>
      <section className="flex items-center justify-center bg-background px-5 py-10 sm:px-8">
        <Card className="w-full max-w-md shadow-lg shadow-black/5">
          <CardHeader className="space-y-2 p-6 sm:p-8 sm:pb-6">
            <p className="text-xs font-semibold text-primary">MEMBER REGISTRATION</p>
            <h1 className="text-2xl font-semibold">Create your account</h1>
            <CardDescription>Add a phone number to create your account and access the member dashboard. No administrator approval is required.</CardDescription>
          </CardHeader>
          <CardContent className="p-6 pt-0 sm:px-8 sm:pb-8">
            <AuthForm mode="register" />
          </CardContent>
        </Card>
      </section>
    </main>
  );
}