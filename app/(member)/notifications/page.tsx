import { Bell, Database } from "lucide-react";
import { EmptyState, PageHeader, StatCard } from "@/components/shared/welfare-ui";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getMemberLedger } from "@/lib/welfare/queries";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export default async function MemberNotificationsPage() {
  const account = await getMemberLedger();
  const supabase = await createSupabaseServerClient();
  if (!isSupabaseConfigured() || !supabase || !account) return <><PageHeader eyebrow="Member services" title="Notifications" description="Church updates and messages sent to your member account." /><EmptyState icon={Database} title="Notifications unavailable" description="Sign in with an active member account after Supabase is configured." /></>;

  const { data: logs, error } = await supabase.from("notification_logs").select("id, status, created_at, notifications(title, body, created_at)").eq("member_id", account.memberId).order("created_at", { ascending: false }).limit(100);
  if (error) return <><PageHeader eyebrow="Member services" title="Notifications" description="Church updates and messages sent to your member account." /><EmptyState icon={Database} title="Notifications are not ready" description="Apply the latest operations migration to enable your member notification inbox." /></>;

  return (
    <>
      <PageHeader eyebrow={`Member ${account.membershipNumber}`} title="Notifications" description="Church updates and messages sent to your member account." />
      <section className="mb-5 grid gap-3 sm:grid-cols-2"><StatCard label="Inbox messages" value={(logs ?? []).length.toLocaleString("en-GH")} note="Recent in-app notices" icon={Bell} /><StatCard label="Latest update" value={logs?.length ? new Date(logs[0].created_at).toLocaleDateString("en-GH", { dateStyle: "medium" }) : "—"} note="Most recent message" icon={Database} /></section>
      {(logs ?? []).length ? <div className="space-y-3">{logs?.map((log) => { const notification = Array.isArray(log.notifications) ? log.notifications[0] : log.notifications; return <Card key={log.id} className="p-5"><div className="flex items-start justify-between gap-4"><div><h2 className="text-base font-semibold">{notification?.title ?? "Welfare update"}</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{notification?.body ?? ""}</p></div><Badge variant="secondary" className="capitalize">{log.status}</Badge></div><p className="mt-4 text-xs text-muted-foreground">{new Date(notification?.created_at ?? log.created_at).toLocaleString("en-GH", { dateStyle: "medium", timeStyle: "short" })}</p></Card>; })}</div> : <EmptyState icon={Bell} title="You are all caught up" description="Welfare announcements and account updates will appear here." />}
    </>
  );
}
