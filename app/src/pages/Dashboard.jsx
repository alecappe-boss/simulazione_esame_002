import { useState } from "react";
import { BookOpen, GraduationCap, LayoutDashboard, LogOut, BarChart3, ClipboardList, Users, Library } from "lucide-react";
import DashboardDipendente from "./DashboardDipendente";
import DashboardReferente from "./DashboardReferente";
import IMieiCorsi from "./IMieiCorsi";
import CatalogoCorsi from "./CatalogoCorsi";
import Dipendenti from "./Dipendenti";
import Assegnazioni from "./Assegnazioni";
import Statistiche from "./Statistiche";

function Dashboard({ utente, onEsci }) {
    const [pagina, setPagina] = useState("Dashboard");

    // Le voci di menu dipendono dal ruolo
    let voci = ["I miei corsi"];
    if (utente.ruolo === "Referente") {
        voci = ["Catalogo corsi", "Dipendenti", "Assegnazioni", "Statistiche"];
    }

    // Icona e breve descrizione di ogni pagina
    const icone = {
        "Dashboard": LayoutDashboard,
        "I miei corsi": BookOpen,
        "Catalogo corsi": Library,
        "Dipendenti": Users,
        "Assegnazioni": ClipboardList,
        "Statistiche": BarChart3,
    };
    const iniziali = utente.nome[0] + utente.cognome[0];

    return (
        <div className="flex min-h-screen flex-col bg-muted md:flex-row">
            <aside className="flex w-full shrink-0 flex-col gap-3 bg-slate-900 p-3 md:gap-6 md:p-4 text-slate-200 md:sticky md:top-0 md:h-screen md:w-60">
                <div className="flex items-center gap-3 px-2 pt-1 md:pt-2">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                        <GraduationCap className="size-5" />
                    </div>
                    <div className="leading-tight">
                        <div className="font-semibold text-white">Academy</div>
                        <div className="text-xs text-slate-400">Formazione aziendale</div>
                    </div>
                    <div className="ml-auto flex items-center gap-2 md:hidden">
                        <div className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{iniziali}</div>
                        <button onClick={onEsci} title="Esci" className="rounded-md p-2 text-slate-300 hover:bg-slate-700 hover:text-white">
                            <LogOut className="size-4" />
                        </button>
                    </div>
                </div>

                <nav className="flex flex-1 flex-row gap-1 overflow-x-auto md:flex-col md:overflow-visible">
                    {["Dashboard", ...voci].map((voce) => {
                        const Icona = icone[voce];
                        return (
                            <button
                                key={voce}
                                onClick={() => setPagina(voce)}
                                className={
                                    "flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm md:gap-3 font-medium transition-colors " +
                                    (pagina === voce
                                        ? "bg-primary text-primary-foreground"
                                        : "text-slate-300 hover:bg-slate-800 hover:text-white")
                                }
                            >
                                <Icona className="size-4" />
                                {voce}
                            </button>
                        )
                    })}
                </nav>

                <div className="hidden items-center gap-3 rounded-lg bg-slate-800 p-3 md:flex">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                        {iniziali}
                    </div>
                    <div className="min-w-0 flex-1 leading-tight">
                        <div className="truncate text-sm font-medium text-white">{utente.nome} {utente.cognome}</div>
                        <div className="text-xs text-slate-400">{utente.ruolo}</div>
                    </div>
                    <button onClick={onEsci} title="Esci" className="rounded-md p-2 text-slate-300 hover:bg-slate-700 hover:text-white">
                        <LogOut className="size-4" />
                    </button>
                </div>
            </aside>

            <main className="mx-auto flex w-full min-w-0 max-w-[1600px] flex-1 flex-col gap-6 p-4 md:p-6">
                {pagina === "Dashboard" && (
                    <>
                        <div>
                            <h1 className="text-3xl font-semibold tracking-tight">Benvenuto {utente.nome}</h1>
                            <p className="mt-1 text-muted-foreground">
                                {utente.ruolo === "Referente" ? "Ecco la situazione dei corsi dell'Academy." : "Ecco la situazione dei tuoi corsi."}
                            </p>
                        </div>
                        {utente.ruolo === "Referente" ? <DashboardReferente vaiA={setPagina} /> : <DashboardDipendente vaiA={setPagina} />}
                    </>
                )}

                {pagina === "I miei corsi" && <IMieiCorsi />}
                {pagina === "Catalogo corsi" && <CatalogoCorsi />}
                {pagina === "Dipendenti" && <Dipendenti />}
                {pagina === "Assegnazioni" && <Assegnazioni />}
                {pagina === "Statistiche" && <Statistiche />}
            </main>
        </div>
    )
}

export default Dashboard;
