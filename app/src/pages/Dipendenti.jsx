import { useEffect, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Messaggio from "@/components/Messaggio";
import Pagina from "@/components/Pagina";
import TabellaCard from "@/components/TabellaCard";

function Dipendenti() {
    const token = localStorage.getItem("token");

    const [dipendenti, setDipendenti] = useState([]);
    const [caricamento, setCaricamento] = useState(true);
    const [errore, setErrore] = useState("");

    useEffect(() => {
        async function caricaDipendenti() {
            try {
                const risposta = await fetch("/api/dipendenti", {
                    headers: { Authorization: "Bearer " + token }
                });
                const dati = await risposta.json();
                if (!risposta.ok) {
                    setErrore(dati.errore);
                } else {
                    setDipendenti(dati);
                }
            } catch {
                setErrore("Server non raggiungibile, riprova più tardi");
            }
            setCaricamento(false);
        }

        caricaDipendenti();
    }, []);

    return (
        <Pagina titolo="Dipendenti" sottotitolo="I dipendenti dell'azienda a cui puoi assegnare i corsi.">
                <Messaggio tipo="errore" testo={errore} />

                {caricamento ? (
                    <p className="text-sm text-muted-foreground">Caricamento...</p>
                ) : (
                    <TabellaCard>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Dipendente</TableHead>
                                <TableHead>Email</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {dipendenti.map((d) => (
                                <TableRow key={d.id}>
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <div className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                                                {d.nome[0]}{d.cognome[0]}
                                            </div>
                                            <span className="font-medium">{d.cognome} {d.nome}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">{d.email}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    </TabellaCard>
                )}
        </Pagina>
    )
}

export default Dipendenti;
