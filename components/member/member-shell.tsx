"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Banknote, Bell, BusFront, Clock3, Home, TicketCheck, UserRound, WalletCards } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { AccountMenu } from "@/components/shared/account-menu";

const links = [
	{ href: "/home", label: "Home", icon: Home },
	{ href: "/account", label: "My Welfare", icon: WalletCards },
	{ href: "/pay", label: "Make Payment", icon: Banknote },
	{ href: "/history", label: "Payment History", icon: Clock3 },
	{ href: "/notifications", label: "Notifications", icon: Bell },
	{ href: "/profile", label: "My Profile", icon: UserRound },
	{ href: "/buses", label: "Bus Schedules", icon: BusFront },
	{ href: "/bookings", label: "My Bookings", icon: TicketCheck },
];

const mobileLinks = links.slice(0, 5);

export function MemberShell({
	children,
	accountName,
	accountEmail,
}: {
	children: React.ReactNode;
	accountName: string;
	accountEmail: string;
}) {
	const pathname = usePathname();
	const navigation = (
		<nav className="space-y-1" aria-label="Member navigation">
			{links.map(({ href, label, icon: Icon }) => {
				const active = pathname === href || (href !== "/home" && pathname.startsWith(`${href}/`));
				return (
					<Link
						key={href}
						href={href}
							aria-current={active ? "page" : undefined}
						className={cn(
							"flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
							active ? "bg-[var(--green)] text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground",
						)}
					>
						<Icon className="size-4 shrink-0" aria-hidden="true" />
						{label}
					</Link>
				);
			})}
		</nav>
	);
	const brand = (
		<Link href="/home" className="flex items-center gap-2.5 font-semibold leading-tight text-foreground" aria-label="Faith Chapel Welfare home">
			<span className="grid size-10 shrink-0 place-items-center rounded-md p-1.5">
				<Image src="/LIC-logo.svg" alt="Faith Chapel Welfare" width={32} height={32} />
			</span>
			<span className="text-sm">Faith Chapel<br />Welfare</span>
		</Link>
	);
	return (
		<div className="min-h-screen bg-background pb-20 md:flex md:h-screen md:overflow-hidden md:pb-0">
			<aside className="hidden w-[232px] shrink-0 flex-col bg-card px-3 py-5 md:flex">
				<div className="mb-8 px-2">{brand}</div>
				<div className="min-h-0 flex-1">{navigation}</div>
			</aside>
			<div className="min-w-0 flex-1 md:h-screen md:overflow-hidden">
				<header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-card/95 px-4 shadow-[0_4px_18px_rgb(0_0_0/3%)] backdrop-blur-md md:px-7">
					<div className="md:hidden">{brand}</div>
					<div className="hidden items-center gap-2 text-sm text-muted-foreground md:flex"><span>Member workspace</span><span className="text-border">/</span><span className="font-medium text-foreground">My welfare</span></div>
					<div className="flex items-center gap-2">
						<span className="hidden text-xs text-muted-foreground sm:inline">Member services</span>
						<ThemeToggle />
						<AccountMenu name={accountName} email={accountEmail} profileHref="/profile" />
					</div>
				</header>
				<main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-[1500px] px-4 py-6 sm:px-6 md:h-[calc(100vh-3.5rem)] md:overflow-y-auto md:px-7 md:py-7">
					{children}
				</main>
			</div>
			<nav
				className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 bg-card/95 px-1 pb-[env(safe-area-inset-bottom)] pt-1 shadow-[0_-6px_20px_rgb(0_0_0/6%)] backdrop-blur-md md:hidden"
				aria-label="Member navigation"
			>
				{mobileLinks.map(({ href, label, icon: Icon }) => (
					<Link
						key={href}
						href={href}
						className={cn(
							"relative flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors",
							pathname === href
								? "text-[var(--green)] after:absolute after:inset-x-3 after:top-0 after:h-0.5 after:rounded-full after:bg-[var(--green)]"
								: "text-muted-foreground"
						)}
					>
						<Icon className="size-[18px]" />
						{label}
					</Link>
				))}
			</nav>
		</div>
	);
}