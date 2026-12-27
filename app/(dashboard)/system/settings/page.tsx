import { Database, Settings2, ShieldCheck } from "lucide-react";
import { OrganizationSettingsForm } from "@/components/admin/operations-forms";
import { EmptyState, PageHeader, StatCard } from "@/components/shared/welfare-ui";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const supabase = await createSupabaseServerClient();
  if (!isSupabaseConfigured() || !supabase) return <><PageHeader eyebrow="System" title="Settings" description="Configure church profile, currency, and system access." /><EmptyState icon={Database} title="Connect the welfare database" description="Configure Supabase and apply the operations migration to manage organization settings." /></>;

  const [{ data: settingsRow, error: settingsError }, { data: roles, error: rolesError }] = await Promise.all([
    supabase.from("organization_settings").select("setting_value, updated_at").eq("setting_key", "organization").maybeSingle(),
    supabase.from("roles").select("id, key, name").order("name"),
  ]);
  const settings = settingsRow?.setting_value as { organizationName?: string; currency?: string; fiscalYearStart?: string } | null;

  return (
    <>
      <PageHeader eyebrow="System" title="Settings" description="Manage organization details and review the permission roles available in the welfare system." />
      <section className="mb-5 grid gap-3 sm:grid-cols-2">
        <StatCard label="Permission roles" value={(roles ?? []).length.toLocaleString("en-GH")} note="Configured access profiles" icon={ShieldCheck} />
        <StatCard label="Configuration" value={settingsRow ? "Saved" : "Default"} note={settingsRow?.updated_at ? `Updated ${new Date(settingsRow.updated_at).toLocaleDateString("en-GH")}` : "No organization overrides"} icon={Settings2} />
      </section>
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_0.85fr]">
        {settingsError ? <EmptyState icon={Database} title="Settings table not ready" description="Apply supabase/migrations/202612030001_operations_workspace.sql before managing organization settings." /> : <OrganizationSettingsForm initial={{ organizationName: settings?.organizationName ?? "Faith Chapel Welfare", currency: settings?.currency ?? "GHS", fiscalYearStart: settings?.fiscalYearStart ?? "01-01" }} />}
        <Card>
          <CardHeader><CardTitle className="text-base">Roles & permissions</CardTitle><CardDescription>Permissions are enforced by Supabase row-level policies.</CardDescription></CardHeader>
          <CardContent>
            {rolesError ? <p className="text-sm text-muted-foreground">Role definitions could not be loaded.</p> : (roles ?? []).length ? <ul className="divide-y">{(roles ?? []).map((role) => <li key={role.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"><div><p className="text-sm font-medium">{role.name}</p><p className="mt-0.5 text-xs text-muted-foreground">{role.key}</p></div><Badge variant="outline">Role</Badge></li>)}</ul> : <p className="text-sm text-muted-foreground">No role definitions found.</p>}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
