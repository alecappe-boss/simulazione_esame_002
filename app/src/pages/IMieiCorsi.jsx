import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Campo from "@/components/Campo";
import Filtri from "@/components/Filtri";
import Modale from "@/components/Modale";
import Pagina from "@/components/Pagina";
import TabellaCard from "@/components/TabellaCard";
import Vuoto from "@/components/Vuoto";
import { formattaData } from "@/lib/formatta";
import Messaggio from "@/components/Messaggio";
import StatoBadge from "@/components/StatoBadge";

const STATI = ["Assegnato", "Completato", "Scaduto", "Annullato"];

function IMieiCorsi() {
    const token = localStorage.getItem("token");

    const [assegnazioni, setAssegnazioni] = useState([]);
    const [categorie, setCategorie] = useState([]);
    const [stato, setStato] = useState("");
    const [categoriaId, setCategoriaId] = useState("");
    const [scadenzaDa, setScadenzaDa] = useState("");
    const [scadenzaA, setScadenzaA] = useState("");
    const [dettaglio, setDettaglio] = useState(null);
    const [errore, setErrore] = useState("");
    const [conferma, setConferma] = useState("");
    const [caricamento, setCaricamento] = useState(true);

    // Le categorie servono per il filtro
    useEffect(() => {
        async function caricaCategorie() {
            try {
                const risposta = await fetch("/api/categorie", {
                    headers: { Authorization: "Bearer " + token }
                });
                if (risposta.ok) {
                    setCategorie(await risposta.json());
                }
            } catch {
                setErrore("Server non raggiungibile, riprova più tardi");
            }
        }

        caricaCategorie();
    }, []);

    // Ogni volta che cambia un filtro si ricarica l'elenco
    useEffect(() => {
        caricaAssegnazioni();
    }, [stato, categoriaId, scadenzaDa, scadenzaA]);

    // Quando compare un messaggio si torna in cima alla pagina
    useEffect(() => {
        if (errore || conferma) {
            window.scrollTo(0, 0);
        }
    }, [errore, conferma]);

    async function caricaAssegnazioni() {
        const parametri = [];
        if (stato) parametri.push("stato=" + stato);
        if (categoriaId) parametri.push("categoriaId=" + categoriaId);
        if (scadenzaDa) parametri.push("scadenzaDa=" + scadenzaDa);
        if (scadenzaA) parametri.push("scadenzaA=" + scadenzaA);

        setCaricamento(true);
        try {
            const risposta = await fetch("/api/assegnazioni-corsi?" + parametri.join("&"), {
                headers: { Authorization: "Bearer " + token }
            });
            const dati = await risposta.json();
            if (!risposta.ok) {
                setErrore(dati.errore);
            } else {
                setErrore("");
                setAssegnazioni(dati);
            }
        } catch {
            setErrore("Server non raggiungibile, riprova più tardi");
        }
        setCaricamento(false);
    }

    async function mostraDettaglio(id) {
        try {
            const risposta = await fetch("/api/assegnazioni-corsi/" + id, {
                headers: { Authorization: "Bearer " + token }
            });
            const dati = await risposta.json();
            if (!risposta.ok) {
                setErrore(dati.errore);
                return;
            }
            setErrore("");
            setDettaglio(dati);
        } catch {
            setErrore("Server non raggiungibile, riprova più tardi");
        }
    }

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
            setDettaglio(null);
            caricaAssegnazioni();
        } catch {
            setErrore("Server non raggiungibile, riprova più tardi");
        }
    }

    return (
        <Pagina titolo="I miei corsi" sottotitolo="I corsi che ti sono stati assegnati, con scadenze e stato.">
                <Filtri>
                    <Campo etichetta="Stato" id="stato">
                        <NativeSelect id="stato" value={stato} onChange={(e) => setStato(e.target.value)}>
                            <NativeSelectOption value="">Tutti</NativeSelectOption>
                            {STATI.map((s) => (
                                <NativeSelectOption key={s} value={s}>{s}</NativeSelectOption>
                            ))}
                        </NativeSelect>
                    </Campo>

                    <Campo etichetta="Categoria" id="categoria">
                        <NativeSelect id="categoria" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
                            <NativeSelectOption value="">Tutte</NativeSelectOption>
                            {categorie.map((c) => (
                                <NativeSelectOption key={c.id} value={c.id}>{c.nome}</NativeSelectOption>
                            ))}
                        </NativeSelect>
                    </Campo>

                    <Campo etichetta="Scadenza dal" id="scadenzaDa">
                        <Input id="scadenzaDa" type="date" value={scadenzaDa} onChange={(e) => setScadenzaDa(e.target.value)} />
                    </Campo>

                    <Campo etichetta="Scadenza al" id="scadenzaA">
                        <Input id="scadenzaA" type="date" value={scadenzaA} onChange={(e) => setScadenzaA(e.target.value)} />
                    </Campo>
                </Filtri>

                {errore ? <Messaggio tipo="errore" testo={errore} /> : <Messaggio tipo="conferma" testo={conferma} />}

                {dettaglio && (
                    <Modale titolo={dettaglio.corso} sottotitolo={dettaglio.categoria} onChiudi={() => setDettaglio(null)}>
                        <dl className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <dt className="text-muted-foreground">Durata prevista</dt>
                                <dd className="font-medium">{dettaglio.durataOre} ore</dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">Stato</dt>
                                <dd><StatoBadge testo={dettaglio.stato} /></dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">Data di assegnazione</dt>
                                <dd className="font-medium">{formattaData(dettaglio.dataAssegnazione)}</dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">Data di scadenza</dt>
                                <dd className="font-medium">{formattaData(dettaglio.dataScadenza)}</dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">Data di completamento</dt>
                                <dd className="font-medium">{formattaData(dettaglio.dataCompletamento)}</dd>
                            </div>
                        </dl>
                        <div className="mt-6 flex justify-end gap-2">
                            <Button variant="outline" onClick={() => setDettaglio(null)}>Chiudi</Button>
                            {dettaglio.stato === "Assegnato" && (
                                <Button onClick={() => completa(dettaglio.id)}>Segna come completato</Button>
                            )}
                        </div>
                    </Modale>
                )}

                {caricamento ? (
                    <p className="text-sm text-muted-foreground">Caricamento...</p>
                ) : assegnazioni.length === 0 ? (
                    <TabellaCard><Vuoto testo="Nessun corso trovato." /></TabellaCard>
                ) : (
                    <TabellaCard>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Corso</TableHead>
                                <TableHead>Categoria</TableHead>
                                <TableHead>Durata (ore)</TableHead>
                                <TableHead>Assegnazione</TableHead>
                                <TableHead>Scadenza</TableHead>
                                <TableHead>Stato</TableHead>
                                <TableHead>Completamento</TableHead>
                                <TableHead></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {assegnazioni.map((a) => (
                                <TableRow key={a.id}>
                                    <TableCell className="whitespace-normal font-medium">{a.corso}</TableCell>
                                    <TableCell>{a.categoria}</TableCell>
                                    <TableCell>{a.durataOre}</TableCell>
                                    <TableCell>{formattaData(a.dataAssegnazione)}</TableCell>
                                    <TableCell>{formattaData(a.dataScadenza)}</TableCell>
                                    <TableCell><StatoBadge testo={a.stato} /></TableCell>
                                    <TableCell>{formattaData(a.dataCompletamento)}</TableCell>
                                    <TableCell>
<div className="flex justify-end gap-2">
                                        <Button variant="outline" size="sm" onClick={() => mostraDettaglio(a.id)}>Dettaglio</Button>
                                        {a.stato === "Assegnato" && (
                                            <Button size="sm" onClick={() => completa(a.id)}>Completa</Button>
                                        )}
                                    </div>
</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    </TabellaCard>
                )}
        </Pagina>
    )
}

export default IMieiCorsi;
