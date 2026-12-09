import { useEffect } from "react";
import { X } from "lucide-react";

// Finestra sopra la pagina, usata per i form e per il dettaglio
function Modale({ titolo, sottotitolo, onChiudi, children }) {
    // Con il tasto Esc la finestra si chiude
    useEffect(() => {
        function gestisciTasto(e) {
            if (e.key === "Escape") {
                onChiudi();
            }
        }
        window.addEventListener("keydown", gestisciTasto);
        return () => window.removeEventListener("keydown", gestisciTasto);
    }, [onChiudi]);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={onChiudi}>
            <div className="max-h-full w-full max-w-lg overflow-y-auto rounded-2xl bg-card p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="mb-5 flex items-start justify-between gap-4">
                    <div>
                        <h2 className="text-lg font-semibold">{titolo}</h2>
                        {sottotitolo && <p className="mt-1 text-sm text-muted-foreground">{sottotitolo}</p>}
                    </div>
                    <button onClick={onChiudi} aria-label="Chiudi finestra" className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
                        <X className="size-5" />
                    </button>
                </div>
                {children}
            </div>
        </div>
    )
}

export default Modale;
