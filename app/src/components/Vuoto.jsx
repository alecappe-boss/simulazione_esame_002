import { Inbox } from "lucide-react";

// Messaggio mostrato al posto della tabella quando non ci sono dati
function Vuoto({ testo }) {
    return (
        <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
            <Inbox className="size-8" />
            <p className="text-sm">{testo}</p>
        </div>
    )
}

export default Vuoto;
