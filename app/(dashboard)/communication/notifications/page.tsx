import { Bell, Database } from "lucide-react";
import { NotificationComposer } from "@/components/admin/operations-forms";
import { EmptyState, PageHeader, StatCard } from "@/components/shared/welfare-ui";
import { Badge } from "@/components/ui/badge";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export default async function NotificationsPage() {
  const supabase = await createSupabaseServerClient();
  if (!isSupabaseConfigured() || !supabase) return <><PageHeader eyebrow="Communication" title="Notifications" description="Send important announcements to the church community." /><EmptyState icon={Database} title="Connect the welfare database" description="Configure Supabase and apply the operations migration to manage notifications." /></>;

  const [{ data: notifications, error }, { count: activeMembers }] = await Promise.all([
    supabase.from("notifications").select("id, title, body, created_at").order("created_at", { ascending: false }).limit(50),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "active"),
  ]);

  return (
    <>
      <PageHeader eyebrow="Communication" title="Notifications" description="Compose in-app announcements and review recent dispatches." />
      <section className="mb-5 grid gap-3 sm:grid-cols-2" aria-label="Notification summary">
        <StatCard label="Active audience" value={(activeMembers ?? 0).toLocaleString("en-GH")} note="Approved member accounts" icon={Bell} />
        <StatCard label="Announcements" value={(notifications ?? []).length.toLocaleString("en-GH")} note="Recent messages" icon={Database} />
      </section>
      {error ? <EmptyState icon={Database} title="Notifications unavailable" description="Apply the operations migration and check your notification permission." /> : (
        <div className="grid items-start gap-5 xl:grid-cols-[0.85fr_1.15fr]">
          <NotificationComposer />
          <section className="overflow-hidden rounded-xl bg-card shadow-[0_2px_8px_rgb(0_0_0/4%),_0_10px_28px_rgb(0_0_0/3%)]">
            <div className="border-b px-5 py-4"><h2 className="text-base font-semibold">Dispatch history</h2><p className="mt-1 text-sm text-muted-foreground">Announcements queued for active members</p></div>
            {(notifications ?? []).length ? <ul className="divide-y">
              {(notifications ?? []).map((notification) => <li key={notification.id} className="px-5 py-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="font-medium">{notification.title}</p><p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{notification.body}</p></div><Badge variant="secondary" className="shrink-0">In-app</Badge></div><p className="mt-3 text-xs text-muted-foreground">{new Date(notification.created_at).toLocaleString("en-GH", { dateStyle: "medium", timeStyle: "short" })}</p></li>)}
            </ul> : <div className="px-5 py-10"><EmptyState icon={Bell} title="No announcements yet" description="Your sent announcements will appear here." /></div>}
          </section>
        </div>
      )}
    </>
  );
}
