import { useState, type FormEvent } from "react";
import { RotateCcw, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { currencies } from "./model";
import { filterError, type MarketFilters } from "./market-model";

export function MarketFilterPanel({ filters, payments, apply, reset }: { filters: MarketFilters; payments: string[]; apply: (filters: MarketFilters) => void; reset: () => void }) {
  const [draft, setDraft] = useState(filters);
  const [error, setError] = useState("");
  const update = <K extends keyof MarketFilters>(key: K, value: MarketFilters[K]) => setDraft((current) => ({ ...current, [key]: value }));
  const submit = (event: FormEvent) => { event.preventDefault(); const issue = filterError(draft); setError(issue); if (!issue) apply(draft); };
  return <form id="market-filters" className="market-filter-panel" aria-label="Filtres avancés" onSubmit={submit}>
    <div className="market-filter-grid">
      <label>Devise<select className="field-select" value={draft.currency} onChange={(event) => { const value = currencies.find((currency) => currency === event.target.value); if (value) update("currency", value); }}>{currencies.map((currency) => <option key={currency}>{currency}</option>)}</select></label>
      <label>Quantité min. ({draft.currency})<Input type="number" min="0" step="any" placeholder="Sans minimum" value={draft.amountMin} onChange={(event) => update("amountMin", event.target.value)} /></label>
      <label>Quantité max. ({draft.currency})<Input type="number" min="0" step="any" placeholder="Sans maximum" value={draft.amountMax} onChange={(event) => update("amountMax", event.target.value)} /></label>
      <label>Prix min. (DZD)<Input type="number" min="0" step="any" placeholder="Sans minimum" value={draft.priceMin} onChange={(event) => update("priceMin", event.target.value)} /></label>
      <label>Prix max. (DZD)<Input type="number" min="0" step="any" placeholder="Sans maximum" value={draft.priceMax} onChange={(event) => update("priceMax", event.target.value)} /></label>
      <label>Moyen de paiement<select className="field-select" value={draft.payment} onChange={(event) => update("payment", event.target.value)}><option value="all">Tous les paiements</option>{payments.map((payment) => <option key={payment}>{payment}</option>)}</select></label>
      <label>Disponibilité<select className="field-select" value={draft.availability} onChange={(event) => update("availability", event.target.value === "available" ? "available" : event.target.value === "empty" ? "empty" : "all")}><option value="all">Toutes les annonces</option><option value="available">Quantité disponible</option><option value="empty">Quantité épuisée</option></select></label>
      <label className="market-check"><Checkbox checked={draft.verifiedOnly} onCheckedChange={(value) => update("verifiedOnly", value === true)} />Utilisateurs vérifiés uniquement</label>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="market-filter-footer"><Button type="button" variant="ghost" onClick={() => { reset(); setError(""); }}><RotateCcw />Réinitialiser</Button><Button type="submit"><Check />Appliquer</Button></div>
  </form>;
}