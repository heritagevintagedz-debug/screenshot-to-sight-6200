import { createFileRoute } from "@tanstack/react-router";
import { TransactionTracking } from "@/features/exchange/transaction-tracking";
export const Route = createFileRoute("/transaction/$id")({ head: () => ({ meta: [{ title: "Suivi de transaction — DZ Exchange" }, { name: "description", content: "Statut, chronologie et actions d’une transaction P2P directe." }, { name: "robots", content: "noindex" }] }), component: Page });
function Page() { const { id } = Route.useParams(); return <TransactionTracking id={id} />; }
