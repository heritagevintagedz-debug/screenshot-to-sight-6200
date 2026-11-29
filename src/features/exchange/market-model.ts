import type { Currency, Direction, KycStatus, Offer } from "./model";

// Optional public data is never filled with fabricated defaults.
export type PublicOffer = Offer & {
  photo?: string;
  verified?: boolean;
  joinedAt?: string;
  minimum?: number;
  responseMinutes?: number;
};
export type PublicIdentity = { username: string; signedIn: boolean; kyc: KycStatus; profilePhoto: string };
export type MarketFilters = {
  currency: Currency; amountMin: string; amountMax: string;
  priceMin: string; priceMax: string; payment: string;
  verifiedOnly: boolean; availability: "all" | "available" | "empty";
};
export type MarketSort = "recommended" | "price-low" | "price-high" | "quantity" | "success";
export const emptyFilters = (currency: Currency): MarketFilters => ({ currency, amountMin: "", amountMax: "", priceMin: "", priceMax: "", payment: "all", verifiedOnly: false, availability: "all" });
export function publicVerification(offer: PublicOffer, identity: PublicIdentity): boolean | undefined {
  if (identity.signedIn && offer.username === identity.username) return identity.kyc === "verified";
  return offer.verified;
}
export function publicPhoto(offer: PublicOffer, identity: PublicIdentity) {
  return identity.signedIn && offer.username === identity.username ? identity.profilePhoto : offer.photo;
}
export function successRate(offer: Offer): number | undefined {
  return offer.trades > 0 && Number.isFinite(offer.reliability) ? offer.reliability : undefined;
}
export function filterError(filters: MarketFilters): string {
  const values = [filters.amountMin, filters.amountMax, filters.priceMin, filters.priceMax];
  if (values.some((value) => value !== "" && (!Number.isFinite(Number(value)) || Number(value) < 0))) return "Les montants et les prix doivent être positifs ou nuls.";
  if ((filters.amountMin !== "" && filters.amountMax !== "" && Number(filters.amountMin) > Number(filters.amountMax)) || (filters.priceMin !== "" && filters.priceMax !== "" && Number(filters.priceMin) > Number(filters.priceMax))) return "Le minimum ne peut pas dépasser le maximum.";
  return "";
}
function inRange(value: number, min: string, max: string) {
  return (min === "" || value >= Number(min)) && (max === "" || value <= Number(max));
}
const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr").trim();
export function selectMarketOffers(offers: PublicOffer[], filters: MarketFilters, action: Direction, search: string, sort: MarketSort, identity: PublicIdentity) {
  if (filterError(filters)) return [];
  const query = normalize(search);
  const selected = offers.filter((offer) =>
    offer.currency === filters.currency && offer.direction === (action === "buy" ? "sell" : "buy") &&
    inRange(offer.amount, filters.amountMin, filters.amountMax) && inRange(offer.rate, filters.priceMin, filters.priceMax) &&
    (filters.payment === "all" || offer.payments.includes(filters.payment)) &&
    (!filters.verifiedOnly || publicVerification(offer, identity) === true) &&
    (filters.availability === "all" || (filters.availability === "available" ? offer.amount > 0 : offer.amount <= 0)) &&
    (!query || normalize(`${offer.id} ${offer.username} ${offer.currency} ${offer.payments.join(" ")}`).includes(query)),
  );
  return selected.sort((a, b) => {
    if (sort === "price-low") return a.rate - b.rate;
    if (sort === "price-high") return b.rate - a.rate;
    if (sort === "quantity") return b.amount - a.amount;
    if (sort === "success") return (successRate(b) ?? -1) - (successRate(a) ?? -1);
    return 0;
  });
}
export function countFilters(filters: MarketFilters) {
  return [filters.amountMin, filters.amountMax, filters.priceMin, filters.priceMax].filter((value) => value !== "").length + Number(filters.payment !== "all") + Number(filters.verifiedOnly) + Number(filters.availability !== "all");
}