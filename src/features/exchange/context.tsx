import { createContext, useContext, useState, type ReactNode } from "react";
import { applyAction, createTransaction, transactionId, type Actor, type Transaction, type TransactionAction } from "./transaction-model";
import { canTransact, demoOffers, isAllowedPair, calculateTotal, type KycStatus, type Offer } from "./model";

import { incomingCount, type ChatMessage } from "./messaging-model";
export type Message = ChatMessage;
type ExchangeState = {
  username: string; signedIn: boolean; kyc: KycStatus; offers: Offer[];
  gateOpen: boolean; publishOpen: boolean; chatOffer: Offer | null;
  conversations: Record<string, Message[]>; activeIds: string[]; completedIds: string[];
  setGateOpen: (open: boolean) => void; setPublishOpen: (open: boolean) => void;
  setChatOffer: (offer: Offer | null) => void; setKyc: (status: KycStatus) => void;
  enterDemo: (username: string) => void; signOut: () => void;
  requestPublish: () => void; requestChat: (offer: Offer) => void;
  addOffer: (offer: Offer) => boolean; sendMessage: (id: string, text: string) => void;
  completeExchange: (id: string) => void;
  tradeOffer: Offer | null; setTradeOffer: (offer: Offer | null) => void;
  tradeAmounts: Record<string, number>; confirmTrade: (offer: Offer, amount: number) => boolean;
  profilePhoto: string; setProfilePhoto: (url: string) => void;
  sendMedia: (id: string, media: NonNullable<Message["media"]>) => void;
  readCounts: Record<string, number>; markRead: (id: string) => void;
  editMessage: (id: string, messageId: string, text: string) => boolean; deleteMessage: (id: string, messageId: string) => void;
  blocked: string[]; toggleBlock: (username: string) => void; reported: string[]; reportConversation: (id: string) => void;
  transactions: Transaction[];
  startTransaction: (offer: Offer, amount: number, payment: string) => string | null;
  actOnTransaction: (id: string, action: TransactionAction, actor: Actor) => boolean;
};
const ExchangeContext = createContext<ExchangeState | null>(null);
export function ExchangeProvider({ children }: { children: ReactNode }) {
  const [username, setUsername] = useState("Karim_G");
  const [signedIn, setSignedIn] = useState(true);
  const [kyc, setKyc] = useState<KycStatus>("required");
  const [offers, setOffers] = useState(demoOffers);
  const [gateOpen, setGateOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [chatOffer, setChatOffer] = useState<Offer | null>(null);
  const [conversations, setConversations] = useState<Record<string, Message[]>>({});
  const [activeIds, setActiveIds] = useState<string[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [tradeOffer, setTradeOffer] = useState<Offer | null>(null);
  const [tradeAmounts, setTradeAmounts] = useState<Record<string, number>>({});
  const [profilePhoto, setProfilePhoto] = useState("");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [readCounts, setReadCounts] = useState<Record<string, number>>({});
  const [blocked, setBlocked] = useState<string[]>([]);
  const [reported, setReported] = useState<string[]>([]);
  const isBlocked = (id: string) => { const o = offers.find((x) => x.id === id); return !!o && blocked.includes(o.username); };
  const markRead = (id: string) => setReadCounts((all) => ({ ...all, [id]: incomingCount(conversations[id] ?? []) }));
  const editMessage = (id: string, messageId: string, text: string) => {
    if (!allowed || !text.trim() || isBlocked(id)) return false;
    setConversations((all) => ({ ...all, [id]: (all[id] ?? []).map((m) => m.id === messageId && m.mine && !m.deleted && !m.media ? { ...m, text: text.trim().slice(0, 2000), edited: true } : m) }));
    return true;
  };
  const deleteMessage = (id: string, messageId: string) => setConversations((all) => ({ ...all, [id]: (all[id] ?? []).map((m) => m.id === messageId && m.mine ? { ...m, text: "", media: undefined, deleted: true } : m) }));
  const toggleBlock = (name: string) => setBlocked((all) => all.includes(name) ? all.filter((n) => n !== name) : [...all, name]);
  const reportConversation = (id: string) => setReported((all) => all.includes(id) ? all : [...all, id]);
  const allowed = signedIn && canTransact(kyc);
  const requestPublish = () => allowed ? setPublishOpen(true) : setGateOpen(true);
  const requestChat = (offer: Offer) => {
    if (!allowed) { setGateOpen(true); return; }
    setChatOffer(offer);
    setActiveIds((ids) => ids.includes(offer.id) ? ids : [...ids, offer.id]);
    setConversations((all) => all[offer.id] ? all : { ...all, [offer.id]: [{ id: "welcome", text: `Bonjour ! Mon offre de ${offer.amount} ${offer.currency} est disponible. Quel moyen de règlement préférez-vous ?`, mine: false, time: new Intl.DateTimeFormat("fr", { hour: "2-digit", minute: "2-digit" }).format(new Date()), at: new Date().toISOString() }] });
  };
  const addOffer = (offer: Offer) => {
    if (!allowed || !isAllowedPair(offer.currency, "DZD") || calculateTotal(offer.amount, offer.rate) === 0 || offer.payments.length === 0) return false;
    setOffers((all) => [offer, ...all]); setPublishOpen(false); return true;
  };
  const sendMessage = (id: string, text: string) => {
    if (!allowed || !text.trim() || !activeIds.includes(id) || isBlocked(id)) return;
    const time = new Intl.DateTimeFormat("fr", { hour: "2-digit", minute: "2-digit" }).format(new Date());
    setConversations((all) => ({ ...all, [id]: [...(all[id] ?? []), { id: crypto.randomUUID(), text: text.trim(), mine: true, time, at: new Date().toISOString() }] }));
  };
  const enterDemo = (name: string) => { setUsername(name.trim() || "Karim_G"); setSignedIn(true); setKyc("required"); };
  const signOut = () => { setSignedIn(false); setKyc("required"); setChatOffer(null); setPublishOpen(false); setGateOpen(false); setConversations({}); setActiveIds([]); setCompletedIds([]); setOffers(demoOffers); };
  const completeExchange = (id: string) => { if (!allowed) return; setCompletedIds((ids) => ids.includes(id) ? ids : [...ids, id]); };
  const confirmTrade = (offer: Offer, amount: number) => {
    if (!Number.isFinite(amount) || amount <= 0 || amount > offer.amount) return false;
    if (!allowed) { setTradeOffer(null); setGateOpen(true); return false; }
    setTradeAmounts((all) => ({ ...all, [offer.id]: amount }));
    setTradeOffer(null); requestChat(offer); return true;
  };
  const sendMedia = (id: string, media: NonNullable<Message["media"]>) => {
    if (!allowed || !activeIds.includes(id) || isBlocked(id)) return;
    const time = new Intl.DateTimeFormat("fr", { hour: "2-digit", minute: "2-digit" }).format(new Date());
    setConversations((all) => ({ ...all, [id]: [...(all[id] ?? []), { id: crypto.randomUUID(), text: "", mine: true, time, at: new Date().toISOString(), media }] }));
  };
  const startTransaction = (offer: Offer, amount: number, payment: string) => {
    if (!allowed) { setTradeOffer(null); setGateOpen(true); return null; }
    const tx = createTransaction(offer, amount, payment, transactionId());
    if (!tx) return null;
    setTransactions((all) => [tx, ...all]);
    setTradeAmounts((all) => ({ ...all, [offer.id]: amount }));
    setTradeOffer(null); return tx.id;
  };
  const actOnTransaction = (id: string, action: TransactionAction, actor: Actor) => {
    const current = transactions.find((tx) => tx.id === id);
    if (!allowed || !current) return false;
    const next = applyAction(current, action, actor);
    if (!next) return false;
    setTransactions((all) => all.map((tx) => tx.id === id ? next : tx));
    if (action === "open_chat") { const offer = offers.find((o) => o.id === current.offerId); if (offer) requestChat(offer); }
    return true;
  };
  const cleanSignOut = () => { signOut(); setTransactions([]); setReadCounts({}); setBlocked([]); setReported([]); setProfilePhoto(""); setTradeOffer(null); setTradeAmounts({}); };
  return <ExchangeContext.Provider value={{ username, signedIn, kyc, offers, gateOpen, publishOpen, chatOffer, conversations, activeIds, completedIds, setGateOpen, setPublishOpen, setChatOffer, setKyc, enterDemo, signOut: cleanSignOut, requestPublish, requestChat, addOffer, sendMessage, completeExchange, tradeOffer, setTradeOffer, tradeAmounts, confirmTrade, profilePhoto, setProfilePhoto, sendMedia, readCounts, markRead, editMessage, deleteMessage, blocked, toggleBlock, reported, reportConversation, transactions, startTransaction, actOnTransaction }}>{children}</ExchangeContext.Provider>;
}
export function useExchange() {
  const value = useContext(ExchangeContext);
  if (!value) throw new Error("ExchangeProvider is required");
  return value;
}