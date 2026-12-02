import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";

const sections = {
  assistance: {
    title: "Welfare assistance",
    description:
      "Receive requests, review eligibility, and record approved welfare support.",
  },
  expenditure: {
    title: "Welfare expenditure",
    description:
      "Record authorized welfare expenses separately from contributions and member dues.",
  },
  notifications: {
    title: "Notifications",
    description:
      "Create announcements and target members by role or outstanding dues.",
  },
  reports: {
    title: "Welfare reports",
    description:
      "Review welfare contributions, payments, dues, credit, and operational summaries.",
  },
  settings: {
    title: "Settings",
    description:
      "Manage flat contribution policy, role permissions, and system preferences.",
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