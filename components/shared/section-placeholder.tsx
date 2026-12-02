import type { LucideIcon } from "lucide-react";
import { Database } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/shared/welfare-ui";

export function SectionPlaceholder({
  eyebrow,
  title,
  description,
  icon = Database,
}: {
  eyebrow: string;
  title: string;
  description: string;
  icon?: LucideIcon;
}) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} description={description} />
      <EmptyState
        icon={icon}
        title="No live records shown"
        description="This route is available, but its data workflow has not been connected yet. No sample records or balances are displayed."
      />
    </>
  );
}