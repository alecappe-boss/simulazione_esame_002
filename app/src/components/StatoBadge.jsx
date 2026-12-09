import { Badge } from "@/components/ui/badge";

// Badge colorato per gli stati (assegnazioni e corsi).
function StatoBadge({ testo }) {
    let colore = "bg-slate-100 text-slate-700";

    if (testo === "Assegnato") {
        colore = "bg-blue-50 text-blue-700";
    } else if (testo === "Completato" || testo === "Attivo") {
        colore = "bg-green-50 text-green-700";
    } else if (testo === "Scaduto") {
        colore = "bg-red-50 text-red-700";
    }

    return (
        <Badge className={"h-6 gap-1.5 border-transparent px-2.5 " + colore}>
            <span className="size-1.5 rounded-full bg-current" />
            {testo}
        </Badge>
    )
}

export default StatoBadge;
