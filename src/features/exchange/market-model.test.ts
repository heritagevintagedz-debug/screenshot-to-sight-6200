import { describe, expect, it } from "vitest";
import { demoOffers } from "./model";
import { emptyFilters, selectMarketOffers, publicVerification, publicPhoto, successRate, filterError, type PublicIdentity, type PublicOffer } from "./market-model";

const identity: PublicIdentity = { username: "Karim_G", signedIn: true, kyc: "required", profilePhoto: "" };
const ids = (offers: PublicOffer[]) => offers.map((offer) => offer.id);
describe("Market projections preserve existing exchange data", () => {
  it.each([
    ["EUR", "buy", ["eur-1", "eur-3", "eur-4", "eur-6"]],
    ["EUR", "sell", ["eur-2", "eur-5"]],
    ["USD", "buy", ["usd-1", "usd-3"]],
    ["USD", "sell", ["usd-2"]],
    ["CAD", "buy", ["cad-1", "cad-3"]],
    ["CAD", "sell", ["cad-2"]],
  ] as const)("shows only %s offers for %s", (currency, action, expected) => {
    expect(ids(selectMarketOffers(demoOffers, emptyFilters(currency), action, "", "recommended", identity))).toEqual(expected);
  });
  it("filters quantity inclusively between 800 and 1200 EUR", () => {
    expect(ids(selectMarketOffers(demoOffers, { ...emptyFilters("EUR"), amountMin: "800", amountMax: "1200" }, "buy", "", "recommended", identity))).toEqual(["eur-1", "eur-3"]);
  });
  it("filters prices inclusively between 257.5 and 258 DZD", () => {
    expect(ids(selectMarketOffers(demoOffers, { ...emptyFilters("EUR"), priceMin: "257.5", priceMax: "258" }, "buy", "", "recommended", identity))).toEqual(["eur-1", "eur-3"]);
  });
  it("filters accepted payments", () => {
    expect(ids(selectMarketOffers(demoOffers, { ...emptyFilters("EUR"), payment: "Wise" }, "buy", "", "recommended", identity))).toEqual(["eur-1", "eur-4"]);
  });
  it("searches sellers ignoring case and accents", () => {
    expect(ids(selectMarketOffers(demoOffers, emptyFilters("CAD"), "buy", "LINA_montreal", "recommended", identity))).toEqual(["cad-1"]);
  });
  it("searches an advertisement identifier", () => {
    expect(ids(selectMarketOffers(demoOffers, emptyFilters("EUR"), "buy", "eur-3", "recommended", identity))).toEqual(["eur-3"]);
  });
  it("sorts by lowest price", () => {
    expect(ids(selectMarketOffers(demoOffers, emptyFilters("EUR"), "buy", "", "price-low", identity))).toEqual(["eur-6", "eur-3", "eur-1", "eur-4"]);
  });
  it("sorts by highest price", () => {
    expect(ids(selectMarketOffers(demoOffers, emptyFilters("EUR"), "buy", "", "price-high", identity))).toEqual(["eur-4", "eur-1", "eur-3", "eur-6"]);
  });
  it("sorts by available quantity", () => {
    expect(ids(selectMarketOffers(demoOffers, emptyFilters("EUR"), "buy", "", "quantity", identity))).toEqual(["eur-4", "eur-1", "eur-3", "eur-6"]);
  });
  it("sorts only existing success rates", () => {
    expect(ids(selectMarketOffers(demoOffers, emptyFilters("EUR"), "buy", "", "success", identity))).toEqual(["eur-3", "eur-1", "eur-6", "eur-4"]);
  });
  it("does not turn missing verification into a verified seller", () => {
    expect(selectMarketOffers(demoOffers, { ...emptyFilters("EUR"), verifiedOnly: true }, "buy", "", "recommended", identity)).toEqual([]);
    const offer = demoOffers[0]; if (!offer) throw new Error("Fixture missing");
    expect(publicVerification(offer, identity)).toBeUndefined();
    expect(ids(selectMarketOffers([{ ...offer, verified: true }], { ...emptyFilters("EUR"), verifiedOnly: true }, "buy", "", "recommended", identity))).toEqual(["eur-1"]);
  });
  it("uses only the current demo identity's verified state and photo", () => {
    const offer = demoOffers[0]; if (!offer) throw new Error("Fixture missing");
    const own = { ...offer, username: "Karim_G" };
    expect(publicVerification(own, identity)).toBe(false);
    expect(publicVerification(own, { ...identity, kyc: "verified" })).toBe(true);
    expect(publicPhoto(own, { ...identity, profilePhoto: "test-photo" })).toBe("test-photo");
    expect(publicPhoto(offer, { ...identity, profilePhoto: "test-photo" })).toBeUndefined();
  });
  it("does not present a default 100 percent as success without any transactions", () => {
    const offer = demoOffers[0]; if (!offer) throw new Error("Fixture missing");
    expect(successRate({ ...offer, trades: 0, reliability: 100 })).toBeUndefined();
    expect(successRate(offer)).toBe(99.3);
  });
  it("filters availability by quantity, not fabricated online presence", () => {
    const offer = demoOffers[0]; if (!offer) throw new Error("Fixture missing");
    const rows = [offer, { ...offer, id: "empty", amount: 0 }];
    expect(ids(selectMarketOffers(rows, { ...emptyFilters("EUR"), availability: "available" }, "buy", "", "recommended", identity))).toEqual(["eur-1"]);
    expect(ids(selectMarketOffers(rows, { ...emptyFilters("EUR"), availability: "empty" }, "buy", "", "recommended", identity))).toEqual(["empty"]);
  });
  it("rejects reversed quantity and price ranges", () => {
    expect(filterError({ ...emptyFilters("EUR"), amountMin: "1200", amountMax: "800" })).not.toBe("");
    expect(filterError({ ...emptyFilters("EUR"), priceMin: "258", priceMax: "257" })).not.toBe("");
  });
  it("rejects invalid and negative numeric filters", () => {
    expect(filterError({ ...emptyFilters("EUR"), amountMin: "-1" })).not.toBe("");
    expect(filterError({ ...emptyFilters("EUR"), priceMax: "NaN" })).not.toBe("");
  });
  it("resets to the existing unfiltered offers without mutating the source", () => {
    const original = structuredClone(demoOffers);
    selectMarketOffers(demoOffers, emptyFilters("EUR"), "buy", "", "price-high", identity);
    expect(demoOffers).toEqual(original);
    expect(ids(selectMarketOffers(demoOffers, emptyFilters("EUR"), "buy", "", "recommended", identity))).toEqual(["eur-1", "eur-3", "eur-4", "eur-6"]);
  });
});