import { useEffect, useState } from "react";
import { Ban, Pencil, Plus, Trash2 } from "lucide-react";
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

function Assegnazioni() {
    const token = localStorage.getItem("token");

    const [assegnazioni, setAssegnazioni] = useState([]);
    const [dipendenti, setDipendenti] = useState([]);
    const [corsi, setCorsi] = useState([]);
    const [categorie, setCategorie] = useState([]);
    const [caricamento, setCaricamento] = useState(true);
    const [errore, setErrore] = useState("");
    const [conferma, setConferma] = useState("");

    // Filtri
    const [dipendenteId, setDipendenteId] = useState("");
    const [corsoId, setCorsoId] = useState("");
    const [categoriaId, setCategoriaId] = useState("");
    const [stato, setStato] = useState("");
    const [scadenzaDa, setScadenzaDa] = useState("");
    const [scadenzaA, setScadenzaA] = useState("");

    // Form di nuova assegnazione
    const [nuovaAperta, setNuovaAperta] = useState(false);
    const [nCorsoId, setNCorsoId] = useState("");
    const [nDipendenteId, setNDipendenteId] = useState("");
    const [nScadenza, setNScadenza] = useState("");

    // Form di modifica
    const [modificaId, setModificaId] = useState(null);
    const [mTitolo, setMTitolo] = useState("");
    const [mAssegnazione, setMAssegnazione] = useState("");
    const [mScadenza, setMScadenza] = useState("");
    const [mStato, setMStato] = useState("");
    const [mCompletamento, setMCompletamento] = useState("");

    // Dipendenti, corsi e categorie servono per i filtri e per i form
    useEffect(() => {
        async function caricaElenchi() {
            try {
                const rispostaDipendenti = await fetch("/api/dipendenti", {
                    headers: { Authorization: "Bearer " + token }
                });
                if (rispostaDipendenti.ok) {
                    setDipendenti(await rispostaDipendenti.json());
                }

                const rispostaCorsi = await fetch("/api/corsi", {
                    headers: { Authorization: "Bearer " + token }
                });
                if (rispostaCorsi.ok) {
                    setCorsi(await rispostaCorsi.json());
                }

                const rispostaCategorie = await fetch("/api/categorie", {
                    headers: { Authorization: "Bearer " + token }
                });
                if (rispostaCategorie.ok) {
                    setCategorie(await rispostaCategorie.json());
                }
            } catch {
                setErrore("Server non raggiungibile, riprova più tardi");
            }
        }

        caricaElenchi();
    }, []);

    // Ogni volta che cambia un filtro si ricarica l'elenco
    useEffect(() => {
        caricaAssegnazioni();
    }, [dipendenteId, corsoId, categoriaId, stato, scadenzaDa, scadenzaA]);

    // Quando compare un messaggio si torna in cima alla pagina
    useEffect(() => {
        if (errore || conferma) {
            window.scrollTo(0, 0);
        }
    }, [errore, conferma]);

    async function caricaAssegnazioni() {
        const parametri = [];
        if (dipendenteId) parametri.push("dipendenteId=" + dipendenteId);
        if (corsoId) parametri.push("corsoId=" + corsoId);
        if (categoriaId) parametri.push("categoriaId=" + categoriaId);
        if (stato) parametri.push("stato=" + stato);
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
                setAssegnazioni(dati);
            }
        } catch {
            setErrore("Server non raggiungibile, riprova più tardi");
        }
        setCaricamento(false);
    }

    function apriNuova() {
        setNCorsoId("");
        setNDipendenteId("");
        setNScadenza("");
        setNuovaAperta(true);
        setModificaId(null);
        setErrore("");
        setConferma("");
    }

    async function assegna(e) {
        e.preventDefault();
        setConferma("");

        if (nCorsoId === "") {
            setErrore("Il corso è obbligatorio");
            return;
        }
        if (nDipendenteId === "") {
            setErrore("Il dipendente è obbligatorio");
            return;
        }
        if (nScadenza === "") {
            setErrore("La data di scadenza è obbligatoria");
            return;
        }

        try {
            const risposta = await fetch("/api/assegnazioni-corsi", {
                method: "POST",
                headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
                body: JSON.stringify({
                    corsoId: Number(nCorsoId),
                    dipendenteId: Number(nDipendenteId),
                    dataScadenza: nScadenza
                })
            });
            const dati = await risposta.json();
            if (!risposta.ok) {
                setErrore(dati.errore);
                return;
            }
            setErrore("");
            setConferma("Corso assegnato.");
            setNuovaAperta(false);
            caricaAssegnazioni();
        } catch {
            setErrore("Server non raggiungibile, riprova più tardi");
        }
    }

    function apriModifica(a) {
        setModificaId(a.id);
        setMTitolo(a.corso + " - " + a.dipendenteCognome + " " + a.dipendenteNome);
        setMAssegnazione(a.dataAssegnazione);
        setMScadenza(a.dataScadenza);
        setMStato(a.stato);
        setMCompletamento(a.dataCompletamento || "");
        setNuovaAperta(false);
        setErrore("");
        setConferma("");
    }

    async function salvaModifica(e) {
        e.preventDefault();
        setConferma("");

        if (mScadenza < mAssegnazione) {
            setErrore("La data di scadenza non può essere precedente alla data di assegnazione");
            return;
        }
        if (mStato === "Completato" && mCompletamento === "") {
            setErrore("Per lo stato Completato serve la data di completamento");
            return;
        }

        const corpo = {
            dataAssegnazione: mAssegnazione,
            dataScadenza: mScadenza,
            stato: mStato
        };
        if (mStato === "Completato") {
            corpo.dataCompletamento = mCompletamento;
        }

        try {
            const risposta = await fetch("/api/assegnazioni-corsi/" + modificaId, {
                method: "PUT",
                headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
                body: JSON.stringify(corpo)
            });
            const dati = await risposta.json();
            if (!risposta.ok) {
                setErrore(dati.errore);
                return;
            }
            setErrore("");
            setConferma("Assegnazione modificata.");
            setModificaId(null);
            caricaAssegnazioni();
        } catch {
            setErrore("Server non raggiungibile, riprova più tardi");
        }
    }

    async function annulla(a) {
        if (!window.confirm('Annullare l\'assegnazione di "' + a.corso + '" a ' + a.dipendenteCognome + " " + a.dipendenteNome + "?")) {
            return;
        }
        setConferma("");
        try {
            const risposta = await fetch("/api/assegnazioni-corsi/" + a.id + "/annulla", {
                method: "PUT",
                headers: { Authorization: "Bearer " + token }
            });
            const dati = await risposta.json();
            if (!risposta.ok) {
                setErrore(dati.errore);
                return;
            }
            setErrore("");
            setConferma("Assegnazione annullata.");
            caricaAssegnazioni();
        } catch {
            setErrore("Server non raggiungibile, riprova più tardi");
        }
    }

    async function elimina(a) {
        if (!window.confirm('Eliminare l\'assegnazione di "' + a.corso + '" a ' + a.dipendenteCognome + " " + a.dipendenteNome + "?")) {
            return;
        }
        setConferma("");
        try {
            const risposta = await fetch("/api/assegnazioni-corsi/" + a.id, {
                method: "DELETE",
                headers: { Authorization: "Bearer " + token }
            });
            // Se va a buon fine la risposta è vuota (204), altrimenti contiene l'errore
            if (!risposta.ok) {
                const dati = await risposta.json();
                setErrore(dati.errore);
                return;
            }
            setErrore("");
            setConferma("Assegnazione eliminata.");
            caricaAssegnazioni();
        } catch {
            setErrore("Server non raggiungibile, riprova più tardi");
        }
    }

    return (
        <Pagina titolo="Assegnazioni" sottotitolo="Assegna i corsi ai dipendenti e controlla scadenze e stato." azione={<Button onClick={apriNuova}><Plus /> Assegna un corso</Button>}>
                <Filtri>
                    <Campo etichetta="Dipendente" id="f-dipendente">
                        <NativeSelect id="f-dipendente" value={dipendenteId} onChange={(e) => setDipendenteId(e.target.value)}>
                            <NativeSelectOption value="">Tutti</NativeSelectOption>
                            {dipendenti.map((d) => (
                                <NativeSelectOption key={d.id} value={d.id}>{d.cognome} {d.nome}</NativeSelectOption>
                            ))}
                        </NativeSelect>
                    </Campo>

                    <Campo etichetta="Corso" id="f-corso">
                        <NativeSelect id="f-corso" value={corsoId} onChange={(e) => setCorsoId(e.target.value)}>
                            <NativeSelectOption value="">Tutti</NativeSelectOption>
                            {corsi.map((c) => (
                                <NativeSelectOption key={c.id} value={c.id}>{c.titolo}</NativeSelectOption>
                            ))}
                        </NativeSelect>
                    </Campo>

                    <Campo etichetta="Categoria" id="f-categoria">
                        <NativeSelect id="f-categoria" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
                            <NativeSelectOption value="">Tutte</NativeSelectOption>
                            {categorie.map((c) => (
                                <NativeSelectOption key={c.id} value={c.id}>{c.nome}</NativeSelectOption>
                            ))}
                        </NativeSelect>
                    </Campo>

                    <Campo etichetta="Stato" id="f-stato">
                        <NativeSelect id="f-stato" value={stato} onChange={(e) => setStato(e.target.value)}>
                            <NativeSelectOption value="">Tutti</NativeSelectOption>
                            {STATI.map((s) => (
                                <NativeSelectOption key={s} value={s}>{s}</NativeSelectOption>
                            ))}
                        </NativeSelect>
                    </Campo>

                    <Campo etichetta="Scadenza dal" id="f-scadenza-da">
                        <Input id="f-scadenza-da" type="date" value={scadenzaDa} onChange={(e) => setScadenzaDa(e.target.value)} />
                    </Campo>

                    <Campo etichetta="Scadenza al" id="f-scadenza-a">
                        <Input id="f-scadenza-a" type="date" value={scadenzaA} onChange={(e) => setScadenzaA(e.target.value)} />
                    </Campo>
                </Filtri>

                {!nuovaAperta && !modificaId && (errore ? <Messaggio tipo="errore" testo={errore} /> : <Messaggio tipo="conferma" testo={conferma} />)}

                {nuovaAperta && (
                    <Modale titolo="Assegna un corso" sottotitolo="Scegli il corso, il dipendente e la scadenza." onChiudi={() => setNuovaAperta(false)}>
                    <form onSubmit={assegna} className="flex flex-col gap-4">
                        <div className="grid gap-4">
                            <Campo etichetta="Corso da assegnare" id="n-corso">
                                <NativeSelect className="w-full" id="n-corso" value={nCorsoId} onChange={(e) => setNCorsoId(e.target.value)}>
                                    <NativeSelectOption value="">Scegli un corso</NativeSelectOption>
                                    {corsi.filter((c) => c.attivo).map((c) => (
                                        <NativeSelectOption key={c.id} value={c.id}>{c.titolo}</NativeSelectOption>
                                    ))}
                                </NativeSelect>
                            </Campo>

                            <Campo etichetta="Assegna a" id="n-dipendente">
                                <NativeSelect className="w-full" id="n-dipendente" value={nDipendenteId} onChange={(e) => setNDipendenteId(e.target.value)}>
                                    <NativeSelectOption value="">Scegli un dipendente</NativeSelectOption>
                                    {dipendenti.map((d) => (
                                        <NativeSelectOption key={d.id} value={d.id}>{d.cognome} {d.nome}</NativeSelectOption>
                                    ))}
                                </NativeSelect>
                            </Campo>

                            <Campo etichetta="Data di scadenza" id="n-scadenza">
                                <Input id="n-scadenza" type="date" value={nScadenza} onChange={(e) => setNScadenza(e.target.value)} />
                            </Campo>
                        </div>
                        <Messaggio tipo="errore" testo={errore} />

                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="outline" onClick={() => setNuovaAperta(false)}>Chiudi</Button>
                            <Button type="submit">Assegna</Button>
                        </div>
                    </form>
                    </Modale>
                )}

                {modificaId && (
                    <Modale titolo="Modifica assegnazione" sottotitolo={mTitolo} onChiudi={() => setModificaId(null)}>
                    <form onSubmit={salvaModifica} className="flex flex-col gap-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Campo etichetta="Data di assegnazione" id="m-assegnazione">
                                <Input id="m-assegnazione" type="date" value={mAssegnazione} onChange={(e) => setMAssegnazione(e.target.value)} />
                            </Campo>

                            <Campo etichetta="Data di scadenza" id="m-scadenza">
                                <Input id="m-scadenza" type="date" value={mScadenza} onChange={(e) => setMScadenza(e.target.value)} />
                            </Campo>

                            <Campo etichetta="Stato dell'assegnazione" id="m-stato">
                                <NativeSelect className="w-full" id="m-stato" value={mStato} onChange={(e) => setMStato(e.target.value)}>
                                    {STATI.map((s) => (
                                        <NativeSelectOption key={s} value={s}>{s}</NativeSelectOption>
                                    ))}
                                </NativeSelect>
                            </Campo>

                            {mStato === "Completato" && (
                                <Campo etichetta="Data di completamento" id="m-completamento">
                                    <Input id="m-completamento" type="date" value={mCompletamento} onChange={(e) => setMCompletamento(e.target.value)} />
                                </Campo>
                            )}
                        </div>
                        <Messaggio tipo="errore" testo={errore} />

                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="outline" onClick={() => setModificaId(null)}>Chiudi</Button>
                            <Button type="submit">Salva</Button>
                        </div>
                    </form>
                    </Modale>
                )}

                {caricamento ? (
                    <p className="text-sm text-muted-foreground">Caricamento...</p>
                ) : assegnazioni.length === 0 ? (
                    <TabellaCard><Vuoto testo="Nessuna assegnazione trovata." /></TabellaCard>
                ) : (
                    <TabellaCard>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Dipendente</TableHead>
                                <TableHead>Corso</TableHead>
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
                                    <TableCell className="font-medium">{a.dipendenteCognome} {a.dipendenteNome}</TableCell>
                                    <TableCell className="whitespace-normal">{a.corso}</TableCell>
                                    <TableCell>{formattaData(a.dataAssegnazione)}</TableCell>
                                    <TableCell>{formattaData(a.dataScadenza)}</TableCell>
                                    <TableCell><StatoBadge testo={a.stato} /></TableCell>
                                    <TableCell>{formattaData(a.dataCompletamento)}</TableCell>
                                    <TableCell>
<div className="flex justify-end gap-1">
                                        <Button variant="ghost" size="icon-sm" title="Modifica" aria-label="Modifica" className="text-muted-foreground" onClick={() => apriModifica(a)}><Pencil /></Button>
                                        {(a.stato === "Assegnato" || a.stato === "Scaduto") && (
                                            <Button variant="ghost" size="icon-sm" title="Annulla" aria-label="Annulla" className="text-muted-foreground" onClick={() => annulla(a)}><Ban /></Button>
                                        )}
                                        {a.stato !== "Completato" && (
                                            <Button variant="ghost" size="icon-sm" title="Elimina" aria-label="Elimina" className="text-muted-foreground hover:text-destructive" onClick={() => elimina(a)}><Trash2 /></Button>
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

export default Assegnazioni;
