import { useEffect, useState } from "react";
import { Ban, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Campo from "@/components/Campo";
import Filtri from "@/components/Filtri";
import Modale from "@/components/Modale";
import Pagina from "@/components/Pagina";
import TabellaCard from "@/components/TabellaCard";
import Messaggio from "@/components/Messaggio";
import StatoBadge from "@/components/StatoBadge";

function CatalogoCorsi() {
    const token = localStorage.getItem("token");

    const [corsi, setCorsi] = useState([]);
    const [categorie, setCategorie] = useState([]);
    const [caricamento, setCaricamento] = useState(true);
    const [errore, setErrore] = useState("");
    const [conferma, setConferma] = useState("");

    // Filtri dell'elenco
    const [categoriaFiltro, setCategoriaFiltro] = useState("");
    const [attivoFiltro, setAttivoFiltro] = useState("");

    // Form di creazione / modifica
    const [formAperto, setFormAperto] = useState(false);
    const [idInModifica, setIdInModifica] = useState(null);
    const [titolo, setTitolo] = useState("");
    const [descrizione, setDescrizione] = useState("");
    const [categoriaId, setCategoriaId] = useState("");
    const [durataOre, setDurataOre] = useState("");
    const [obbligatorio, setObbligatorio] = useState(false);

    // Le categorie servono per il filtro e per il form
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
        caricaCorsi();
    }, [categoriaFiltro, attivoFiltro]);

    // Quando compare un messaggio si torna in cima alla pagina
    useEffect(() => {
        if (errore || conferma) {
            window.scrollTo(0, 0);
        }
    }, [errore, conferma]);

    async function caricaCorsi() {
        const parametri = [];
        if (categoriaFiltro) parametri.push("categoriaId=" + categoriaFiltro);
        if (attivoFiltro) parametri.push("attivo=" + attivoFiltro);

        setCaricamento(true);
        try {
            const risposta = await fetch("/api/corsi?" + parametri.join("&"), {
                headers: { Authorization: "Bearer " + token }
            });
            const dati = await risposta.json();
            if (!risposta.ok) {
                setErrore(dati.errore);
            } else {
                setCorsi(dati);
            }
        } catch {
            setErrore("Server non raggiungibile, riprova più tardi");
        }
        setCaricamento(false);
    }

    function nuovoCorso() {
        setTitolo("");
        setDescrizione("");
        setCategoriaId("");
        setDurataOre("");
        setObbligatorio(false);
        setIdInModifica(null);
        setFormAperto(true);
        setErrore("");
        setConferma("");
    }

    // Legge il dettaglio del corso dal server e apre il form di modifica
    async function modifica(id) {
        try {
            const risposta = await fetch("/api/corsi/" + id, {
                headers: { Authorization: "Bearer " + token }
            });
            const dati = await risposta.json();
            if (!risposta.ok) {
                setErrore(dati.errore);
                return;
            }
            setTitolo(dati.titolo);
            setDescrizione(dati.descrizione);
            setCategoriaId(String(dati.categoriaId));
            setDurataOre(String(dati.durataOre));
            setObbligatorio(dati.obbligatorio);
            setIdInModifica(dati.id);
            setFormAperto(true);
            setErrore("");
            setConferma("");
        } catch {
            setErrore("Server non raggiungibile, riprova più tardi");
        }
    }

    async function salva(e) {
        e.preventDefault();
        setConferma("");

        // Validazioni lato frontend (quelle vere sono nel backend)
        if (titolo.trim() === "") {
            setErrore("Il titolo è obbligatorio");
            return;
        }
        if (categoriaId === "") {
            setErrore("La categoria è obbligatoria");
            return;
        }
        if (!(Number(durataOre) > 0)) {
            setErrore("La durata deve essere un numero maggiore di zero");
            return;
        }

        // Per un corso nuovo si usa POST, per uno esistente PUT
        let url = "/api/corsi";
        let metodo = "POST";
        if (idInModifica) {
            url = "/api/corsi/" + idInModifica;
            metodo = "PUT";
        }

        try {
            const risposta = await fetch(url, {
                method: metodo,
                headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
                body: JSON.stringify({
                    titolo: titolo,
                    descrizione: descrizione,
                    categoriaId: Number(categoriaId),
                    durataOre: Number(durataOre),
                    obbligatorio: obbligatorio
                })
            });
            const dati = await risposta.json();
            if (!risposta.ok) {
                setErrore(dati.errore);
                return;
            }
            setErrore("");
            setConferma(idInModifica ? "Corso modificato." : "Corso creato.");
            setFormAperto(false);
            caricaCorsi();
        } catch {
            setErrore("Server non raggiungibile, riprova più tardi");
        }
    }

    async function disattiva(corso) {
        setConferma("");
        try {
            const risposta = await fetch("/api/corsi/" + corso.id + "/disattiva", {
                method: "PUT",
                headers: { Authorization: "Bearer " + token }
            });
            const dati = await risposta.json();
            if (!risposta.ok) {
                setErrore(dati.errore);
                return;
            }
            setErrore("");
            setConferma('Corso "' + corso.titolo + '" disattivato.');
            caricaCorsi();
        } catch {
            setErrore("Server non raggiungibile, riprova più tardi");
        }
    }

    async function elimina(corso) {
        if (!window.confirm('Eliminare il corso "' + corso.titolo + '"?')) {
            return;
        }
        setConferma("");
        try {
            const risposta = await fetch("/api/corsi/" + corso.id, {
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
            setConferma('Corso "' + corso.titolo + '" eliminato.');
            caricaCorsi();
        } catch {
            setErrore("Server non raggiungibile, riprova più tardi");
        }
    }

    return (
        <Pagina titolo="Catalogo corsi" sottotitolo="I corsi dell'Academy: creali, modificali e disattivali." azione={<Button onClick={nuovoCorso}><Plus /> Nuovo corso</Button>}>
                <Filtri>
                    <Campo etichetta="Categoria" id="categoria-filtro">
                        <NativeSelect id="categoria-filtro" value={categoriaFiltro} onChange={(e) => setCategoriaFiltro(e.target.value)}>
                            <NativeSelectOption value="">Tutte</NativeSelectOption>
                            {categorie.map((c) => (
                                <NativeSelectOption key={c.id} value={c.id}>{c.nome}</NativeSelectOption>
                            ))}
                        </NativeSelect>
                    </Campo>

                    <Campo etichetta="Stato" id="stato-filtro">
                        <NativeSelect id="stato-filtro" value={attivoFiltro} onChange={(e) => setAttivoFiltro(e.target.value)}>
                            <NativeSelectOption value="">Tutti</NativeSelectOption>
                            <NativeSelectOption value="true">Attivi</NativeSelectOption>
                            <NativeSelectOption value="false">Non attivi</NativeSelectOption>
                        </NativeSelect>
                    </Campo>
                </Filtri>

                {!formAperto && (errore ? <Messaggio tipo="errore" testo={errore} /> : <Messaggio tipo="conferma" testo={conferma} />)}

                {formAperto && (
                    <Modale titolo={idInModifica ? "Modifica corso" : "Nuovo corso"} onChiudi={() => setFormAperto(false)}>
                    <form onSubmit={salva} className="flex flex-col gap-4">

                        <Campo etichetta="Titolo" id="titolo">
                            <Input id="titolo" value={titolo} onChange={(e) => setTitolo(e.target.value)} />
                        </Campo>

                        <Campo etichetta="Descrizione" id="descrizione">
                            <Input id="descrizione" value={descrizione} onChange={(e) => setDescrizione(e.target.value)} />
                        </Campo>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <Campo etichetta="Categoria del corso" id="categoria">
                                <NativeSelect className="w-full" id="categoria" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
                                    <NativeSelectOption value="">Scegli una categoria</NativeSelectOption>
                                    {categorie.map((c) => (
                                        <NativeSelectOption key={c.id} value={c.id}>{c.nome}</NativeSelectOption>
                                    ))}
                                </NativeSelect>
                            </Campo>

                            <Campo etichetta="Durata prevista (ore)" id="durata">
                                <Input id="durata" type="number" step="0.5" value={durataOre} onChange={(e) => setDurataOre(e.target.value)} />
                            </Campo>
                        </div>

                        <div className="flex items-center gap-2">
                            <Checkbox id="obbligatorio" checked={obbligatorio} onCheckedChange={(valore) => setObbligatorio(valore)} />
                            <Label htmlFor="obbligatorio">Corso obbligatorio</Label>
                        </div>

                        <Messaggio tipo="errore" testo={errore} />

                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="outline" onClick={() => setFormAperto(false)}>Chiudi</Button>
                            <Button type="submit">Salva</Button>
                        </div>
                    </form>
                    </Modale>
                )}

                {caricamento ? (
                    <p className="text-sm text-muted-foreground">Caricamento...</p>
                ) : (
                    <TabellaCard>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Titolo</TableHead>
                                <TableHead>Descrizione</TableHead>
                                <TableHead>Categoria</TableHead>
                                <TableHead>Durata (ore)</TableHead>
                                <TableHead>Obbligatorio</TableHead>
                                <TableHead>Stato</TableHead>
                                <TableHead></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {corsi.map((c) => (
                                <TableRow key={c.id}>
                                    <TableCell className="whitespace-normal font-medium">{c.titolo}</TableCell>
                                    <TableCell className="min-w-40 max-w-64 whitespace-normal text-muted-foreground">{c.descrizione}</TableCell>
                                    <TableCell>{c.categoria}</TableCell>
                                    <TableCell>{c.durataOre}</TableCell>
                                    <TableCell>{c.obbligatorio ? "Sì" : "No"}</TableCell>
                                    <TableCell><StatoBadge testo={c.attivo ? "Attivo" : "Non attivo"} /></TableCell>
                                    <TableCell>
<div className="flex justify-end gap-1">
                                        <Button variant="ghost" size="icon-sm" title="Modifica" aria-label="Modifica" className="text-muted-foreground" onClick={() => modifica(c.id)}><Pencil /></Button>
                                        {c.attivo && (
                                            <Button variant="ghost" size="icon-sm" title="Disattiva" aria-label="Disattiva" className="text-muted-foreground" onClick={() => disattiva(c)}><Ban /></Button>
                                        )}
                                        <Button variant="ghost" size="icon-sm" title="Elimina" aria-label="Elimina" className="text-muted-foreground hover:text-destructive" onClick={() => elimina(c)}><Trash2 /></Button>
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

export default CatalogoCorsi;
