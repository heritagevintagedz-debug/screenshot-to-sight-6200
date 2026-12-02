import { calculateTotal, type Offer } from "./model";

export type TransactionStatus = "pending" | "discussion" | "payment_in_progress" | "payment_reported" | "payment_confirmed" | "completed" | "cancelled" | "dispute";
export type TransactionAction = "open_chat" | "start_payment" | "report_payment" | "confirm_payment" | "complete" | "cancel" | "dispute";
export type Actor = "me" | "counterpart";
export type Role = "buyer" | "seller";
export type StatusEvent = { status: TransactionStatus; actor: Actor | "system"; at: string };
export type Transaction = {
  id: string; offerId: string; counterpart: string; counterpartInitials: string; currency: Offer["currency"];
  role: Role; amount: number; rate: number; dinars: number; payment: string; status: TransactionStatus; history: StatusEvent[];
};
export const statusLabels: Record<TransactionStatus, string> = {
  pending: "En attente", discussion: "En discussion", payment_in_progress: "Paiement en cours", payment_reported: "Paiement signalé",
  payment_confirmed: "Paiement confirmé", completed: "Terminée", cancelled: "Annulée", dispute: "Litige ouvert",
};
export const flowStatuses: TransactionStatus[] = ["pending", "discussion", "payment_in_progress", "payment_reported", "payment_confirmed", "completed"];
// The user buys the foreign currency when the advertisement sells it.
export const roleFor = (offer: Offer): Role => offer.direction === "sell" ? "buyer" : "seller";
// The foreign-currency buyer pays the DZD first; the seller confirms receipt.
export const payerOf = (tx: Pick<Transaction, "role">): Actor => tx.role === "buyer" ? "me" : "counterpart";
export const minimumOf = (offer: Offer & { minimum?: number }) => offer.minimum !== undefined && offer.minimum > 0 ? offer.minimum : 0;
export function tradeLimitError(amount: number, offer: Offer & { minimum?: number }) {
  if (!Number.isFinite(amount) || amount <= 0) return "Saisissez un montant positif.";
  if (amount < minimumOf(offer)) return "Le montant est inférieur au minimum de l’annonce.";
  if (amount > offer.amount) return "Le montant dépasse la quantité disponible.";
  return "";
}
type Rule = { from: TransactionStatus[]; to: TransactionStatus; actor: "payer" | "receiver" | "any" };
const rules: Record<TransactionAction, Rule> = {
  open_chat: { from: ["pending"], to: "discussion", actor: "any" },
  start_payment: { from: ["discussion"], to: "payment_in_progress", actor: "payer" },
  report_payment: { from: ["payment_in_progress"], to: "payment_reported", actor: "payer" },
  confirm_payment: { from: ["payment_reported"], to: "payment_confirmed", actor: "receiver" },
  complete: { from: ["payment_confirmed"], to: "completed", actor: "payer" },
  cancel: { from: ["pending", "discussion", "payment_in_progress"], to: "cancelled", actor: "any" },
  dispute: { from: ["payment_in_progress", "payment_reported", "payment_confirmed"], to: "dispute", actor: "any" },
};
export function canPerform(tx: Transaction, action: TransactionAction, actor: Actor) {
  const rule = rules[action];
  if (!rule.from.includes(tx.status)) return false;
  const payer = payerOf(tx);
  return rule.actor === "any" || (rule.actor === "payer" ? actor === payer : actor !== payer);
}
export function applyAction(tx: Transaction, action: TransactionAction, actor: Actor, at = new Date().toISOString()): Transaction | null {
  if (!canPerform(tx, action, actor)) return null;
  const status = rules[action].to;
  return { ...tx, status, history: [...tx.history, { status, actor, at }] };
}
export function availableActions(tx: Transaction, actor: Actor) {
  return (Object.keys(rules) as TransactionAction[]).filter((action) => canPerform(tx, action, actor));
}
export function createTransaction(offer: Offer & { minimum?: number }, amount: number, payment: string, id: string, at = new Date().toISOString()): Transaction | null {
  if (tradeLimitError(amount, offer) || !offer.payments.includes(payment)) return null;
  return { id, offerId: offer.id, counterpart: offer.username, counterpartInitials: offer.initials, currency: offer.currency, role: roleFor(offer), amount, rate: offer.rate, dinars: calculateTotal(amount, offer.rate), payment, status: "pending", history: [{ status: "pending", actor: "me", at }] };
}
export const transactionId = () => `DZX-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
