import { ArrowDownLeft, ArrowUpRight, ShieldCheck, ShieldQuestion, CheckCircle2, Clock3, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useExchange } from "./context";
import { calculateTotal, number, offerAction } from "./model";
import { publicPhoto, publicVerification, successRate, type PublicOffer } from "./market-model";

function SellerAvatar({ offer }: { offer: PublicOffer }) {
  const identity = useExchange();
  const photo = publicPhoto(offer, identity);
  return <span className="avatar market-avatar">{photo ? <img src={photo} alt={`Photo de ${offer.username}`} /> : offer.initials}</span>;
}
export function MarketOfferCard({ offer, openSeller }: { offer: PublicOffer; openSeller: (offer: PublicOffer) => void }) {
  const identity = useExchange();
  const verified = publicVerification(offer, identity);
  const success = successRate(offer);
  const buying = offer.direction === "sell";
  return <article className="market-offer-card" aria-label={`Annonce de ${offer.username}`}>
    <div className="market-seller-column">
      <Button variant="ghost" className="market-seller-button" onClick={() => openSeller(offer)} aria-label={`Voir le profil de ${offer.username}`}><SellerAvatar offer={offer} /><span className="market-seller-name">{offer.username}<small>{offer.trades} transactions</small></span></Button>
      <span className={`market-verification ${verified ? "is-verified" : ""}`}>{verified ? <ShieldCheck size={14} /> : <ShieldQuestion size={14} />}{verified ? "Vérifié · démo" : verified === false ? "Non vérifié · démo" : "Vérification non renseignée"}</span>
      {success !== undefined && <span className="market-success"><CheckCircle2 size={13} />{number(success, 1)} % de réussite</span>}
      {offer.responseMinutes !== undefined && <span className="market-success"><Clock3 size={13} />Réponse moyenne : {number(offer.responseMinutes)} min</span>}
    </div>
    <div className="market-price-column"><span className="market-label">Prix par {offer.currency}</span><div className="market-price">{number(offer.rate, 2)}<small>DZD</small></div>
      <dl className="market-offer-details"><div><dt>Disponible</dt><dd>{number(offer.amount, 2)} {offer.currency}</dd></div><div><dt>Minimum</dt><dd>{offer.minimum !== undefined ? `${number(offer.minimum, 2)} ${offer.currency}` : "Non renseigné"}</dd></div><div><dt>Maximum</dt><dd>{number(offer.amount, 2)} {offer.currency}</dd></div><div><dt>Équivalent max.</dt><dd>{number(calculateTotal(offer.amount, offer.rate), 2)} DZD</dd></div></dl>
    </div>
    <div className="market-payment-column"><span className="market-label">Moyens de paiement</span><div className="market-payment-tags">{offer.payments.map((payment) => <span key={payment}>{payment}</span>)}</div><Button variant={buying ? "purchase" : "sell"} className="market-trade-action" disabled={offer.amount <= 0} onClick={() => identity.setTradeOffer(offer)}>{buying ? <ArrowDownLeft /> : <ArrowUpRight />}{offerAction(offer.direction)} {offer.currency}</Button></div>
  </article>;
}
export function PublicSellerDialog({ offer, close, offers, selectSeller }: { offer: PublicOffer | null; close: () => void; offers: PublicOffer[]; selectSeller: (name: string) => void }) {
  const identity = useExchange();
  const verified = offer ? publicVerification(offer, identity) : undefined;
  const sellerOffers = offers.filter((item) => item.username === offer?.username);
  // Repeated advertisements are not additional transactions or reviews.
  const representative = sellerOffers.reduce<PublicOffer | null>((best, item) => !best || item.trades > best.trades ? item : best, offer);
  const success = representative ? successRate(representative) : undefined;
  return <Dialog open={offer !== null} onOpenChange={(open) => { if (!open) close(); }}><DialogContent className="market-public-profile"><DialogTitle>Profil public</DialogTitle><DialogDescription>Profil de démonstration · {offer?.username}</DialogDescription>{offer && <>
    <div className="market-public-identity"><SellerAvatar offer={offer} /><div><h3>{offer.username}</h3><span className={`market-verification ${verified ? "is-verified" : ""}`}><ShieldCheck size={14} />{verified ? "Vérifié · démo" : verified === false ? "Non vérifié · démo" : "Vérification non renseignée"}</span></div></div>
    <dl className="market-public-details"><div><dt>Inscription</dt><dd>{offer.joinedAt ?? "Non renseignée"}</dd></div><div><dt>Transactions réalisées</dt><dd>{representative?.trades ?? 0}</dd></div>{success !== undefined && <div><dt>Taux de réussite</dt><dd>{number(success, 1)} %</dd></div>}<div><dt>Évaluations</dt><dd>Non renseignées</dd></div><div><dt>Annonces dans ce marché</dt><dd>{sellerOffers.length}</dd></div></dl>
    <p className="market-private-note"><LockKeyhole size={14} />Aucune information personnelle privée affichée.</p><Button onClick={() => { selectSeller(offer.username); close(); }}>Voir ses annonces<ArrowUpRight /></Button>
  </>}</DialogContent></Dialog>;
}