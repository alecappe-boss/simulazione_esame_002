import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import AuthLayout from "@/components/AuthLayout";
import Campo from "@/components/Campo";
import Messaggio from "@/components/Messaggio";

function Register({ onRegistrato, onVaiALogin }) {
    const [nome, setNome] = useState("");
    const [cognome, setCognome] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errore, setErrore] = useState("");

    async function gestisciInvio(e) {
        e.preventDefault();

        try {
            const risposta = await fetch("/api/utenti/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nome, cognome, email, password })
            });

            const dati = await risposta.json();
            if (!risposta.ok) {
                setErrore(dati.errore || "Registrazione non riuscita");
                return;
            }
            setErrore("");
            onRegistrato();
        } catch {
            setErrore("Server non raggiungibile, riprova più tardi");
        }
    }

    return (
        <AuthLayout>
            <Card className="w-full shadow-sm">
                <CardHeader>
                    <CardTitle className="text-2xl">Registrati</CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={gestisciInvio} className="flex flex-col gap-4">
                        <Campo etichetta="Nome" id="nome">
                            <Input id="nome" type="text" placeholder="Mario" value={nome} onChange={(e) => setNome(e.target.value)} />
                        </Campo>

                        <Campo etichetta="Cognome" id="cognome">
                            <Input id="cognome" type="text" placeholder="Rossi" value={cognome} onChange={(e) => setCognome(e.target.value)} />
                        </Campo>

                        <Campo etichetta="Email" id="email-reg">
                            <Input id="email-reg" type="email" placeholder="nome@esempio.it" value={email} onChange={(e) => setEmail(e.target.value)} />
                        </Campo>

                        <Campo etichetta="Password" id="password-reg">
                            <Input id="password-reg" type="password" placeholder="Almeno 8 caratteri" value={password} onChange={(e) => setPassword(e.target.value)} />
                        </Campo>

                        <Messaggio tipo="errore" testo={errore} />

                        <Button type="submit" className="w-full">Registrati</Button>
                    </form>

                    <p className="mt-4 text-center text-sm text-muted-foreground">
                        Hai già un account?{" "}
                        <a className="font-medium text-primary underline underline-offset-4" href="#" onClick={(e) => { e.preventDefault(); onVaiALogin(); }}>Accedi</a>
                    </p>
                </CardContent>
            </Card>
        </AuthLayout>
    )
}

export default Register;
