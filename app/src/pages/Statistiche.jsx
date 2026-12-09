import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Campo from "@/components/Campo";
import Filtri from "@/components/Filtri";
import Pagina from "@/components/Pagina";
import TabellaCard from "@/components/TabellaCard";
import Vuoto from "@/components/Vuoto";
import { formattaMese } from "@/lib/formatta";
import Messaggio from "@/components/Messaggio";

function Statistiche() {
    const token = localStorage.getItem("token");

    const [righe, setRighe] = useState([]);
    const [categorie, setCategorie] = useState([]);
    const [dipendenti, setDipendenti] = useState([]);
    const [caricamento, setCaricamento] = useState(true);
    const [errore, setErrore] = useState("");

    // Filtri
    const [mese, setMese] = useState("");
    const [da, setDa] = useState("");
    const [a, setA] = useState("");
    const [categoriaId, setCategoriaId] = useState("");
    const [dipendenteId, setDipendenteId] = useState("");

    // Categorie e dipendenti servono per i filtri
    useEffect(() => {
        async function caricaElenchi() {
            try {
                const rispostaCategorie = await fetch("/api/categorie", {
                    headers: { Authorization: "Bearer " + token }
                });
                if (rispostaCategorie.ok) {
                    setCategorie(await rispostaCategorie.json());
                }

                const rispostaDipendenti = await fetch("/api/dipendenti", {
                    headers: { Authorization: "Bearer " + token }
                });
                if (rispostaDipendenti.ok) {
                    setDipendenti(await rispostaDipendenti.json());
                }
            } catch {
                setErrore("Server non raggiungibile, riprova più tardi");
            }
        }

        caricaElenchi();
    }, []);

    // Ogni volta che cambia un filtro si ricalcolano le statistiche
    useEffect(() => {
        async function caricaStatistiche() {
            const parametri = [];
            if (mese) parametri.push("mese=" + mese);
            if (da) parametri.push("da=" + da);
            if (a) parametri.push("a=" + a);
            if (categoriaId) parametri.push("categoriaId=" + categoriaId);
            if (dipendenteId) parametri.push("dipendenteId=" + dipendenteId);

            setCaricamento(true);
            try {
                const risposta = await fetch("/api/statistiche/academy?" + parametri.join("&"), {
                    headers: { Authorization: "Bearer " + token }
                });
                const dati = await risposta.json();
                if (!risposta.ok) {
                    setErrore(dati.errore);
                } else {
                    setErrore("");
                    setRighe(dati);
                }
            } catch {
                setErrore("Server non raggiungibile, riprova più tardi");
            }
            setCaricamento(false);
        }

        caricaStatistiche();
    }, [mese, da, a, categoriaId, dipendenteId]);

    return (
        <Pagina titolo="Statistiche" sottotitolo="Corsi assegnati e completati per mese e categoria.">
                <Filtri>
                    <Campo etichetta="Mese" id="mese">
                        <Input id="mese" type="month" value={mese} onChange={(e) => setMese(e.target.value)} />
                    </Campo>

                    <Campo etichetta="Dal mese" id="da">
                        <Input id="da" type="month" value={da} onChange={(e) => setDa(e.target.value)} />
                    </Campo>

                    <Campo etichetta="Al mese" id="a">
                        <Input id="a" type="month" value={a} onChange={(e) => setA(e.target.value)} />
                    </Campo>

                    <Campo etichetta="Categoria" id="categoria">
                        <NativeSelect id="categoria" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
                            <NativeSelectOption value="">Tutte</NativeSelectOption>
                            {categorie.map((c) => (
                                <NativeSelectOption key={c.id} value={c.id}>{c.nome}</NativeSelectOption>
                            ))}
                        </NativeSelect>
                    </Campo>

                    <Campo etichetta="Dipendente" id="dipendente">
                        <NativeSelect id="dipendente" value={dipendenteId} onChange={(e) => setDipendenteId(e.target.value)}>
                            <NativeSelectOption value="">Tutti</NativeSelectOption>
                            {dipendenti.map((d) => (
                                <NativeSelectOption key={d.id} value={d.id}>{d.cognome} {d.nome}</NativeSelectOption>
                            ))}
                        </NativeSelect>
                    </Campo>
                </Filtri>

                <Messaggio tipo="errore" testo={errore} />

                {caricamento ? (
                    <p className="text-sm text-muted-foreground">Caricamento...</p>
                ) : righe.length === 0 ? (
                    <TabellaCard><Vuoto testo="Nessun dato per i filtri scelti." /></TabellaCard>
                ) : (
                    <TabellaCard>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Mese</TableHead>
                                <TableHead>Categoria</TableHead>
                                <TableHead>Corsi assegnati</TableHead>
                                <TableHead>Corsi completati</TableHead>
                                <TableHead>Completamento</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {righe.map((r) => (
                                <TableRow key={r.mese + "-" + r.categoriaId}>
                                    <TableCell className="font-medium">{formattaMese(r.mese)}</TableCell>
                                    <TableCell>{r.categoria}</TableCell>
                                    <TableCell>{r.numeroAssegnazioni}</TableCell>
                                    <TableCell>{r.numeroCompletamenti}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <progress className="h-2 w-28 appearance-none overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:bg-primary" value={r.percentualeCompletamento} max="100" />
                                            <span className="text-sm">{r.percentualeCompletamento}%</span>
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

export default Statistiche;
