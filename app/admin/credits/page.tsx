import { Database, Wallet } from "lucide-react";
import { EmptyState, MoneyText, PageHeader } from "@/components/shared/welfare-ui";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { demoCredits, isDemoMode } from "@/lib/demo";
import { ExportActions } from "@/components/shared/export-actions";

export default async function CreditsPage() {
  if (isDemoMode()) {
    return (
      <>
        <PageHeader eyebrow="Welfare ledger" title="Credits and advances" description="Demo balances show available credit separately from future advance contributions." />
        <ExportActions filename="faith-chapel-member-credits" rows={[...demoCredits.wallets.map((wallet) => ({ Member: wallet.member.name, Membership_Number: wallet.member.membershipNumber, Balance_Type: "Available credit", Amount_GHS: wallet.balance / 100 })), ...demoCredits.advances.map((advance) => ({ Member: advance.member.name, Membership_Number: advance.member.membershipNumber, Balance_Type: "Advance contribution", Amount_GHS: advance.balance / 100 }))]} printTargetId="credits-holdings" />
        <div id="credits-holdings" className="grid gap-4 lg:grid-cols-2">
          <section className="border border-[var(--line)] bg-white"><h2 className="border-b border-[var(--line)] px-4 py-3 text-sm font-semibold">Available credit</h2>{demoCredits.wallets.map((wallet) => <div key={wallet.member.membershipNumber} className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3 last:border-b-0"><div><p className="text-sm font-medium">{wallet.member.name}</p><p className="text-xs text-[var(--muted)]">{wallet.member.membershipNumber}</p></div><MoneyText amountMinor={wallet.balance} className="font-semibold" /></div>)}</section>
          <section className="border border-[var(--line)] bg-white"><h2 className="border-b border-[var(--line)] px-4 py-3 text-sm font-semibold">Advance contributions</h2>{demoCredits.advances.map((advance) => <div key={advance.member.membershipNumber} className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3 last:border-b-0"><div><p className="text-sm font-medium">{advance.member.name}</p><p className="text-xs text-[var(--muted)]">{advance.member.membershipNumber}</p></div><MoneyText amountMinor={advance.balance} className="font-semibold" /></div>)}</section>
        </div>
      </>
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!isSupabaseConfigured() || !supabase) {
    return (
      <>
        <PageHeader eyebrow="Welfare ledger" title="Credits and advances" description="Available credit is never applied automatically; advance contributions fund the next cycle automatically." />
        <EmptyState icon={Database} title="Connect the welfare database" description="Apply the Supabase migrations and configure the project keys to load credit balances." />
      </>
    );
  }

  const [walletsResult, advancesResult] = await Promise.all([
    supabase.from("member_wallets").select("cached_balance, members(membership_number, profiles(full_name))").gt("cached_balance", 0),
    supabase.from("member_advances").select("cached_balance, members(membership_number, profiles(full_name))").gt("cached_balance", 0),
  ]);

  const wallets = walletsResult.data ?? [];
  const advances = advancesResult.data ?? [];

  return (
    <>
      <PageHeader eyebrow="Welfare ledger" title="Credits and advances" description="Available credit remains optional. Advance contributions are allocated to future obligations oldest first." />
      <ExportActions filename="faith-chapel-member-credits" rows={[...wallets.map((wallet) => { const member = Array.isArray(wallet.members) ? wallet.members[0] : wallet.members; const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles; return { Member: profile?.full_name ?? "Member", Membership_Number: member?.membership_number ?? "", Balance_Type: "Available credit", Amount_GHS: Number(wallet.cached_balance) / 100 }; }), ...advances.map((advance) => { const member = Array.isArray(advance.members) ? advance.members[0] : advance.members; const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles; return { Member: profile?.full_name ?? "Member", Membership_Number: member?.membership_number ?? "", Balance_Type: "Advance contribution", Amount_GHS: Number(advance.cached_balance) / 100 }; })]} printTargetId="credits-holdings" />
      {!wallets.length && !advances.length ? (
        <EmptyState icon={Wallet} title="No credit or advance balances" description="Member-selected wallet credit and future-dues advances will appear here when they exist." />
      ) : (
        <div id="credits-holdings" className="grid gap-4 lg:grid-cols-2">
          <section className="border border-[var(--line)] bg-white">
            <h2 className="border-b border-[var(--line)] px-4 py-3 text-sm font-semibold">Available credit</h2>
            {wallets.length ? wallets.map((wallet) => {
              const member = Array.isArray(wallet.members) ? wallet.members[0] : wallet.members;
              const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles;
              return <div key={`${member?.membership_number}-${profile?.full_name}`} className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3 last:border-b-0"><div><p className="text-sm font-medium">{profile?.full_name ?? "Member"}</p><p className="text-xs text-[var(--muted)]">{member?.membership_number ?? "—"}</p></div><MoneyText amountMinor={Number(wallet.cached_balance)} className="font-semibold" /></div>;
            }) : <p className="px-4 py-6 text-sm text-[var(--muted)]">No available credit.</p>}
          </section>
          <section className="border border-[var(--line)] bg-white">
            <h2 className="border-b border-[var(--line)] px-4 py-3 text-sm font-semibold">Advance contributions</h2>
            {advances.length ? advances.map((advance) => {
              const member = Array.isArray(advance.members) ? advance.members[0] : advance.members;
              const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles;
              return <div key={`${member?.membership_number}-${profile?.full_name}`} className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3 last:border-b-0"><div><p className="text-sm font-medium">{profile?.full_name ?? "Member"}</p><p className="text-xs text-[var(--muted)]">{member?.membership_number ?? "—"}</p></div><MoneyText amountMinor={Number(advance.cached_balance)} className="font-semibold" /></div>;
            }) : <p className="px-4 py-6 text-sm text-[var(--muted)]">No advance contributions.</p>}
          </section>
        </div>
      )}
    </>
  );
}
