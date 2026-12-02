import { describe, expect, it } from "vitest";
import { applyAction, availableActions, createTransaction, tradeLimitError, type Transaction } from "./transaction-model";
import { demoOffers } from "./model";

const sellOffer = demoOffers[0]!; // Amine sells 1200 EUR at 258
const buyOffer = demoOffers[1]!; // Sarah buys EUR
const run = (tx: Transaction | null, steps: [Parameters<typeof applyAction>[1], Parameters<typeof applyAction>[2]][]) => steps.reduce<Transaction | null>((t, [a, by]) => t && applyAction(t, a, by), tx);

describe("transactions", () => {
  it("rejects amounts outside the advertisement limits", () => {
    expect(tradeLimitError(1201, sellOffer)).not.toBe("");
    expect(tradeLimitError(50, { ...sellOffer, minimum: 100 })).not.toBe("");
    expect(tradeLimitError(100, { ...sellOffer, minimum: 100 })).toBe("");
    expect(createTransaction(sellOffer, 0, "Wise", "x")).toBeNull();
    expect(createTransaction(sellOffer, 100, "Zelle", "x")).toBeNull();
  });
  it("computes DZD from the advertisement rate", () => {
    expect(createTransaction(sellOffer, 100, "Wise", "x")?.dinars).toBe(25800);
  });
  it("lets a buyer report payment but only the seller confirm it", () => {
    const tx = run(createTransaction(sellOffer, 100, "Wise", "x"), [["open_chat", "me"], ["start_payment", "me"], ["report_payment", "me"]]);
    expect(tx?.status).toBe("payment_reported");
    expect(applyAction(tx!, "confirm_payment", "me")).toBeNull();
    const done = run(tx, [["confirm_payment", "counterpart"], ["complete", "me"]]);
    expect(done?.status).toBe("completed");
    expect(done?.history.map((h) => h.status)).toEqual(["pending", "discussion", "payment_in_progress", "payment_reported", "payment_confirmed", "completed"]);
  });
  it("lets a seller confirm only after the counterpart reports payment", () => {
    const tx = run(createTransaction(buyOffer, 100, "CCP", "x"), [["open_chat", "me"]]);
    expect(applyAction(tx!, "start_payment", "me")).toBeNull();
    expect(applyAction(tx!, "confirm_payment", "me")).toBeNull();
    expect(run(tx, [["start_payment", "counterpart"], ["report_payment", "counterpart"], ["confirm_payment", "me"]])?.status).toBe("payment_confirmed");
  });
  it("blocks every action after cancellation and cancellation after a reported payment", () => {
    const cancelled = run(createTransaction(sellOffer, 100, "Wise", "x"), [["cancel", "me"]]);
    expect(availableActions(cancelled!, "me")).toEqual([]);
    expect(availableActions(cancelled!, "counterpart")).toEqual([]);
    const reported = run(createTransaction(sellOffer, 100, "Wise", "x"), [["open_chat", "me"], ["start_payment", "me"], ["report_payment", "me"]]);
    expect(applyAction(reported!, "cancel", "me")).toBeNull();
    expect(applyAction(reported!, "dispute", "me")?.status).toBe("dispute");
  });
});
