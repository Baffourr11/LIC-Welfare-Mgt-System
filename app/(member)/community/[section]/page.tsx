import { notFound, redirect } from "next/navigation";
import MemberCommunityPage, { communitySections, type CommunitySection } from "@/components/church/member-community-page";

export default async function CommunitySectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (section === "giving") redirect("/my-finance?tab=giving");
  if (!communitySections.includes(section as (typeof communitySections)[number])) notFound();
  return <MemberCommunityPage section={section as CommunitySection} />;
}
