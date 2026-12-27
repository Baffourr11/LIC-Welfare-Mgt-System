import AdminDashboard from "@/app/admin/page";
import ContributionsPage from "@/app/admin/contributions/page";
import CreditsPage from "@/app/admin/credits/page";
import OutstandingPage from "@/app/admin/outstanding/page";
import PaymentsPage from "@/app/admin/payments/page";
import { FinanceGivingPanel } from "@/components/admin/finance-giving-panel";
import { PageHeader } from "@/components/shared/welfare-ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const financeTabs = ["overview", "contributions", "payments", "giving", "outstanding", "credits"] as const;

export default async function AdminFinancePage({ searchParams }: { searchParams?: Promise<{ tab?: string; search?: string }> }) {
  const params = (await searchParams) ?? {};
  const activeTab = financeTabs.find((tab) => tab === params.tab) ?? (params.search ? "payments" : "overview");

  return <>
    <PageHeader eyebrow="Welfare administration" title="Finance" description="Manage contributions, payments, offerings, donations, and member balances from one workspace." />
    <Tabs defaultValue={activeTab}>
      <TabsList className="h-auto max-w-full flex-wrap justify-start gap-1">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="contributions">Contributions</TabsTrigger>
        <TabsTrigger value="payments">Payments</TabsTrigger>
        <TabsTrigger value="giving">Offerings & donations</TabsTrigger>
        <TabsTrigger value="outstanding">Outstanding</TabsTrigger>
        <TabsTrigger value="credits">Credits & advances</TabsTrigger>
      </TabsList>
      <TabsContent value="overview"><AdminDashboard /></TabsContent>
      <TabsContent value="contributions"><ContributionsPage /></TabsContent>
      <TabsContent value="payments"><PaymentsPage searchParams={Promise.resolve({ search: params.search })} /></TabsContent>
      <TabsContent value="giving"><FinanceGivingPanel /></TabsContent>
      <TabsContent value="outstanding"><OutstandingPage /></TabsContent>
      <TabsContent value="credits"><CreditsPage /></TabsContent>
    </Tabs>
  </>;
}
