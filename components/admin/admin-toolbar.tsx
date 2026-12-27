"use client";

import * as Dialog from "@radix-ui/react-dialog";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft,
  Banknote,
  Bell,
  CalendarPlus,
  ChevronDown,
  Command,
  HandHeart,
  Plus,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const destinations = [
  { group: "Workspace", label: "Overview", href: "/", terms: "dashboard analytics" },
  { group: "Workspace", label: "Members", href: "/members", terms: "people directory" },
  { group: "Ledger", label: "Contributions", href: "/ledger/contributions", terms: "cycles dues assessments" },
  { group: "Ledger", label: "Payments", href: "/ledger/payments", terms: "receipts transactions" },
  { group: "Ledger", label: "Outstanding", href: "/ledger/outstanding", terms: "arrears balances" },
  { group: "Ledger", label: "Member credits", href: "/ledger/member-credits", terms: "wallet advances" },
  { group: "Welfare", label: "Assistance", href: "/welfare/assistance", terms: "cases requests" },
  { group: "Welfare", label: "Expenditure", href: "/welfare/expenditure", terms: "expenses vouchers" },
  { group: "Communication", label: "Notifications", href: "/communication/notifications", terms: "broadcast messages" },
  { group: "Reporting", label: "Reports", href: "/reporting/reports", terms: "exports statements" },
  { group: "Transport", label: "Transport", href: "/transport", terms: "buses routes bookings" },
  { group: "Community", label: "Church life", href: "/church-life", terms: "events attendance giving pledges volunteers pastoral rooms facilities" },
  { group: "System", label: "Settings", href: "/system/settings", terms: "roles preferences" },
];

const actions = [
  { label: "Record payment", href: "/ledger/payments", icon: Banknote },
  { label: "New contribution assessment", href: "/ledger/contributions", icon: CalendarPlus },
  { label: "Log welfare assistance", href: "/welfare/assistance", icon: HandHeart },
  { label: "Record expenditure", href: "/welfare/expenditure", icon: ArrowDownLeft },
  { label: "Send notification", href: "/communication/notifications", icon: Bell },
  { label: "Create church event", href: "/church-life#events", icon: CalendarPlus },
];

type SearchRecord = { kind: string; label: string; detail: string; href: string };

function CommandSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [recordResults, setRecordResults] = useState<SearchRecord[]>([]);
  const deferredQuery = useDeferredValue(query);
  const router = useRouter();
  const routeResults = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return destinations;
    return destinations.filter((item) => `${item.label} ${item.group} ${item.terms}`.toLowerCase().includes(search));
  }, [query]);

  useEffect(() => {
    const search = deferredQuery.trim();
    if (search.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(search)}`, { signal: controller.signal })
        .then((response) => response.ok ? response.json() : { results: [] })
        .then((payload: { results?: SearchRecord[] }) => setRecordResults(payload.results ?? []))
        .catch((error: unknown) => {
          if (error instanceof Error && error.name !== "AbortError") setRecordResults([]);
        });
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [deferredQuery]);

  const results = query.trim().length >= 2 && deferredQuery === query
    ? [...routeResults, ...recordResults]
    : routeResults;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
      }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  function navigate(href: string) {
    setOpen(false);
    setQuery("");
    router.push(href);
  }

  return (
    <>
      <Button variant="ghost" size="sm" aria-label="Search the welfare workspace" title="Search" className="w-9 shrink-0 justify-center gap-2 rounded-lg bg-muted/70 px-0 text-muted-foreground hover:bg-muted sm:w-64 sm:justify-start sm:px-2.5" onClick={() => setOpen(true)}>
        <Search className="size-4" aria-hidden="true" />
        <span className="hidden flex-1 text-left sm:block">Search anything...</span>
        <kbd className="hidden items-center gap-0.5 rounded border bg-muted px-1.5 py-0.5 text-[10px] sm:inline-flex"><Command className="size-3" />K</kbd>
      </Button>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed left-1/2 top-[16vh] z-50 w-[min(92vw,560px)] -translate-x-1/2 overflow-hidden rounded-xl border-0 bg-popover text-popover-foreground shadow-2xl focus:outline-none">
            <Dialog.Title className="sr-only">Search the welfare workspace</Dialog.Title>
            <div className="flex items-center gap-3 border-b px-4">
              <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <Input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search members, payments, cases or routes..." className="h-12 border-0 bg-transparent px-0 shadow-none ring-0 focus-visible:ring-0" />
              <kbd className="rounded border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">ESC</kbd>
            </div>
            <div className="max-h-[min(58vh,440px)] overflow-y-auto p-2">
              <p className="px-2 pb-2 pt-1 text-[11px] font-semibold text-muted-foreground">JUMP TO</p>
              {results.length ? results.map((item) => (
                <button key={"kind" in item ? `${item.kind}-${item.href}` : item.href} type="button" onClick={() => navigate(item.href)} className="flex w-full items-center gap-3 rounded-md px-2.5 py-2.5 text-left text-sm transition-colors hover:bg-accent">
                  <span className="grid size-8 place-items-center rounded-md bg-muted/70"><Search className="size-3.5 text-muted-foreground" aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium">{item.label}</span>{"detail" in item && <span className="mt-0.5 block truncate text-xs text-muted-foreground">{item.detail}</span>}</span>
                  <span className="text-xs text-muted-foreground">{"kind" in item ? item.kind : item.group}</span>
                </button>
              )) : <p className="px-3 py-8 text-center text-sm text-muted-foreground">No matching pages.</p>}
            </div>
            <div className="flex items-center gap-4 border-t bg-muted/40 px-4 py-2 text-[10px] text-muted-foreground"><span>↑↓ Navigate</span><span>↵ Open</span><span>ESC Close</span></div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

export function AdminToolbar() {
  return (
    <div className="flex min-w-0 items-center gap-2 sm:gap-3">
      <CommandSearch />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" className="shrink-0 gap-1.5"><Plus className="size-4" /><span className="hidden sm:inline">Quick action</span><ChevronDown className="hidden size-3.5 sm:block" /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64 border-0">
          <p className="px-2.5 pb-1 pt-1.5 text-[11px] font-semibold text-muted-foreground">CREATE NEW</p>
          {actions.map(({ label, href, icon: Icon }) => (
            <DropdownMenuItem key={label} asChild>
              <Link href={href}><Icon className="size-4 text-muted-foreground" aria-hidden="true" />{label}</Link>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild><Link href="/members"><Plus className="size-4 text-muted-foreground" aria-hidden="true" />Add member</Link></DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ThemeToggle />
    </div>
  );
}