"use client";

import { useEffect } from "react";
import { toast } from "sonner";

export type ActionToastState = { error?: string; success?: string };

export function ActionToast({ state }: { state: ActionToastState }) {
  useEffect(() => {
    if (state.error) toast.error(state.error);
    if (state.success) toast.success(state.success);
  }, [state.error, state.success]);

  return null;
}
