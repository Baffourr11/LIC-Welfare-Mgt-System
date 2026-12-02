import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";
import { ExportActions } from "@/components/shared/export-actions";
import { PageHeader } from "@/components/shared/welfare-ui";
import { demoWelfareRequests, demoWelfareExpenses, demoNotifications, isDemoMode } from "@/lib/demo";

const sections = {
  members: {
    title: "Members",
    description: "Review membership, approval status, and member account access.",
  },
  payments: {
    title: "Payments",
    description: "Review cash, mobile-money, and bank payments recorded to the ledger.",
  },
  outstanding: {
    title: "Outstanding dues",
    description: "Review open contribution obligations across active members.",
  },
  assistance: {
    title: "Welfare assistance",
    description: "Receive assistance requests, review eligibility, and record approved support using the welfare ledger.",
  },
  expenditure: {
    title: "Welfare expenditure",
    description: "Record authorized welfare expenses separately from contributions and member dues.",
  },
  notifications: {
    title: "Notifications",
    description: "Create member announcements and target outstanding dues, partial payments, or individual members.",
  },
  reports: {
    title: "Welfare reports",
    description: "Review contribution, payment, outstanding dues, credit, assistance, and notification summaries.",
  },
  settings: {
    title: "Settings",
    description: "Welfare access and system settings will be managed here.",
  },
} as const;

async function AdminSectionContent({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const content = sections[section as keyof typeof sections];
  if (!content) notFound();

  if (isDemoMode()) {
    if (section === "assistance") {
      return (
        <>
          <PageHeader
            eyebrow="Welfare operations"
            title={content.title}
            description={content.description}
          />
          <ExportActions
            filename="faith-chapel-assistance"
            rows={demoWelfareRequests.map((request) => ({
              Member: request.member,
              Request: request.details,
              Status: request.status,
              Date: new Date(request.created_at).toLocaleDateString("en-GH"),
            }))}
            printTargetId="assistance-table"
          />
          <div
            id="assistance-table"
            className="overflow-x-auto border border-[var(--line)] bg-white"
          >
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-[#f7f9f6] text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Request</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {demoWelfareRequests.map((request) => (
                  <tr key={request.id}>
                    <td className="px-4 py-3 font-medium">{request.member}</td>
                    <td className="px-4 py-3">{request.details}</td>
                    <td className="px-4 py-3 capitalize">{request.status}</td>
                    <td className="px-4 py-3">
                      {new Date(request.created_at).toLocaleDateString("en-GH")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      );
    }
    if (section === "expenditure") {
      return (
        <>
          <PageHeader
            eyebrow="Welfare operations"
            title={content.title}
            description={content.description}
          />
          <ExportActions
            filename="faith-chapel-expenditure"
            rows={demoWelfareExpenses.map((expense) => ({
              Description: expense.description,
              Amount_GHS: expense.amount / 100,
              Date: new Date(expense.created_at).toLocaleDateString("en-GH"),
            }))}
            printTargetId="expenditure-table"
          />
          <div
            id="expenditure-table"
            className="overflow-x-auto border border-[var(--line)] bg-white"
          >
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="bg-[#f7f9f6] text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {demoWelfareExpenses.map((expense) => (
                  <tr key={expense.id}>
                    <td className="px-4 py-3 font-medium">{expense.description}</td>
                    <td className="px-4 py-3">
                      {new Date(expense.created_at).toLocaleDateString("en-GH")}
                    </td>
                    <td className="px-4 py-3 text-right">
                      GH₵ {(expense.amount / 100).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      );
    }
    if (section === "notifications") {
      return (
        <>
          <PageHeader
            eyebrow="Communication"
            title={content.title}
            description={content.description}
          />
          <ExportActions
            filename="faith-chapel-notifications"
            rows={demoNotifications.map((notification) => ({
              Title: notification.title,
              Message: notification.body,
              Audience: notification.audience,
              Date: new Date(notification.created_at).toLocaleDateString("en-GH"),
            }))}
            printTargetId="notifications-table"
          />
          <div
            id="notifications-table"
            className="overflow-x-auto border border-[var(--line)] bg-white"
          >
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-[#f7f9f6] text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Audience</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {demoNotifications.map((notification) => (
                  <tr key={notification.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium">{notification.title}</p>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        {notification.body}
                      </p>
                    </td>
                    <td className="px-4 py-3">{notification.audience}</td>
                    <td className="px-4 py-3">
                      {new Date(notification.created_at).toLocaleDateString("en-GH")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      );
    }
    if (section === "reports") {
      const reportRows = [
        { Report: "Active members", Value: 18, Unit: "members" },
        { Report: "Collected this cycle", Value: 62000, Unit: "GHS minor" },
        { Report: "Outstanding dues", Value: 28000, Unit: "GHS minor" },
        { Report: "Available member credit", Value: 15000, Unit: "GHS minor" },
      ];
      return (
        <>
          <PageHeader
            eyebrow="Reporting"
            title={content.title}
            description={content.description}
          />
          <ExportActions
            filename="faith-chapel-welfare-report"
            rows={reportRows}
            printTargetId="welfare-report"
          />
          <div
            id="welfare-report"
            className="grid gap-4 lg:grid-cols-2"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {reportRows.map((row) => (
                <section
                  key={row.Report}
                  className="border-l-2 border-[var(--green)] bg-white p-5"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                    {row.Report}
                  </p>
                  <p className="mt-3 text-2xl font-semibold">
                    {row.Unit === "GHS minor"
                      ? `GH₵ ${(row.Value / 100).toFixed(2)}`
                      : row.Value}
                  </p>
                </section>
              ))}
            </div>
            <section className="border border-[var(--line)] bg-white p-5">
              <h2 className="text-sm font-semibold">Contribution position</h2>
              <div className="mt-5 space-y-4">
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span>Collected</span>
                    <span>69%</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-[#edf0ed]">
                    <div className="h-full w-[69%] rounded-full bg-[var(--green)]" />
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span>Outstanding</span>
                    <span>31%</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-[#edf0ed]">
                    <div className="h-full w-[31%] rounded-full bg-[var(--coral)]" />
                  </div>
                </div>
                <div
                  className="mx-auto mt-7 size-36 rounded-full"
                  style={{
                    background:
                      "conic-gradient(#2f6847 0 69%, #c95d43 69% 100%)",
                  }}
                >
                  <div className="m-9 size-18 rounded-full bg-white" />
                </div>
              </div>
            </section>
          </div>
        </>
      );
    }
    if (section === "settings") {
      const settingsRows = [
        {
          Setting: "Flat contribution rate",
          Value: "GH₵50.00 per active member",
        },
        {
          Setting: "Member registration",
          Value: "Email/password; pending until approved",
        },
        {
          Setting: "Available credit",
          Value: "Member selects use; never auto-applied",
        },
        {
          Setting: "Bus bookings",
          Value: "Request-based with manager approval",
        },
        {
          Setting: "General church finance",
          Value: "Excluded from welfare ledger",
        },
      ];
      return (
        <>
          <PageHeader
            eyebrow="System"
            title={content.title}
            description={content.description}
          />
          <ExportActions
            filename="faith-chapel-system-settings"
            rows={settingsRows}
            printTargetId="system-settings"
          />
          <div
            id="system-settings"
            className="divide-y divide-[var(--line)] border-y border-[var(--line)] bg-white"
          >
            {settingsRows.map((row) => (
              <div
                key={row.Setting}
                className="flex items-start justify-between gap-4 px-4 py-4"
              >
                <p className="text-sm font-medium">{row.Setting}</p>
                <p className="max-w-md text-right text-sm text-[var(--muted)]">
                  {row.Value}
                </p>
              </div>
            ))}
          </div>
        </>
      );
    }
  }

  return (
    <SectionPlaceholder
      eyebrow="Welfare administration"
      title={content.title}
      description={content.description}
    />
  );
}

export default function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-52" />}>
      <AdminSectionContent params={params} />
    </Suspense>
  );
}