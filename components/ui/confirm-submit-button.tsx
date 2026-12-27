"use client";

import { useState } from "react";
import type { RefObject, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function ConfirmSubmitButton({
  formRef,
  beforeSubmit,
  title,
  description,
  trigger,
  confirmLabel = "Confirm",
  destructive = false,
  disabled = false,
}: {
  formRef: RefObject<HTMLFormElement | null>;
  beforeSubmit?: () => void;
  title: string;
  description: string;
  trigger: ReactNode;
  confirmLabel?: string;
  destructive?: boolean;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild disabled={disabled}>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        <div className="mt-6 flex justify-end gap-2">
          <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
          <Button
            type="button"
            variant={destructive ? "destructive" : "default"}
            disabled={disabled}
            onClick={() => {
              beforeSubmit?.();
              formRef.current?.requestSubmit();
              setOpen(false);
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
