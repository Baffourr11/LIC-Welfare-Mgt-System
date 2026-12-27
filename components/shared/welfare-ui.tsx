import { ArrowDownLeft, ArrowUpRight, CircleHelp } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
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
    <div className="mb-6">
      {eyebrow && <p className="mb-1.5 text-[11px] font-semibold uppercase text-muted-foreground">{eyebrow}</p>}
      <h1 className="text-2xl font-semibold leading-tight text-foreground sm:text-[28px]">{title}</h1>
      {description && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>}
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
  icon: Icon,
}: {
  label: string;
  value: ReactNode;
  trend?: "up" | "down";
  note?: string;
  icon?: LucideIcon;
}) {
  const TrendIcon = trend === "up" ? ArrowUpRight : ArrowDownLeft;
  return (
    <Card className="relative overflow-hidden">
      <CardHeader className="flex-row items-start justify-between space-y-0 p-5 pb-2">
        <CardDescription className="text-xs font-medium text-muted-foreground">{label}</CardDescription>
        {Icon ? <Icon aria-hidden="true" className="size-4 text-muted-foreground" /> : trend && <TrendIcon aria-hidden="true" className="size-4 text-primary" />}
      </CardHeader>
      <CardContent className="px-5 pb-5 pt-1">
        <p className="text-2xl font-semibold text-card-foreground">{value}</p>
        {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
      </CardContent>
    </Card>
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
    <Card className="flex min-h-52 flex-col items-center justify-center border-dashed bg-card/80 px-6 py-10 text-center shadow-none">
      <span className="mb-4 grid size-11 place-items-center rounded-lg bg-[var(--mint)] text-[var(--green)]">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <h2 className="text-base font-semibold text-[var(--foreground)]">{title}</h2>
      <p className="mt-1 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>
    </Card>
  );
}

type Status = "pending" | "active" | "suspended" | "open" | "closed" | "approved" | "rejected" | "cancelled";

export function StatusBadge({ status }: { status: Status }) {
  const classes = {
    pending: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    active: "border-primary/20 bg-primary/10 text-primary",
    suspended: "border-destructive/25 bg-destructive/10 text-destructive",
    open: "border-primary/20 bg-primary/10 text-primary",
    closed: "border-border bg-muted text-muted-foreground",
    approved: "border-primary/20 bg-primary/10 text-primary",
    rejected: "border-destructive/25 bg-destructive/10 text-destructive",
    cancelled: "border-border bg-muted text-muted-foreground",
  };
  return <Badge className={classes[status]}>{status}</Badge>;
}
