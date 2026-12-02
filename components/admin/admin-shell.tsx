"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  Banknote,
  Bell,
  BusFront,
  ChartNoAxesCombined,
  CircleHelp,
  HandHeart,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings2,
  UsersRound,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { signOutAction } from "@/app/actions/auth";
import Image from "next/image";

const navigation: { label: string; href: string; icon: LucideIcon; group: string }[] = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard, group: "Workspace" },
  { label: "Members", href: "/admin/members", icon: UsersRound, group: "Workspace" },
  { label: "Contributions", href: "/admin/contributions", icon: Banknote, group: "Ledger" },
  { label: "Payments", href: "/admin/payments", icon: ArrowLeftRight, group: "Ledger" },
  { label: "Outstanding", href: "/admin/outstanding", icon: CircleHelp, group: "Ledger" },
  { label: "Member credits", href: "/admin/credits", icon: Wallet, group: "Ledger" },
  { label: "Assistance", href: "/admin/assistance", icon: HandHeart, group: "Welfare operations" },
  { label: "Expenditure", href: "/admin/expenditure", icon: Banknote, group: "Welfare operations" },
  { label: "Notifications", href: "/admin/notifications", icon: Bell, group: "Communication" },
  { label: "Reports", href: "/admin/reports", icon: ChartNoAxesCombined, group: "Reporting" },
  { label: "Transport", href: "/transport", icon: BusFront, group: "Transport" },
  { label: "Settings", href: "/admin/settings", icon: Settings2, group: "System" },
];

function NavigationLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const groups = [...new Set(navigation.map((item) => item.group))];

  return (
    <nav className="space-y-6" aria-label="Welfare administration">
      {groups.map((group) => (
        <div key={group}>
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.13em] text-[#94a198]">{group}</p>
          <div className="space-y-1">
            {navigation.filter((item) => item.group === group).map(({ label, href, icon: Icon }) => {
              const active = pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={onNavigate}
                  className={cn(
                    "flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
                    active ? "bg-[var(--mint)] text-[var(--green-dark)]" : "text-[#68766d] hover:bg-[#f1f5f1] hover:text-[var(--foreground)]",
                  )}
                >
                  <Icon className="size-[17px] shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <Link href="/admin" className="flex items-end gap-2" aria-label="Faith Chapel Welfare home">
      <Image src="/LIC-logo.svg" alt="Faith Chapel Welfare" width={72} height={72} className="shrink-0" />
      <span className="mb-1">
        <span className="block text-sm font-bold leading-tight tracking-tight text-[var(--foreground)]">Faith Chapel</span>
        <span className="block text-sm font-bold leading-tight tracking-tight text-[var(--foreground)]">Welfare</span>
        <span className="mt-1 block text-[11px] text-[var(--muted)]">Member care & ledger</span>
      </span>
    </Link>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen md:h-screen md:overflow-hidden md:flex">
      <aside className="hidden w-[252px] shrink-0 overflow-y-auto border-r border-[var(--line)] bg-white px-4 py-6 md:block">
        <div className="mb-9 px-2"><Brand /></div>
        <NavigationLinks />
        <div className="mt-8 border-t border-[var(--line)] pt-5">
          <form action={signOutAction}>
            <button className="flex min-h-10 w-full items-center gap-3 rounded-md px-3 text-sm text-[var(--muted)] hover:bg-[#f1f5f1]" type="submit">
              <LogOut className="size-4" aria-hidden="true" /> Sign out
            </button>
          </form>
        </div>
      </aside>
      <div className="min-w-0 flex-1 md:h-screen md:overflow-hidden">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--line)] bg-white/95 px-4 backdrop-blur md:px-8">
          <div className="flex items-center gap-3 md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Open navigation"><Menu className="size-5" /></Button>
              </SheetTrigger>
              <SheetContent>
                <div className="mb-8 mt-1"><Brand /></div>
                <NavigationLinks />
              </SheetContent>
            </Sheet>
            <Brand />
          </div>
          <div className="hidden text-xs font-medium text-[var(--muted)] md:block">WELFARE OFFICE <span className="px-1 text-[#bcc7be]">/</span> ADMINISTRATION</div>
          <div className="flex items-center gap-3">
            {process.env.NEXT_PUBLIC_DEMO_MODE === "true" && <span className="rounded-full border border-[#ecd9b8] bg-[#fff7e9] px-2 py-1 text-[10px] font-bold uppercase text-[#81551a]">Demo data</span>}
            <span className="hidden text-xs text-[var(--muted)] sm:inline">Ghana Cedi · GH₵</span>
            <span className="grid size-9 place-items-center rounded-full bg-[#e6ede7] text-xs font-bold text-[var(--green-dark)]">WA</span>
          </div>
        </header>
        <main className="mx-auto h-[calc(100vh-4rem)] max-w-[1440px] overflow-y-auto px-4 py-7 pb-10 sm:px-6 md:px-8 md:py-9">
          {children}
        </main>
      </div>
    </div>
  );
}