// Struttura comune di ogni pagina: titolo, descrizione e pulsante principale
function Pagina({ titolo, sottotitolo, azione, children }) {
    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">{titolo}</h1>
                    <p className="mt-1 text-sm text-muted-foreground">{sottotitolo}</p>
                </div>
                {azione}
            </div>
            {children}
        </div>
    )
}

export default Pagina;
