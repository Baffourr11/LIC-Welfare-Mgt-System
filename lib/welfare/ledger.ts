export type Obligation = {
  id: string;
  amountDue: number;
};

export type AdvanceBalance = {
  id: string;
  amountAvailable: number;
};

export type PaymentRemainder = "advance" | "credit";

export type PaymentAllocation = {
  targetType: "obligation" | "advance" | "credit" | "overdraft";
  targetId: string | null;
  amount: number;
};

export type PaymentAllocationResult = {
  allocations: PaymentAllocation[];
  remainder: number;
};

function assertMinorAmount(amount: number, label: string) {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError(`${label} must be a non-negative integer in minor units`);
  }
}

export function allocatePayment({
  amount,
  obligations,
  remainderChoice,
  overdraftRepayment = 0,
  overdraftTargetId = null,
}: {
  amount: number;
  obligations: Obligation[];
  remainderChoice: PaymentRemainder;
  overdraftRepayment?: number;
  overdraftTargetId?: string | null;
}): PaymentAllocationResult {
  assertMinorAmount(amount, "Payment amount");
  assertMinorAmount(overdraftRepayment, "Overdraft repayment");
  if (overdraftRepayment > amount) {
    throw new RangeError("Overdraft repayment cannot exceed the payment amount");
  }

  obligations.forEach((obligation) => assertMinorAmount(obligation.amountDue, "Obligation amount"));

  let remaining = amount;
  const allocations: PaymentAllocation[] = [];

  if (overdraftRepayment > 0) {
    if (!overdraftTargetId) {
      throw new Error("An overdraft facility is required for a repayment allocation");
    }
    allocations.push({
      targetType: "overdraft",
      targetId: overdraftTargetId,
      amount: overdraftRepayment,
    });
    remaining -= overdraftRepayment;
  }

  for (const obligation of obligations) {
    if (remaining === 0) break;
    const allocated = Math.min(remaining, obligation.amountDue);
    if (allocated > 0) {
      allocations.push({ targetType: "obligation", targetId: obligation.id, amount: allocated });
      remaining -= allocated;
    }
  }

  if (remaining > 0) {
    allocations.push({ targetType: remainderChoice, targetId: null, amount: remaining });
  }

  return { allocations, remainder: remaining };
}

export function allocateAdvancesToObligations(
  obligations: Obligation[],
  advances: AdvanceBalance[],
) {
  obligations.forEach((obligation) => assertMinorAmount(obligation.amountDue, "Obligation amount"));
  advances.forEach((advance) => assertMinorAmount(advance.amountAvailable, "Advance amount"));

  const remainingAdvances = advances.map((advance) => ({ ...advance }));
  const allocations: PaymentAllocation[] = [];
  let advanceIndex = 0;

  for (const obligation of obligations) {
    let due = obligation.amountDue;
    while (due > 0 && advanceIndex < remainingAdvances.length) {
      const advance = remainingAdvances[advanceIndex];
      const allocated = Math.min(due, advance.amountAvailable);
      if (allocated > 0) {
        allocations.push({ targetType: "obligation", targetId: obligation.id, amount: allocated });
        due -= allocated;
        advance.amountAvailable -= allocated;
      }
      if (advance.amountAvailable === 0) advanceIndex += 1;
    }
  }

  return {
    allocations,
    remainingAdvances: remainingAdvances.filter((advance) => advance.amountAvailable > 0),
  };
}