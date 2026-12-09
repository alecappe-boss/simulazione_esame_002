import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, ClipboardList, Percent } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formattaData } from "@/lib/formatta";
import Indicatore from "@/components/Indicatore";
import Messaggio from "@/components/Messaggio";
import StatoBadge from "@/components/StatoBadge";
import TabellaCard from "@/components/TabellaCard";
import Vuoto from "@/components/Vuoto";

function DashboardDipendente({ vaiA }) {
    const token = localStorage.getItem("token");

    const [assegnazioni, setAssegnazioni] = useState([]);
    const [errore, setErrore] = useState("");
    const [conferma, setConferma] = useState("");
    const [caricamento, setCaricamento] = useState(true);
    const [ricarica, setRicarica] = useState(0);

    // Si carica all'apertura e di nuovo dopo ogni "Completa"
    useEffect(() => {
        async function caricaAssegnazioni() {
            try {
                const risposta = await fetch("/api/assegnazioni-corsi", {
                    headers: { Authorization: "Bearer " + token }
                });
                const dati = await risposta.json();
                if (!risposta.ok) {
                    setErrore(dati.errore);
                } else {
                    setAssegnazioni(dati);
                }
            } catch {
                setErrore("Server non raggiungibile, riprova più tardi");
            }
            setCaricamento(false);
        }

        caricaAssegnazioni();
    }, [ricarica, token]);

    async function completa(id) {
        setConferma("");
        try {
            const risposta = await fetch("/api/assegnazioni-corsi/" + id + "/completa", {
                method: "PUT",
                headers: { Authorization: "Bearer " + token }
            });
            const dati = await risposta.json();
            if (!risposta.ok) {
                setErrore(dati.errore);
                return;
            }
            setErrore("");
            setConferma('Corso "' + dati.corso + '" segnato come completato.');
            setRicarica(ricarica + 1);
        } catch {
            setErrore("Server non raggiungibile, riprova più tardi");
        }
    }

    // Conteggi per il riepilogo
    const daFare = assegnazioni.filter((a) => a.stato === "Assegnato").length;
    const scaduti = assegnazioni.filter((a) => a.stato === "Scaduto").length;
    const completati = assegnazioni.filter((a) => a.stato === "Completato").length;
    const annullati = assegnazioni.filter((a) => a.stato === "Annullato").length;

    let percentuale = 0;
    if (assegnazioni.length - annullati > 0) {
        percentuale = Math.round((completati / (assegnazioni.length - annullati)) * 100);
    }

    // Corsi ancora da completare, i più urgenti per primi
    const inScadenza = assegnazioni
        .filter((a) => a.stato === "Assegnato" || a.stato === "Scaduto")
        .sort((a, b) => a.dataScadenza.localeCompare(b.dataScadenza))
        .slice(0, 5);

    if (caricamento) {
        return <p className="text-sm text-muted-foreground">Caricamento...</p>
    }

    return (
        <div className="flex flex-col gap-6">
            <Messaggio tipo="errore" testo={errore} />
            <Messaggio tipo="conferma" testo={conferma} />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Indicatore titolo="Da completare" valore={daFare} icona={ClipboardList} colore="bg-blue-50 text-blue-700" />
                <Indicatore titolo="Scaduti" valore={scaduti} icona={AlertTriangle} colore="bg-red-50 text-red-700" />
                <Indicatore titolo="Completati" valore={completati} icona={CheckCircle2} colore="bg-green-50 text-green-700" />
                <Indicatore titolo="Completamento" valore={percentuale + "%"} icona={Percent} colore="bg-primary/10 text-primary" />
            </div>

            <div>
                <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-lg font-semibold">Da completare</h2>
                    <Button variant="ghost" onClick={() => vaiA("I miei corsi")}>Vedi tutti i miei corsi</Button>
                </div>

                <TabellaCard>
                    {inScadenza.length === 0 ? (
                        <Vuoto testo="Non hai corsi da completare." />
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Corso</TableHead>
                                    <TableHead>Categoria</TableHead>
                                    <TableHead>Scadenza</TableHead>
                                    <TableHead>Stato</TableHead>
                                    <TableHead></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {inScadenza.map((a) => (
                                    <TableRow key={a.id}>
                                        <TableCell className="whitespace-normal font-medium">{a.corso}</TableCell>
                                        <TableCell className="text-muted-foreground">{a.categoria}</TableCell>
                                        <TableCell>{formattaData(a.dataScadenza)}</TableCell>
                                        <TableCell><StatoBadge testo={a.stato} /></TableCell>
                                        <TableCell className="text-right">
                                            {a.stato === "Assegnato" && (
                                                <Button size="sm" onClick={() => completa(a.id)}>Completa</Button>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </TabellaCard>
            </div>
        </div>
    )
}

export default DashboardDipendente;
