"use client";

import { CalendarDays, Phone, UserRound, UsersRound } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/shared/welfare-ui";

export function MemberDetailsDialog({
  member,
}: {
  member: {
    name: string;
    phone: string | null;
    membershipNumber: string;
    joinedOn: string;
    status: "pending" | "active" | "suspended";
  };
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={`View details for ${member.name}`}
          className="cursor-pointer text-left font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {member.name}
        </button>
      </DialogTrigger>
      <DialogContent>
        <div className="mb-5 flex items-start gap-3 pr-7">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
            <UserRound className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <DialogTitle>{member.name}</DialogTitle>
            <DialogDescription>Member profile and membership details</DialogDescription>
          </div>
        </div>
        <dl className="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)]">
          <div className="flex items-center gap-3 px-4 py-3">
            <UsersRound className="size-4 text-muted-foreground" aria-hidden="true" />
            <dt className="flex-1 text-sm text-muted-foreground">Membership number</dt>
            <dd className="font-mono text-sm font-medium">{member.membershipNumber}</dd>
          </div>
          <div className="flex items-center gap-3 px-4 py-3">
            <Phone className="size-4 text-muted-foreground" aria-hidden="true" />
            <dt className="flex-1 text-sm text-muted-foreground">Phone</dt>
            <dd className="text-sm font-medium">{member.phone || "Not provided"}</dd>
          </div>
          <div className="flex items-center gap-3 px-4 py-3">
            <CalendarDays className="size-4 text-muted-foreground" aria-hidden="true" />
            <dt className="flex-1 text-sm text-muted-foreground">Joined</dt>
            <dd className="text-sm font-medium">{new Date(`${member.joinedOn}T00:00:00`).toLocaleDateString("en-GH", { dateStyle: "medium" })}</dd>
          </div>
          <div className="flex items-center gap-3 px-4 py-3">
            <span className="size-4" aria-hidden="true" />
            <dt className="flex-1 text-sm text-muted-foreground">Status</dt>
            <dd><StatusBadge status={member.status} /></dd>
          </div>
        </dl>
      </DialogContent>
    </Dialog>
  );
}
