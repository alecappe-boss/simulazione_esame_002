// Riquadro bianco con i bordi arrotondati che contiene una tabella
function TabellaCard({ children }) {
    return (
        <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
            {children}
        </div>
    )
}

export default TabellaCard;
