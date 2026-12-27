"use client";

import { useActionState } from "react";
import { CalendarDays, Phone, UserRound, UsersRound } from "lucide-react";
import { updateMemberDetailsAction, type MemberActionState } from "@/app/actions/members";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/shared/welfare-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ActionToast } from "@/components/shared/action-toast";

type MemberDetails = {
  profileId: string;
  name: string;
  phone: string | null;
  membershipNumber: string;
  joinedOn: string;
  status: "pending" | "active" | "suspended";
  dateOfBirth: string | null;
  gender: string | null;
  maritalStatus: string | null;
  occupation: string | null;
  houseNumber: string | null;
  residentialAddress: string | null;
  digitalAddress: string | null;
  hometown: string | null;
  nationality: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
};

export function MemberDetailsDialog({ member }: { member: MemberDetails }) {
  const [state, formAction, pending] = useActionState<MemberActionState, FormData>(updateMemberDetailsAction, {});
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={`View and edit details for ${member.name}`}
          className="cursor-pointer text-left font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {member.name}
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <div className="mb-4 flex items-start gap-3 pr-7">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><UserRound className="size-5" aria-hidden="true" /></span>
          <div className="min-w-0"><DialogTitle>{member.name}</DialogTitle><DialogDescription>Membership record and personal details</DialogDescription></div>
        </div>
        <dl className="mb-5 grid gap-3 rounded-lg border border-[var(--line)] p-4 text-sm sm:grid-cols-2">
          <Info icon={<UsersRound />} label="Membership number" value={member.membershipNumber} />
          <Info icon={<Phone />} label="Phone" value={member.phone} />
          <Info icon={<CalendarDays />} label="Joined" value={new Date(`${member.joinedOn}T00:00:00`).toLocaleDateString("en-GH", { dateStyle: "medium" })} />
          <div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">Status</span><StatusBadge status={member.status} /></div>
        </dl>
        <form action={formAction} className="grid gap-3 sm:grid-cols-2">
          <ActionToast state={state} />
          <input type="hidden" name="profile_id" value={member.profileId} />
          <Field label="Full name" name="full_name" defaultValue={member.name} required />
          <Field label="Phone number" name="phone" type="tel" defaultValue={member.phone ?? ""} />
          <Field label="Date of birth" name="date_of_birth" type="date" defaultValue={member.dateOfBirth ?? ""} />
          <SelectField label="Gender" name="gender" value={member.gender} options={["Female", "Male", "Prefer not to say"]} />
          <SelectField label="Marital status" name="marital_status" value={member.maritalStatus} options={["Single", "Married", "Divorced", "Widowed", "Separated"]} />
          <Field label="Occupation" name="occupation" defaultValue={member.occupation ?? ""} />
          <Field label="House number" name="house_number" defaultValue={member.houseNumber ?? ""} />
          <Field label="Digital address" name="digital_address" defaultValue={member.digitalAddress ?? ""} />
          <Field label="Hometown" name="hometown" defaultValue={member.hometown ?? ""} />
          <Field label="Nationality" name="nationality" defaultValue={member.nationality ?? ""} />
          <Field label="Emergency contact name" name="emergency_contact_name" defaultValue={member.emergencyContactName ?? ""} />
          <Field label="Emergency contact phone" name="emergency_contact_phone" type="tel" defaultValue={member.emergencyContactPhone ?? ""} />
          <Field label="Residential address" name="residential_address" defaultValue={member.residentialAddress ?? ""} className="sm:col-span-2" />
          {state.error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{state.error}</p>}
          {state.success && <p role="status" className="text-sm text-primary sm:col-span-2">{state.success}</p>}
          <div className="sm:col-span-2"><Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save member details"}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | null }) {
  return <div className="flex items-center gap-2"><span className="text-muted-foreground">{icon}</span><span className="text-muted-foreground">{label}</span><span className="ml-auto text-right font-medium">{value || "Not provided"}</span></div>;
}

function Field({ label, name, className, ...props }: React.ComponentProps<typeof Input> & { label: string; name: string; className?: string }) {
  return <label className={`space-y-1.5 text-sm font-medium ${className ?? ""}`}>{label}<Input name={name} {...props} /></label>;
}

function SelectField({ label, name, value, options }: { label: string; name: string; value: string | null; options: string[] }) {
  return <label className="space-y-1.5 text-sm font-medium">{label}<select name={name} defaultValue={value ?? ""} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">Not provided</option>{options.map((option) => <option key={option}>{option}</option>)}</select></label>;
}
