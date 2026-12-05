"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type MonthlyCollection = { month: string; amount: number };
type MemberStatus = { name: string; value: number; color: string };

const numberFormat = new Intl.NumberFormat("en-GH", { maximumFractionDigits: 0 });
const currencyFormat = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
  currencyDisplay: "narrowSymbol",
  maximumFractionDigits: 0,
});

export function CollectionsChart({ data }: { data: MonthlyCollection[] }) {
  const hasActivity = data.some((month) => month.amount > 0);

  if (!hasActivity) {
    return (
      <div className="grid h-[250px] place-items-center rounded-md border border-dashed bg-muted/30 px-5 text-center text-sm text-muted-foreground">
        Recorded contributions from the last six months will appear here.
      </div>
    );
  }

  return (
    <div className="h-[250px] w-full" aria-label="Contribution totals for the last six months">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#e7ebe7" strokeDasharray="3 3" />
          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#758078", fontSize: 12 }} dy={8} />
          <YAxis axisLine={false} tickLine={false} tick={{ fill: "#758078", fontSize: 11 }} tickFormatter={(value: number) => numberFormat.format(value)} />
          <Tooltip
            cursor={{ fill: "#f2f6f2" }}
            formatter={(value) => [currencyFormat.format(Number(value)), "Collected"]}
            contentStyle={{ border: "1px solid #dfe6e0", borderRadius: 8, boxShadow: "0 6px 20px rgb(24 37 29 / 8%)" }}
          />
          <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={38} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MemberStatusChart({ data }: { data: MemberStatus[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  if (total === 0) {
    return (
      <div className="grid h-[250px] place-items-center rounded-md border border-dashed bg-muted/30 px-5 text-center text-sm text-muted-foreground">
        Member status totals will appear after accounts are added.
      </div>
    );
  }

  return (
    <div className="grid min-h-[250px] items-center gap-2 sm:grid-cols-[1fr_0.9fr]">
      <div className="h-[220px] min-w-0" aria-label="Member status distribution">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={58} outerRadius={82} paddingAngle={3} stroke="none">
              {data.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
            </Pie>
            <Tooltip
              formatter={(value) => [numberFormat.format(Number(value)), "Members"]}
              contentStyle={{ border: "1px solid #dfe6e0", borderRadius: 8, boxShadow: "0 6px 20px rgb(24 37 29 / 8%)" }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="space-y-3 px-2 pb-2 sm:px-0">
        {data.map((entry) => (
          <li key={entry.name} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
              <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: entry.color }} aria-hidden="true" />
              {entry.name}
            </span>
            <span className="font-semibold tabular-nums text-foreground">{numberFormat.format(entry.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}