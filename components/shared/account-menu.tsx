"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "U";
}

export function AccountMenu({
  name,
  email,
  profileHref,
}: {
  name: string;
  email: string;
  profileHref: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className="h-10 gap-2 rounded-full px-1.5 sm:px-2"
            aria-label="Open account menu"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--mint)] text-xs font-semibold text-[var(--green-dark)]">
              {initials(name)}
            </span>
            <span className="hidden max-w-36 truncate text-left text-xs font-medium sm:block">
              {name}
            </span>
            <ChevronDown className="hidden size-3.5 text-muted-foreground sm:block" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60 border-0">
          <div className="px-2.5 py-2">
            <p className="truncate text-sm font-medium">{name}</p>
            <p className="truncate text-xs text-muted-foreground">{email}</p>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href={profileHref}><UserRound className="size-4" />My profile</Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={(event) => {
              event.preventDefault();
              setMenuOpen(false);
              setConfirmOpen(true);
            }}
          >
            <LogOut className="size-4" />Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogTitle>Sign out of your account?</DialogTitle>
          <DialogDescription>
            You will need to sign in again to access the welfare dashboard.
          </DialogDescription>
          <div className="mt-6 flex justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="outline">Cancel</Button>
            </DialogClose>
            <form action={signOutAction}>
              <Button type="submit" variant="destructive">
                <LogOut className="size-4" />Sign out
              </Button>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
