import { GraduationCap, CheckCircle2 } from "lucide-react";

// Struttura comune di Login e Registrazione: pannello di presentazione + form
function AuthLayout({ children }) {
    const punti = [
        "Corsi assegnati sempre sotto controllo",
        "Scadenze e stati chiari a colpo d'occhio",
        "Statistiche di completamento per categoria",
    ];

    return (
        <main className="grid min-h-screen lg:grid-cols-2">
            <section className="hidden flex-col justify-between bg-slate-900 p-12 text-white lg:flex">
                <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-lg bg-primary">
                        <GraduationCap className="size-6" />
                    </div>
                    <span className="text-xl font-semibold">Academy aziendale</span>
                </div>

                <div>
                    <h1 className="text-4xl font-semibold leading-tight tracking-tight">
                        La formazione dei tuoi dipendenti, in un unico posto.
                    </h1>
                    <ul className="mt-8 flex flex-col gap-4 text-slate-300">
                        {punti.map((p) => (
                            <li key={p} className="flex items-center gap-3">
                                <CheckCircle2 className="size-5 text-primary" />
                                {p}
                            </li>
                        ))}
                    </ul>
                </div>

                <p className="text-sm text-slate-500">Academy aziendale - gestione dei percorsi formativi interni</p>
            </section>

            <section className="flex items-center justify-center bg-muted p-6">
                <div className="flex w-full max-w-sm flex-col gap-6">
                    <div className="flex items-center justify-center gap-2 text-xl font-semibold text-primary lg:hidden">
                        <GraduationCap className="size-6" />
                        Academy aziendale
                    </div>
                    {children}
                </div>
            </section>
        </main>
    )
}

export default AuthLayout;
