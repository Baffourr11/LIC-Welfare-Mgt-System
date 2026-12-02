import Image from "next/image";
import { AuthForm } from "@/components/auth/auth-form";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen md:grid-cols-[minmax(280px,0.8fr)_1.2fr]">
      <aside className="relative isolate flex min-h-52 flex-col justify-between overflow-hidden bg-[var(--green-dark)] p-7 text-white md:min-h-screen md:p-10">
        <Image
          src="/login-community.jpg.jpg"
          alt=""
          fill
          priority
          sizes="(min-width: 768px) 40vw, 100vw"
          className="-z-10 object-cover opacity-30 mix-blend-luminosity"
        />
        <div className="absolute inset-0 -z-10 bg-[var(--green-dark)]/55" />
        <div className="relative z-10 flex items-end gap-2">
          <Image
            src="/LIC-logo.svg"
            alt="Faith Chapel Welfare"
            width={72}
            height={72}
            className="shrink-0"
          />
          <span className="mb-1 text-base font-semibold leading-tight">
            Faith Chapel
            <br />
            Welfare
          </span>
        </div>
        <div className="relative z-10 hidden max-w-sm md:block">
          <p className="font-serif text-4xl leading-tight">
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
      <section className="flex items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <p className="text-xs font-bold uppercase text-[var(--green)]">
            Welcome back
          </p>
          <h1 className="mt-2 font-serif text-3xl">
            Sign in to your account
          </h1>
          <p className="mb-7 mt-2 text-sm leading-6 text-[var(--muted)]">
            Use your registered email and password.
          </p>
          <AuthForm mode="login" />
        </div>
      </section>
    </main>
  );
}