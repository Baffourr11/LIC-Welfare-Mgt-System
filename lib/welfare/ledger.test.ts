import { describe, expect, it } from "vitest";
import { allocateAdvancesToObligations, allocatePayment } from "./ledger";

describe("allocatePayment", () => {
  it("settles obligations oldest first and sends the remainder to advance", () => {
    const result = allocatePayment({
      amount: 15_000,
      obligations: [
        { id: "old", amountDue: 5_000 },
        { id: "new", amountDue: 5_000 },
      ],
      remainderChoice: "advance",
    });

    expect(result.allocations).toEqual([
      { targetType: "obligation", targetId: "old", amount: 5_000 },
      { targetType: "obligation", targetId: "new", amount: 5_000 },
      { targetType: "advance", targetId: null, amount: 5_000 },
    ]);
  });

  it("keeps excess payment as credit when selected", () => {
    const result = allocatePayment({
      amount: 15_000,
      obligations: [{ id: "cycle-1", amountDue: 5_000 }],
      remainderChoice: "credit",
    });

    expect(result.allocations.at(-1)).toEqual({
      targetType: "credit",
      targetId: null,
      amount: 10_000,
    });
  });

  it("allocates explicitly selected overdraft repayment separately from dues", () => {
    const result = allocatePayment({
      amount: 8_000,
      obligations: [{ id: "cycle-1", amountDue: 5_000 }],
      remainderChoice: "credit",
      overdraftRepayment: 2_000,
      overdraftTargetId: "facility-1",
    });

    expect(result.allocations).toEqual([
      { targetType: "overdraft", targetId: "facility-1", amount: 2_000 },
      { targetType: "obligation", targetId: "cycle-1", amount: 5_000 },
      { targetType: "credit", targetId: null, amount: 1_000 },
    ]);
  });

  it("rejects unsafe amounts and repayment greater than payment", () => {
    expect(() =>
      allocatePayment({ amount: 0.5, obligations: [], remainderChoice: "credit" }),
    ).toThrow(RangeError);
    expect(() =>
      allocatePayment({
        amount: 100,
        obligations: [],
        remainderChoice: "credit",
        overdraftRepayment: 101,
        overdraftTargetId: "facility-1",
      }),
    ).toThrow(RangeError);
  });
});

describe("allocateAdvancesToObligations", () => {
  it("consumes advances oldest first without touching wallet credit", () => {
    const result = allocateAdvancesToObligations(
      [
        { id: "cycle-1", amountDue: 5_000 },
        { id: "cycle-2", amountDue: 1_000 },
      ],
      [
        { id: "advance-old", amountAvailable: 3_000 },
        { id: "advance-new", amountAvailable: 4_000 },
      ],
    );

    expect(result.allocations).toEqual([
      { targetType: "obligation", targetId: "cycle-1", amount: 3_000 },
      { targetType: "obligation", targetId: "cycle-1", amount: 2_000 },
      { targetType: "obligation", targetId: "cycle-2", amount: 1_000 },
    ]);
    expect(result.remainingAdvances).toEqual([{ id: "advance-new", amountAvailable: 1_000 }]);
  });
});