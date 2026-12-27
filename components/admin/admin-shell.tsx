"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Banknote,
  BusFront,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  CalendarDays,
  HandHeart,
  LayoutDashboard,
  Menu,
  Settings2,
  UsersRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { AdminToolbar } from "@/components/admin/admin-toolbar";
import { AccountMenu } from "@/components/shared/account-menu";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const navigation: { label: string; href: string; icon: LucideIcon; group: string }[] = [
  { label: "Overview", href: "/", icon: LayoutDashboard, group: "Workspace" },
  { label: "Members", href: "/members", icon: UsersRound, group: "Workspace" },
  { label: "Finance", href: "/finance", icon: Banknote, group: "Ledger" },
  { label: "Assistance", href: "/welfare/assistance", icon: HandHeart, group: "Welfare operations" },
  { label: "Expenditure", href: "/welfare/expenditure", icon: Banknote, group: "Welfare operations" },
  { label: "Notifications", href: "/communication/notifications", icon: HandHeart, group: "Communication" },
  { label: "Reports", href: "/reporting/reports", icon: LayoutDashboard, group: "Reporting" },
  { label: "Transport", href: "/transport", icon: BusFront, group: "Transport" },
  { label: "Church life", href: "/church-life", icon: CalendarDays, group: "Community" },
  { label: "Settings", href: "/system/settings", icon: Settings2, group: "System" },
];

function NavigationLinks({ onNavigate, collapsed = false }: { onNavigate?: () => void; collapsed?: boolean }) {
  const pathname = usePathname();
  const currentPath = normalizeAdminPath(pathname);
  const groups = [...new Set(navigation.map((item) => item.group))];

  return (
    <nav className="space-y-5" aria-label="Welfare administration">
      {groups.map((group) => (
        <div key={group}>
          {!collapsed && <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase text-muted-foreground">{group}</p>}
          <div className="space-y-1">
            {navigation.filter((item) => item.group === group).map(({ label, href, icon: Icon }) => {
              const active = href === "/" ? currentPath === "/" : currentPath === href || currentPath.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={onNavigate}
                  title={collapsed ? label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-9 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
                    active ? "bg-[var(--green)] text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    collapsed && "justify-center px-0",
                  )}
                >
                  <Icon className="size-[17px] shrink-0" aria-hidden="true" />
                  {!collapsed && <span>{label}</span>}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

function normalizeAdminPath(pathname: string) {
  return pathname.replace(/^\/admin(?=\/|$)/, "") || "/";
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className={cn("flex items-center", compact ? "justify-center" : "gap-2.5")} aria-label="Faith Chapel Welfare home">
      <span className="grid size-10 shrink-0 place-items-center rounded-md p-1.5">
        <Image src="/LIC-logo.svg" alt="Faith Chapel Welfare" width={40} height={40} className="shrink-0" />
      </span>
      {!compact && <span>
        <span className="block text-sm font-bold leading-tight text-foreground">Faith Chapel</span>
        <span className="block text-sm font-bold leading-tight text-foreground">Welfare</span>
        <span className="mt-1 block text-[11px] text-muted-foreground">Member care & ledger</span>
      </span>}
    </Link>
  );
}

function BrandMark() {
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-md p-1.5">
      <Image src="/LIC-logo.svg" alt="" width={40} height={40} className="shrink-0" />
    </span>
  );
}

export function AdminShell({
  children,
  accountName,
  accountEmail,
}: {
  children: React.ReactNode;
  accountName: string;
  accountEmail: string;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const currentPath = normalizeAdminPath(pathname);
  const currentDestination = navigation
    .filter((item) => currentPath === item.href || (item.href !== "/" && currentPath.startsWith(`${item.href}/`)))
    .sort((first, second) => second.href.length - first.href.length)[0];
  const currentLabel = currentPath === "/"
    ? "Welfare workspace"
    : currentDestination?.label ?? currentPath.split("/").filter(Boolean).at(-1)?.replaceAll("-", " ") ?? "Workspace";
  return (
    <div className="min-h-screen bg-background md:flex md:h-screen md:overflow-hidden">
      <aside className={cn("sticky top-0 hidden h-screen shrink-0 flex-col bg-card px-3 py-5 transition-[width] duration-200 md:flex", collapsed ? "w-[72px]" : "w-[232px]")}>
        <div className={cn("sticky top-0 z-10 mb-7 flex shrink-0 items-center bg-card", collapsed ? "justify-center" : "justify-between px-1")}>
          {collapsed ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <ChevronsRight className="size-5" />
            </Button>
          ) : (
            <>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button type="button" title="Organization switcher" className="flex min-w-0 items-center gap-2 rounded-md p-1.5 text-left hover:bg-muted">
                    <BrandMark />
                    <span className="min-w-0"><span className="block truncate text-xs font-semibold">Faith Chapel</span><span className="block text-[10px] text-muted-foreground">Welfare office</span></span>
                    <ChevronDown className="ml-auto size-3.5 text-muted-foreground" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                  <DropdownMenuItem asChild><Link href="/system/settings"><Settings2 className="size-4" />Organization profile</Link></DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setCollapsed(true)}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
              >
                <ChevronsLeft className="size-4" />
              </Button>
            </>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <NavigationLinks collapsed={collapsed} />
        </div>
      </aside>
      <div className="min-w-0 flex-1 md:h-screen md:overflow-hidden">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 bg-card/95 px-4 shadow-[0_4px_18px_rgb(0_0_0/3%)] backdrop-blur-md md:px-7">
          <div className="flex shrink-0 items-center gap-2 md:hidden sm:gap-3">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Open navigation"><Menu className="size-5" /></Button>
              </SheetTrigger>
                <SheetContent>
                <div className="mb-8 mt-1"><Brand /></div>
                <NavigationLinks />
              </SheetContent>
            </Sheet>
            <Brand compact />
          </div>
          <nav className="hidden min-w-0 flex-1 items-center gap-2 text-sm text-muted-foreground md:flex" aria-label="Breadcrumb">
            <Link href="/" className="shrink-0 hover:text-foreground">Faith Chapel</Link>
            {currentPath !== "/" && <span aria-hidden="true" className="text-border">/</span>}
            <span aria-current="page" className="truncate font-medium text-foreground">{currentLabel}</span>
          </nav>
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
            <AdminToolbar />
            <AccountMenu name={accountName} email={accountEmail} profileHref="/admin/profile" />
          </div>
        </header>
        <main className="mx-auto h-[calc(100vh-3.5rem)] max-w-[1600px] overflow-y-auto px-4 py-6 pb-10 sm:px-6 md:px-7 md:py-7">
          {children}
        </main>
      </div>
    </div>
  );
}
