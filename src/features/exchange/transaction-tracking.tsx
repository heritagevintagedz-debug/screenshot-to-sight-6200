import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Circle, LockKeyhole, AlertTriangle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useExchange } from "./context";
import { CustodyBanner } from "./shared";
import { number } from "./model";
import { availableActions, flowStatuses, payerOf, statusLabels, type Actor, type TransactionAction } from "./transaction-model";

const labels: Record<TransactionAction, string> = { open_chat: "Contacter", start_payment: "Commencer le paiement", report_payment: "Signaler mon paiement effectué", confirm_payment: "Confirmer la réception du paiement", complete: "Confirmer la réception des devises", cancel: "Annuler la transaction", dispute: "Ouvrir un litige" };
const important: TransactionAction[] = ["report_payment", "confirm_payment", "complete", "cancel", "dispute"];
const time = (at: string) => new Intl.DateTimeFormat("fr", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date(at));

export function TransactionTracking({ id }: { id: string }) {
  const { transactions, actOnTransaction, offers, requestChat } = useExchange();
  const [pending, setPending] = useState<{ action: TransactionAction; actor: Actor } | null>(null);
  const tx = transactions.find((t) => t.id === id);
  if (!tx) return <div className="empty-state"><h1 className="text-foreground">Transaction introuvable</h1><p className="subtitle">Les transactions de démonstration ne sont conservées que pendant cette session.</p><Button asChild variant="gold" className="mt-6"><Link to="/exchanges">Mes Échanges</Link></Button></div>;
  const other = tx.role === "buyer" ? "vendeur" : "acheteur";
  const mine = availableActions(tx, "me");
  const theirs = availableActions(tx, "counterpart").filter((a) => a !== "cancel" && a !== "dispute" && a !== "open_chat");
  const offer = offers.find((o) => o.id === tx.offerId);
  const sent = tx.role === "buyer" ? `${number(tx.dinars, 2)} DZD` : `${number(tx.amount, 2)} ${tx.currency}`;
  const received = tx.role === "buyer" ? `${number(tx.amount, 2)} ${tx.currency}` : `${number(tx.dinars, 2)} DZD`;
  const run = (action: TransactionAction, actor: Actor) => { if (important.includes(action)) setPending({ action, actor }); else actOnTransaction(tx.id, action, actor); };
  const reached = new Set(tx.history.map((h) => h.status));
  const steps = tx.status === "cancelled" || tx.status === "dispute" ? [...flowStatuses.filter((s) => reached.has(s)), tx.status] : flowStatuses;
  const chatOpen = tx.status !== "pending" && tx.status !== "cancelled";
  return <>
    <Link to="/exchanges" className="tx-back"><ArrowLeft size={14} />Mes Échanges</Link>
    <div className="intro"><div><div className="eyebrow">Transaction {tx.id}</div><h1>{tx.role === "buyer" ? "Achat" : "Vente"} de {number(tx.amount, 2)} {tx.currency}</h1><p className="subtitle">Avec {tx.counterpart} · vous êtes l’{tx.role === "buyer" ? "acheteur" : "vendeur"}</p></div><span className={`status-pill tx-status-${tx.status}`}>{statusLabels[tx.status]}</span></div>
    <CustodyBanner />
    <div className="tx-layout">
      <section className="tx-card"><h2>Détails</h2><dl className="trade-facts"><div><dt>Vous envoyez</dt><dd>{sent}</dd></div><div><dt>Vous recevez</dt><dd>{received}</dd></div><div><dt>Taux appliqué</dt><dd>1 {tx.currency} = {number(tx.rate, 2)} DZD</dd></div><div><dt>Moyen de paiement</dt><dd>{tx.payment}</dd></div><div><dt>Frais DZ Exchange</dt><dd>Aucun</dd></div><div><dt>Qui paie en premier</dt><dd>{payerOf(tx) === "me" ? "Vous (DZD)" : `${tx.counterpart} (DZD)`}</dd></div></dl></section>
      <section className="tx-card"><h2>Chronologie</h2><ol className="tx-timeline">{steps.map((status) => { const event = [...tx.history].reverse().find((h) => h.status === status); const bad = status === "cancelled" || status === "dispute"; return <li key={status} className={event ? (bad ? "is-bad" : "is-done") : ""}><span className="tx-dot">{event ? bad ? (status === "cancelled" ? <XCircle size={14} /> : <AlertTriangle size={14} />) : <Check size={13} /> : <Circle size={9} />}</span><div><strong>{statusLabels[status]}</strong>{event && <small>{time(event.at)} · {event.actor === "me" ? "Vous" : event.actor === "counterpart" ? `${tx.counterpart} (démo)` : "Système"}</small>}</div></li>; })}</ol></section>
      <section className="tx-card tx-actions"><h2>Actions</h2>
        {mine.length === 0 && theirs.length === 0 && <p className="subtitle">Aucune action disponible pour ce statut.</p>}
        {chatOpen && offer && <Button variant="chat" onClick={() => requestChat(offer)}><LockKeyhole />Contacter le {other}</Button>}
        {mine.map((action) => <Button key={action} variant={action === "cancel" || action === "dispute" ? "ghost" : "gold"} onClick={() => run(action, "me")}>{action === "open_chat" ? `Contacter le ${other}` : labels[action]}</Button>)}
        {theirs.length > 0 && <div className="tx-demo"><p>En attente de {tx.counterpart}. Dans cette démonstration, vous pouvez simuler sa réponse :</p>{theirs.map((action) => <Button key={action} variant="outline" size="sm" onClick={() => run(action, "counterpart")}>Simuler : {labels[action].replace("mon", "son")} ({tx.counterpart})</Button>)}</div>}
        <p className="text-[10px] text-muted-foreground">Un paiement n’est considéré comme reçu qu’après confirmation explicite de la personne qui le reçoit. DZ Exchange ne vérifie, ne détient ni ne transfère aucun fonds.</p>
      </section>
    </div>
    <Dialog open={pending !== null} onOpenChange={(open) => { if (!open) setPending(null); }}><DialogContent><DialogTitle>{pending ? labels[pending.action] : ""}</DialogTitle><DialogDescription>{pending?.action === "confirm_payment" ? "Confirmez uniquement si vous avez vérifié la réception sur votre compte." : pending?.action === "cancel" ? "La transaction sera annulée définitivement." : "Cette action sera ajoutée à l’historique de la transaction."}{pending?.actor === "counterpart" ? " (Action simulée de l’autre partie.)" : ""}</DialogDescription><div className="trade-buttons"><Button variant="ghost" onClick={() => setPending(null)}>Retour</Button><Button variant="gold" onClick={() => { if (pending) actOnTransaction(tx.id, pending.action, pending.actor); setPending(null); }}>Confirmer</Button></div></DialogContent></Dialog>
  </>;
}
