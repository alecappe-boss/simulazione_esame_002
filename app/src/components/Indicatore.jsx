// Riquadro con un numero importante (usato nella dashboard)
function Indicatore({ titolo, valore, icona: Icona, colore }) {
    return (
        <div className="flex items-center gap-4 rounded-xl border bg-card p-5 shadow-sm">
            <div className={"flex size-11 shrink-0 items-center justify-center rounded-lg " + colore}>
                <Icona className="size-5" />
            </div>
            <div>
                <div className="text-sm text-muted-foreground">{titolo}</div>
                <div className="text-2xl font-semibold">{valore}</div>
            </div>
        </div>
    )
}

export default Indicatore;
