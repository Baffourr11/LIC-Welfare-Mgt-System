import Link from "next/link";
import { Clock3, HandHeart } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PendingApprovalPage() {
  return (
    <main className="grid min-h-screen place-items-center px-5 py-12">
      <section className="w-full max-w-lg border border-[var(--line)] bg-white p-7 sm:p-10">
        <span className="grid size-12 place-items-center rounded-md bg-[#fff1d9] text-[#81551a]"><Clock3 className="size-6" /></span>
        <p className="mt-6 flex items-center gap-2 text-sm font-semibold text-[var(--green)]"><HandHeart className="size-4" /> Faith Chapel Welfare</p>
        <h1 className="mt-3 font-serif text-3xl">Your account is awaiting approval</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">Your registration has been received. A welfare administrator must approve your membership before you can access member services.</p>
        <Button asChild variant="outline" className="mt-7"><Link href="/login">Return to sign in</Link></Button>
      </section>
    </main>
  );
}