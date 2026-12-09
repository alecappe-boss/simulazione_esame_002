// Riquadro che contiene i filtri della pagina
function Filtri({ children }) {
    return (
        <div className="grid grid-cols-2 gap-4 rounded-xl border bg-card p-4 shadow-sm sm:flex sm:flex-wrap sm:items-end">
            {children}
        </div>
    )
}

export default Filtri;
