import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";

export default function TransportLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--background)]" />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
