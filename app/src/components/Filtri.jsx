// Riquadro che contiene i filtri della pagina
function Filtri({ children }) {
    return (
        <div className="flex flex-wrap items-end gap-4 rounded-xl border bg-card p-4 shadow-sm">
            {children}
        </div>
    )
}

export default Filtri;
