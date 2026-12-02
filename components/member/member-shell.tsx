"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Banknote, Bell, Clock3, Home, WalletCards } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
	{ href: "/home", label: "Home", icon: Home },
	{ href: "/account", label: "My Welfare", icon: WalletCards },
	{ href: "/pay", label: "Make Payment", icon: Banknote },
	{ href: "/history", label: "Payment History", icon: Clock3 },
	{ href: "/notifications", label: "Notifications", icon: Bell },
];

export function MemberShell({ children }: { children: React.ReactNode }) {
	const pathname = usePathname();
	return (
		<div className="min-h-screen pb-20 md:pb-0">
			<header className="flex h-16 items-center justify-between border-b border-[var(--line)] bg-white px-5 sm:px-8">
				<Link
					href="/home"
					className="flex items-end gap-1.5 font-semibold leading-tight text-[var(--green-dark)]"
				>
					<Image
						src="/LIC-logo.svg"
						alt="Faith Chapel Welfare"
						width={56}
						height={56}
					/>
					<span>Faith Chapel<br />Welfare</span>
				</Link>
				<nav
					className="hidden items-center gap-1 md:flex"
					aria-label="Member navigation"
				>
					{links.map(({ href, label, icon: Icon }) => (
						<Link
							key={href}
							href={href}
							className={cn(
								"flex items-center gap-2 rounded-md px-3 py-2 text-sm",
								pathname === href
									? "bg-[var(--mint)] font-semibold text-[var(--green-dark)]"
									: "text-[var(--muted)] hover:bg-[#f1f5f1]"
							)}
						>
							<Icon className="size-4" />
							{label}
						</Link>
					))}
				</nav>
				<span className="hidden text-xs text-[var(--muted)] sm:inline">
					Member services
				</span>
				{process.env.NEXT_PUBLIC_DEMO_MODE === "true" && (
					<span className="rounded-full border border-[#ecd9b8] bg-[#fff7e9] px-2 py-1 text-[10px] font-bold uppercase text-[#81551a]">
						Demo data
					</span>
				)}
			</header>
			<main className="mx-auto min-h-[calc(100vh-4rem)] max-w-5xl px-4 py-7 sm:px-7 md:py-9">
				{children}
			</main>
			<nav
				className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[var(--line)] bg-white px-1 pb-[env(safe-area-inset-bottom)] pt-1 md:hidden"
				aria-label="Member navigation"
			>
				{links.map(({ href, label, icon: Icon }) => (
					<Link
						key={href}
						href={href}
						className={cn(
							"flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium",
							pathname === href
								? "text-[var(--green)]"
								: "text-[var(--muted)]"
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