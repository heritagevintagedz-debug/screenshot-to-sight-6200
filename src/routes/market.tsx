import { createFileRoute } from "@tanstack/react-router";
import { useDeferredValue, useState } from "react";
import { Plus, Search, ShieldCheck, SlidersHorizontal, RotateCcw, ArrowDownLeft, ArrowUpRight, ArrowDownWideNarrow, X, Info, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useExchange } from "@/features/exchange/context";
import { CustodyBanner } from "@/features/exchange/shared";
import { currencies, rates, type Currency, type Direction } from "@/features/exchange/model";
import { countFilters, emptyFilters, selectMarketOffers, type MarketSort, type PublicOffer } from "@/features/exchange/market-model";
import { MarketFilterPanel } from "@/features/exchange/market-filters";
import { MarketOfferCard, PublicSellerDialog } from "@/features/exchange/market-offer";

function MarketLoading() {
  return <div className="market-loading" role="status" aria-label="Chargement des annonces"><span className="sr-only">Chargement des annonces…</span><div /><div /><div /></div>;
}
export const Route = createFileRoute("/market")({
  head: () => ({ meta: [
    { title: "Marché P2P — DZ Exchange" },
    { name: "description", content: "Achetez et vendez EUR, USD et CAD contre DZD directement entre pairs, sans fonds conservés." },
    { property: "og:title", content: "Marché P2P — DZ Exchange" },
    { property: "og:description", content: "Choisissez votre devise, votre montant et votre contrepartie sur le marché P2P." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: Market, pendingComponent: MarketLoading,
});
function Market() {
  const identity = useExchange();
  const { offers, requestPublish } = identity;
  const [filters, setFilters] = useState(() => emptyFilters("EUR"));
  const [action, setAction] = useState<Direction>("buy");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [sort, setSort] = useState<MarketSort>("recommended");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [seller, setSeller] = useState<PublicOffer | null>(null);
  const currency = filters.currency;
  const displayed = selectMarketOffers(offers, filters, action, deferredSearch, sort, identity);
  const baseCount = offers.filter((offer) => offer.currency === currency && offer.direction === (action === "buy" ? "sell" : "buy")).length;
  const filterCount = countFilters(filters);
  const payments = [...new Set(offers.flatMap((offer) => offer.payments))].sort();
  const switchCurrency = (next: Currency) => setFilters((current) => ({ ...current, currency: next }));
  const reset = () => { setFilters(emptyFilters(currency)); setSearch(""); setSort("recommended"); };
  return <div className="market-page">
    <div className="intro"><div><div className="eyebrow"><ShieldCheck size={13} />Directement entre pairs</div><h1>Marché P2P</h1><p className="subtitle">Vos devises. Votre prix. Votre contrepartie.</p></div><Button className="intro-action text-xs" onClick={requestPublish}><Plus />Publier une offre</Button></div>
    <nav className="market-pair-tabs" aria-label="Marchés de devises">{currencies.map((pair) => <Button variant="ghost" key={pair} data-active={currency === pair} aria-pressed={currency === pair} onClick={() => switchCurrency(pair)}><span className="market-currency-symbol" aria-hidden="true">{rates[pair].symbol}</span>{pair} / DZD</Button>)}</nav>
    <div className="market-toolbar"><div className="market-modes" data-mode={action} aria-label="Type d’échange"><Button variant="ghost" data-active={action === "buy"} aria-pressed={action === "buy"} onClick={() => setAction("buy")}><ArrowDownLeft />Acheter</Button><Button variant="ghost" data-active={action === "sell"} aria-pressed={action === "sell"} onClick={() => setAction("sell")}><ArrowUpRight />Vendre</Button></div>
      <div className="market-search"><Search /><Input type="search" aria-label="Rechercher une annonce ou un vendeur" placeholder="Annonce ou vendeur…" value={search} onChange={(event) => setSearch(event.target.value)} />{search && <Button variant="ghost" size="icon" aria-label="Effacer la recherche" title="Effacer la recherche" onClick={() => setSearch("")}><X /></Button>}</div>
      <Button variant="outline" className="market-filter-toggle" aria-expanded={filtersOpen} aria-controls="market-filters" onClick={() => setFiltersOpen(!filtersOpen)}><SlidersHorizontal />Filtres{filterCount > 0 && <span className="market-filter-count">{filterCount}</span>}</Button>
    </div>
    {filtersOpen && <MarketFilterPanel key={JSON.stringify(filters)} filters={filters} payments={payments} apply={(next) => { setFilters(next); setFiltersOpen(false); }} reset={reset} />}
    <div className="market-results-heading"><h2 aria-live="polite">{displayed.length} annonce{displayed.length !== 1 ? "s" : ""}<span>· {action === "buy" ? "Acheter" : "Vendre"} {currency}</span></h2><div className="market-results-sort"><ArrowDownWideNarrow /><select className="field-select" aria-label="Trier les annonces" value={sort} onChange={(event) => { const value = event.target.value; if (value === "recommended" || value === "price-low" || value === "price-high" || value === "quantity" || value === "success") setSort(value); }}><option value="recommended">Ordre du marché</option><option value="price-low">Prix le plus bas</option><option value="price-high">Prix le plus élevé</option><option value="quantity">Quantité disponible</option><option value="success">Meilleur taux de réussite</option></select></div></div>
    <p className="market-demo-caption"><Info />Annonces de démonstration · Taux et statistiques non réels</p>
    <div className="market-offer-list" aria-busy={search !== deferredSearch}>{displayed.map((offer) => <MarketOfferCard key={offer.id} offer={offer} openSeller={setSeller} />)}{displayed.length === 0 && <div className="market-empty"><SearchX /><h3>{baseCount === 0 ? "Aucune annonce disponible" : "Aucun résultat"}</h3><p>{baseCount === 0 ? `Il n’y a pas encore d’annonce pour ${action === "buy" ? "acheter" : "vendre"} des ${currency}.` : "Aucune annonce ne correspond à votre recherche ou à vos filtres."}</p>{baseCount > 0 ? <Button variant="outline" onClick={reset}><RotateCcw />Réinitialiser les filtres</Button> : <Button onClick={requestPublish}><Plus />Publier une offre</Button>}</div>}</div>
    <CustodyBanner />
    <PublicSellerDialog offer={seller} close={() => setSeller(null)} offers={offers} selectSeller={(name) => { setFilters(emptyFilters(currency)); setSearch(name); }} />
  </div>;
}
