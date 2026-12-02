import { HandHeart } from "lucide-react";
import { AuthForm } from "@/components/auth/auth-form";

export default function RegisterPage() {
  return (
    <main className="grid min-h-screen md:grid-cols-[minmax(280px,0.8fr)_1.2fr]">
      <aside className="flex min-h-52 flex-col justify-between bg-[var(--green-dark)] p-7 text-white md:min-h-screen md:p-10">
        <div className="flex items-center gap-3"><HandHeart className="size-7" /><span className="font-semibold">Faith Chapel Welfare</span></div>
        <div className="hidden max-w-sm md:block"><p className="font-serif text-4xl leading-tight">A community that looks after its own.</p><p className="mt-4 text-sm leading-6 text-white/70">Create your member account to get started.</p></div>
        <span className="text-xs text-white/60">Member care & ledger</span>
      </aside>
      <section className="flex items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <p className="text-xs font-bold uppercase text-[var(--green)]">Member registration</p>
          <h1 className="mt-2 font-serif text-3xl">Create your account</h1>
          <p className="mb-7 mt-2 text-sm leading-6 text-[var(--muted)]">Your membership will be available after welfare admin approval.</p>
          <AuthForm mode="register" />
        </div>
      </section>
    </main>
  );
}