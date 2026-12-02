import { ArrowDownLeft, ArrowUpRight, CircleHelp } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-7">
      {eyebrow && <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-[var(--green)]">{eyebrow}</p>}
      <h1 className="font-serif text-3xl leading-tight text-[var(--foreground)] sm:text-4xl">{title}</h1>
      {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">{description}</p>}
    </div>
  );
}

export function MoneyText({
  amountMinor,
  currency = "GHS",
  className,
  compact = false,
}: {
  amountMinor: number;
  currency?: string;
  className?: string;
  compact?: boolean;
}) {
  const formatted = new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);

  return <span className={cn("tabular-nums", className)}>{compact ? formatted.replace("GH₵", "GH₵") : formatted}</span>;
}

export function StatCard({
  label,
  value,
  trend,
  note,
}: {
  label: string;
  value: ReactNode;
  trend?: "up" | "down";
  note?: string;
}) {
  const TrendIcon = trend === "up" ? ArrowUpRight : ArrowDownLeft;
  return (
    <section className="border-l-2 border-[var(--green)] bg-white px-5 py-4 shadow-[0_1px_2px_#18221c0a]">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">{label}</p>
        {trend && <TrendIcon aria-hidden="true" className="size-4 text-[var(--green)]" />}
      </div>
      <p className="mt-4 text-2xl font-semibold tracking-tight text-[var(--foreground)]">{value}</p>
      {note && <p className="mt-1 text-xs text-[var(--muted)]">{note}</p>}
    </section>
  );
}

export function EmptyState({
  title,
  description,
  icon: Icon = CircleHelp,
}: {
  title: string;
  description: string;
  icon?: typeof CircleHelp;
}) {
  return (
    <div className="flex min-h-52 flex-col items-center justify-center border border-dashed border-[var(--line)] bg-white/70 px-6 py-10 text-center">
      <span className="mb-4 grid size-11 place-items-center rounded-full bg-[var(--mint)] text-[var(--green)]">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <h2 className="text-base font-semibold text-[var(--foreground)]">{title}</h2>
      <p className="mt-1 max-w-md text-sm leading-6 text-[var(--muted)]">{description}</p>
    </div>
  );
}

export function StatusBadge({ status }: { status: "pending" | "active" | "suspended" | "open" | "closed" }) {
  const classes = {
    pending: "bg-[#fff1d9] text-[#81551a]",
    active: "bg-[var(--mint)] text-[var(--green-dark)]",
    suspended: "bg-[#fae7e2] text-[#914331]",
    open: "bg-[var(--mint)] text-[var(--green-dark)]",
    closed: "bg-[#edf0ed] text-[#58645c]",
  };
  return <Badge className={classes[status]}>{status}</Badge>;
}