import Link from "next/link";
import { Clock3 } from "lucide-react";
import { AuthBrand } from "@/components/auth/auth-brand";
import { Button } from "@/components/ui/button";

export default function PendingApprovalPage() {
  return (
    <main className="grid min-h-screen place-items-center px-5 py-12">
      <section className="ui-panel w-full max-w-lg p-7 sm:p-10">
        <span className="grid size-12 place-items-center rounded-lg border border-[#efdfc5] bg-[#fff5e6] text-[#80531b]"><Clock3 className="size-6" /></span>
        <AuthBrand className="mb-6" />
        <h1 className="mt-3 text-3xl font-semibold leading-tight">Member access is unavailable</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">New member accounts no longer require administrator approval. If you still cannot access your account, contact the welfare office for help.</p>
        <Button asChild variant="outline" className="mt-7"><Link href="/login">Return to sign in</Link></Button>
      </section>
    </main>
  );
}