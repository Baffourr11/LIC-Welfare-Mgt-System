import { Database, Wallet } from "lucide-react";
import { ExportActions } from "@/components/shared/export-actions";
import { EmptyState, MoneyText, PageHeader, StatCard } from "@/components/shared/welfare-ui";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export default async function MemberCreditsPage() {
	const supabase = await createSupabaseServerClient();
	if (!isSupabaseConfigured() || !supabase) return <><PageHeader eyebrow="Ledger" title="Member credits" description="Review available credit and advance balances." /><EmptyState icon={Database} title="Connect the welfare database" description="Configure Supabase to load member credit balances." /></>;

	const [{ data: wallets, error: walletsError }, { data: transactions, error: transactionsError }] = await Promise.all([
		supabase.from("member_wallets").select("id, cached_balance, updated_at, members(membership_number, profiles!members_profile_id_fkey(full_name))").gt("cached_balance", 0).order("updated_at", { ascending: false }),
		supabase.from("wallet_transactions").select("id, wallet_id, transaction_type, amount, created_at").order("created_at", { ascending: false }).limit(200),
	]);
	const walletRows = wallets ?? [];
	const walletById = new Map(walletRows.map((wallet) => [wallet.id, wallet]));
	const transactionRows = (transactions ?? []).map((transaction) => {
		const wallet = walletById.get(transaction.wallet_id);
		const member = Array.isArray(wallet?.members) ? wallet.members[0] : wallet?.members;
		const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles;
		return { ...transaction, memberName: profile?.full_name ?? "Member", membershipNumber: member?.membership_number ?? "—" };
	});
	const totalCredit = walletRows.reduce((sum, wallet) => sum + Number(wallet.cached_balance), 0);
	const now = new Date();
	const appliedThisMonth = transactionRows.filter((transaction) => {
		const date = new Date(transaction.created_at);
		return transaction.transaction_type === "debit" && date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
	}).reduce((sum, transaction) => sum + Number(transaction.amount), 0);
	const exportRows = walletRows.map((wallet) => {
		const member = Array.isArray(wallet.members) ? wallet.members[0] : wallet.members;
		const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles;
		return { Member: profile?.full_name ?? "Member", Membership_Number: member?.membership_number ?? "", Available_Credit_GHS: Number(wallet.cached_balance) / 100, Updated: new Date(wallet.updated_at).toLocaleDateString("en-GH") };
	});

	return (
		<>
			<PageHeader eyebrow="Ledger" title="Member credits" description="Available wallet balances remain separate from advance contributions and outstanding dues." />
			<section className="mb-5 grid gap-3 sm:grid-cols-3">
				<StatCard label="Available credit pool" value={<MoneyText amountMinor={totalCredit} />} note="Current member wallet balances" icon={Wallet} />
				<StatCard label="Members holding credit" value={walletRows.length.toLocaleString("en-GH")} note="Positive balances" icon={Database} />
				<StatCard label="Credit applied this month" value={<MoneyText amountMinor={appliedThisMonth} />} note="Wallet debits this month" icon={Wallet} />
			</section>
			{walletsError || transactionsError ? <EmptyState icon={Database} title="Credit data unavailable" description="Check the Supabase connection and credit-management permission." /> : (
				<Tabs defaultValue="balances">
					<div className="mb-4 flex flex-wrap items-center justify-between gap-3"><TabsList><TabsTrigger value="balances">Member balances</TabsTrigger><TabsTrigger value="history">Credit history</TabsTrigger></TabsList><Badge variant="outline">Amounts in GHS</Badge></div>
					<TabsContent value="balances">
						<Card className="overflow-hidden"><CardHeader className="flex-row items-center justify-between gap-3 space-y-0 px-5 py-4"><div className="space-y-1"><CardTitle className="text-base">Available credit</CardTitle><CardDescription>Positive member wallet balances</CardDescription></div><ExportActions filename="faith-chapel-member-credits" rows={exportRows} printTargetId="wallet-balances" /></CardHeader><CardContent className="p-0">
							{walletRows.length ? <div id="wallet-balances" className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead><tr><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Member</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Source</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Last updated</th><th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Available balance</th></tr></thead><tbody>
								{walletRows.map((wallet) => { const member = Array.isArray(wallet.members) ? wallet.members[0] : wallet.members; const profile = Array.isArray(member?.profiles) ? member.profiles[0] : member?.profiles; return <tr key={wallet.id}><td className="px-4 py-3"><p className="font-medium">{profile?.full_name ?? "Member"}</p><p className="mt-0.5 font-mono text-xs text-muted-foreground">{member?.membership_number ?? "—"}</p></td><td className="px-4 py-3"><Badge variant="secondary">Overpayment / advance</Badge></td><td className="px-4 py-3 text-muted-foreground">{new Date(wallet.updated_at).toLocaleDateString("en-GH", { dateStyle: "medium" })}</td><td className="px-4 py-3 text-right font-semibold tabular-nums"><MoneyText amountMinor={Number(wallet.cached_balance)} /></td></tr>; })}
							</tbody></table></div> : <div className="px-5 py-8"><EmptyState icon={Wallet} title="No available credit balances" description="Member-selected overpayments appear here as available credit." /></div>}
						</CardContent></Card>
					</TabsContent>
					<TabsContent value="history">
						<Card className="overflow-hidden"><CardHeader className="px-5 py-4"><CardTitle className="text-base">Credit ledger history</CardTitle><CardDescription>Wallet credits and applications recorded in the ledger</CardDescription></CardHeader><CardContent className="p-0">
							{transactionRows.length ? <div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead><tr><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Date</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Member</th><th className="px-4 py-3 text-xs font-medium text-muted-foreground">Entry</th><th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Amount</th></tr></thead><tbody>{transactionRows.map((transaction) => <tr key={transaction.id}><td className="px-4 py-3 text-muted-foreground">{new Date(transaction.created_at).toLocaleDateString("en-GH", { dateStyle: "medium" })}</td><td className="px-4 py-3"><p className="font-medium">{transaction.memberName}</p><p className="mt-0.5 font-mono text-xs text-muted-foreground">{transaction.membershipNumber}</p></td><td className="px-4 py-3 capitalize">{transaction.transaction_type === "debit" ? "Applied to dues" : "Credit added"}</td><td className="px-4 py-3 text-right font-semibold tabular-nums"><MoneyText amountMinor={Number(transaction.amount)} /></td></tr>)}</tbody></table></div> : <div className="px-5 py-8"><EmptyState icon={Wallet} title="No credit transactions" description="Wallet activity will appear here after a member makes an overpayment or applies credit." /></div>}
						</CardContent></Card>
					</TabsContent>
				</Tabs>
			)}
		</>
	);
}