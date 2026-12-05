import { Suspense } from "react";
import { notFound } from "next/navigation";
import { redirect } from "next/navigation";

const destinations = {
  assistance: "/welfare/assistance",
  expenditure: "/welfare/expenditure",
  notifications: "/communication/notifications",
  reports: "/reporting/reports",
  settings: "/system/settings",
} as const;

async function AdminSectionContent({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const destination = destinations[section as keyof typeof destinations];
  if (!destination) notFound();
  return redirect(destination);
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