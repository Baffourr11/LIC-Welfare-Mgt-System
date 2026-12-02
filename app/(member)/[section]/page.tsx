import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";

const sections = {
  profile: { title: "Profile", description: "View and maintain member profile information." },
  notifications: { title: "Notifications", description: "View welfare announcements and account notifications." },
  buses: { title: "Bus schedules", description: "View available bus schedules and seat capacity." },
  bookings: { title: "My bookings", description: "View and manage your bus booking requests." },
} as const;

async function MemberSectionContent({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const content = sections[section as keyof typeof sections];
  if (!content) notFound();
  return <SectionPlaceholder eyebrow="Member services" title={content.title} description={content.description} />;
}

export default function MemberSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-52" />}>
      <MemberSectionContent params={params} />
    </Suspense>
  );
}