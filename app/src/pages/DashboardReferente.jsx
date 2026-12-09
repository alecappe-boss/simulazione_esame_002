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

function DashboardReferente({ vaiA }) {
    const token = localStorage.getItem("token");

    const [assegnazioni, setAssegnazioni] = useState([]);
    const [errore, setErrore] = useState("");
    const [caricamento, setCaricamento] = useState(true);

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
    }, []);

    // Conteggi per il riepilogo
    const aperte = assegnazioni.filter((a) => a.stato === "Assegnato").length;
    const scadute = assegnazioni.filter((a) => a.stato === "Scaduto");
    const completate = assegnazioni.filter((a) => a.stato === "Completato").length;
    const annullate = assegnazioni.filter((a) => a.stato === "Annullato").length;

    let percentuale = 0;
    if (assegnazioni.length - annullate > 0) {
        percentuale = Math.round((completate / (assegnazioni.length - annullate)) * 100);
    }

    // Le assegnazioni scadute da più tempo per prime
    const daGestire = [...scadute]
        .sort((a, b) => a.dataScadenza.localeCompare(b.dataScadenza))
        .slice(0, 5);

    if (caricamento) {
        return <p className="text-sm text-muted-foreground">Caricamento...</p>
    }

    return (
        <div className="flex flex-col gap-6">
            <Messaggio tipo="errore" testo={errore} />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Indicatore titolo="In corso" valore={aperte} icona={ClipboardList} colore="bg-blue-50 text-blue-700" />
                <Indicatore titolo="Scadute" valore={scadute.length} icona={AlertTriangle} colore="bg-red-50 text-red-700" />
                <Indicatore titolo="Completate" valore={completate} icona={CheckCircle2} colore="bg-green-50 text-green-700" />
                <Indicatore titolo="Completamento" valore={percentuale + "%"} icona={Percent} colore="bg-primary/10 text-primary" />
            </div>

            <div>
                <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-lg font-semibold">Assegnazioni scadute da gestire</h2>
                    <Button variant="ghost" onClick={() => vaiA("Assegnazioni")}>Vai alle assegnazioni</Button>
                </div>

                <TabellaCard>
                    {daGestire.length === 0 ? (
                        <Vuoto testo="Non ci sono assegnazioni scadute." />
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Dipendente</TableHead>
                                    <TableHead>Corso</TableHead>
                                    <TableHead>Scadenza</TableHead>
                                    <TableHead>Stato</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {daGestire.map((a) => (
                                    <TableRow key={a.id}>
                                        <TableCell className="font-medium">{a.dipendenteCognome} {a.dipendenteNome}</TableCell>
                                        <TableCell className="whitespace-normal">{a.corso}</TableCell>
                                        <TableCell>{formattaData(a.dataScadenza)}</TableCell>
                                        <TableCell><StatoBadge testo={a.stato} /></TableCell>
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

export default DashboardReferente;
