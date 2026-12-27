"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Bell, BusFront, CalendarDays, Ellipsis, Home, TicketCheck, UserRound, WalletCards } from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { AccountMenu } from "@/components/shared/account-menu";
import { Sheet, SheetClose, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const links = [
	{ href: "/home", label: "Home", icon: Home },
	{ href: "/my-finance", label: "My Finance", icon: WalletCards },
	{ href: "/notifications", label: "Notifications", icon: Bell },
	{ href: "/profile", label: "My Profile", icon: UserRound },
	{ href: "/buses", label: "Bus Schedules", icon: BusFront },
	{ href: "/bookings", label: "My Bookings", icon: TicketCheck },
	{ href: "/community", label: "Community", icon: CalendarDays },
];

const mobileLinks = links.slice(0, 4);
const moreLinks = links.slice(4);

function isActive(pathname: string, href: string) {
	return pathname === href || (href !== "/home" && pathname.startsWith(`${href}/`));
}

function labelForPath(path: string) {
	return links.find((link) => link.href === path)?.label
		?? path.split("/").filter(Boolean).at(-1)?.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase())
		?? "Home";
}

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
	const breadcrumbs = pathname.split("/").filter(Boolean).map((segment, index, segments) => {
		const href = `/${segments.slice(0, index + 1).join("/")}`;
		return { href, label: labelForPath(href) };
	});
	const navigation = (
		<nav className="space-y-1" aria-label="Member navigation">
			{links.map(({ href, label, icon: Icon }) => {
				const active = isActive(pathname, href);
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
			<span className="hidden text-sm sm:inline">Faith Chapel<br />Welfare</span>
		</Link>
	);
	return (
		<div className="min-h-screen bg-background pb-20 md:flex md:h-screen md:overflow-hidden md:pb-0">
			<aside className="hidden w-[232px] shrink-0 flex-col bg-card px-3 py-5 md:flex">
				<div className="mb-8 px-2">{brand}</div>
				<div className="min-h-0 flex-1">{navigation}</div>
			</aside>
			<div className="min-w-0 flex-1 md:h-screen md:overflow-hidden">
				<header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 bg-card/95 px-3 shadow-[0_4px_18px_rgb(0_0_0/3%)] backdrop-blur-md sm:px-4 md:px-7">
					<div className="min-w-0 shrink-0 md:hidden">{brand}</div>
					<nav className="hidden min-w-0 items-center gap-2 overflow-hidden text-sm text-muted-foreground md:flex" aria-label="Breadcrumb">
						<Link href="/home" className="shrink-0 hover:text-foreground">Member workspace</Link>
						{breadcrumbs.map(({ href, label }, index) => (
							<span key={href} className="flex min-w-0 items-center gap-2">
								<span aria-hidden="true" className="text-border">/</span>
								{index === breadcrumbs.length - 1
									? <span aria-current="page" className="truncate font-medium text-foreground">{label}</span>
									: <Link href={href} className="truncate hover:text-foreground">{label}</Link>}
							</span>
						))}
					</nav>
					<div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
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
						aria-current={isActive(pathname, href) ? "page" : undefined}
						className={cn(
							"relative flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors",
							isActive(pathname, href)
								? "text-[var(--green)] after:absolute after:inset-x-3 after:top-0 after:h-0.5 after:rounded-full after:bg-[var(--green)]"
								: "text-muted-foreground"
						)}
					>
						<Icon className="size-[18px]" />
						{label}
					</Link>
				))}
				<Sheet>
					<SheetTrigger asChild>
						<button type="button" className="flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium text-muted-foreground" aria-label="More member pages">
							<Ellipsis className="size-[18px]" aria-hidden="true" />
							More
						</button>
					</SheetTrigger>
					<SheetContent>
						<Dialog.Title className="mb-6 mt-1 text-base font-semibold">More member pages</Dialog.Title>
						<nav className="space-y-1" aria-label="More member pages">
							{moreLinks.map(({ href, label, icon: Icon }) => (
								<SheetClose key={href} asChild>
									<Link href={href} aria-current={isActive(pathname, href) ? "page" : undefined} className={cn("flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium", isActive(pathname, href) ? "bg-[var(--green)] text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
										<Icon className="size-4 shrink-0" aria-hidden="true" />
										{label}
									</Link>
								</SheetClose>
							))}
						</nav>
					</SheetContent>
				</Sheet>
			</nav>
		</div>
	);
}
