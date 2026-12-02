import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, ArrowLeftRight, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useExchange } from "./context";
import { convertAmount, number, offerAction } from "./model";
import { publicPhoto, type PublicOffer } from "./market-model";
import { minimumOf, tradeLimitError } from "./transaction-model";
import { CustodyBanner } from "./shared";

export function TradeDialog() {
  const { tradeOffer, setTradeOffer } = useExchange();
  return <Dialog open={tradeOffer !== null} onOpenChange={(open) => { if (!open) setTradeOffer(null); }}><DialogContent className="trade-modal">{tradeOffer && <TradeForm key={tradeOffer.id} offer={tradeOffer} />}</DialogContent></Dialog>;
}
function TradeForm({ offer }: { offer: PublicOffer }) {
  const identity = useExchange();
  const navigate = useNavigate();
  const [unit, setUnit] = useState<"foreign" | "DZD">("foreign");
  const [value, setValue] = useState("");
  const [payment, setPayment] = useState(offer.payments[0] ?? "");
  const [step, setStep] = useState<"form" | "summary" | "done">("form");
  const submitting = useRef(false);
  const converted = convertAmount(Number(value), unit, offer.rate);
  const error = value === "" ? "" : tradeLimitError(converted.foreign, offer);
  const valid = value !== "" && !error && offer.payments.includes(payment);
  const buying = offer.direction === "sell";
  const min = minimumOf(offer);
  const photo = publicPhoto(offer, identity);
  const switchUnit = (next: "foreign" | "DZD") => { if (value && unit !== next) setValue(String(next === "DZD" ? converted.dinars : converted.foreign)); setUnit(next); };
  const review = (e: FormEvent) => { e.preventDefault(); if (valid) setStep("summary"); };
  const confirm = () => {
    if (submitting.current || !valid) return;
    submitting.current = true;
    const id = identity.startTransaction(offer, converted.foreign, payment);
    if (!id) { submitting.current = false; return; }
    setStep("done");
    window.setTimeout(() => void navigate({ to: "/transaction/$id", params: { id } }), 900);
  };
  const sent = buying ? `${number(converted.dinars, 2)} DZD` : `${number(converted.foreign, 2)} ${offer.currency}`;
  const received = buying ? `${number(converted.foreign, 2)} ${offer.currency}` : `${number(converted.dinars, 2)} DZD`;
  const header = <div className="trade-party"><span className="avatar">{photo ? <img src={photo} alt={`Photo de ${offer.username}`} /> : offer.initials}</span><div className="min-w-0"><DialogTitle>{offerAction(offer.direction)} {offer.currency}</DialogTitle><DialogDescription>Avec {offer.username} · {offer.currency} / DZD</DialogDescription></div></div>;
  if (step === "done") return <div className="trade-done" role="status"><CheckCircle2 size={44} /><DialogTitle>Transaction créée</DialogTitle><DialogDescription>Ouverture du suivi de la transaction…</DialogDescription></div>;
  if (step === "summary") return <>{header}<h3 className="trade-section-title">Récapitulatif</h3><dl className="trade-facts"><div><dt>Vous envoyez</dt><dd>{sent}</dd></div><div><dt>Vous recevez</dt><dd>{received}</dd></div><div><dt>Taux appliqué</dt><dd>1 {offer.currency} = {number(offer.rate, 2)} DZD</dd></div><div><dt>Moyen de paiement</dt><dd>{payment}</dd></div><div><dt>Frais DZ Exchange</dt><dd>Aucun</dd></div></dl><CustodyBanner compact /><p className="text-[11px] text-muted-foreground">En confirmant, vous créez une transaction de démonstration. Aucun paiement n’est effectué ni confirmé par la plateforme.</p><div className="trade-buttons"><Button variant="ghost" onClick={() => setStep("form")}><ArrowLeft />Modifier</Button><Button variant={buying ? "purchase" : "sell"} onClick={confirm}>Confirmer la transaction<ArrowRight /></Button></div></>;
  return <>{header}<dl className="trade-facts compact"><div><dt>Prix</dt><dd>{number(offer.rate, 2)} DZD</dd></div><div><dt>Disponible</dt><dd>{number(offer.amount, 2)} {offer.currency}</dd></div><div><dt>Limites</dt><dd>{min > 0 ? `${number(min, 2)}` : "Min. non renseigné"} – {number(offer.amount, 2)} {offer.currency}</dd></div></dl>
    <form className="form-stack" onSubmit={review}><div className="segments"><Button type="button" variant="segment" className="flex-1" data-active={unit === "foreign"} onClick={() => switchUnit("foreign")}>En {offer.currency}</Button><Button type="button" variant="segment" className="flex-1" data-active={unit === "DZD"} onClick={() => switchUnit("DZD")}>En dinars</Button></div>
      <label>Montant en {unit === "foreign" ? offer.currency : "DZD"}<Input autoFocus type="number" inputMode="decimal" min="0.01" step="any" placeholder="100" value={value} onChange={(e) => setValue(e.target.value)} required /></label>
      <div className="conversion-summary"><div><span>Vous envoyez</span><strong>{sent}</strong></div><ArrowLeftRight size={20} /><div><span>Vous recevez</span><strong>{received}</strong></div></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div><p className="mb-3 text-[11px] text-muted-foreground">Moyen de paiement accepté</p><div className="check-options">{offer.payments.map((p) => <label key={p}><input type="radio" name="payment" checked={payment === p} onChange={() => setPayment(p)} />{p}</label>)}</div></div>
      <Button variant={buying ? "purchase" : "sell"} type="submit" disabled={!valid}>Voir le récapitulatif<ArrowRight /></Button>
      <p className="text-center text-[10px] text-muted-foreground">Vérification KYC obligatoire · Aucun paiement sur la plateforme</p></form></>;
}
