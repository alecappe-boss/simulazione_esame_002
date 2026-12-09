import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import AuthLayout from "@/components/AuthLayout";
import Campo from "@/components/Campo";
import Messaggio from "@/components/Messaggio";

function Login({ onLogin, onVaiARegistrazione, successo }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errore, setErrore] = useState("");

    async function gestisciInvio(e) {
        e.preventDefault();

        try {
            const risposta = await fetch("/api/utenti/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            });

            const dati = await risposta.json();
            if (!risposta.ok) {
                setErrore(dati.errore || "Credenziali non valide");
                return;
            }
            setErrore("");
            localStorage.setItem("token", dati.token);

            const rispostaMe = await fetch("/api/utenti/me", {
                headers: { Authorization: "Bearer " + dati.token }
            });
            if (!rispostaMe.ok) {
                setErrore("Impossibile leggere i dati dell'utente");
                return;
            }
            onLogin(await rispostaMe.json());
        } catch {
            setErrore("Server non raggiungibile, riprova più tardi");
        }
    }

    return (
        <AuthLayout>
            <Card className="w-full shadow-sm">
                <CardHeader>
                    <CardTitle className="text-2xl">Accedi</CardTitle>
                    <CardDescription>Inserisci le tue credenziali per continuare.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={gestisciInvio} className="flex flex-col gap-4">
                        <Campo etichetta="Email" id="email">
                            <Input
                                id="email"
                                type="email"
                                placeholder="nome@esempio.it"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </Campo>

                        <Campo etichetta="Password" id="password">
                            <Input
                                id="password"
                                type="password"
                                placeholder="Inserisci la password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </Campo>

                        {errore ? <Messaggio tipo="errore" testo={errore} /> : <Messaggio tipo="conferma" testo={successo} />}

                        <Button type="submit" className="w-full">Accedi</Button>
                    </form>

                    <p className="mt-4 text-center text-sm text-muted-foreground">
                        Non hai un account?{" "}
                        <a className="font-medium text-primary underline underline-offset-4" href="#" onClick={(e) => { e.preventDefault(); onVaiARegistrazione(); }}>Registrati</a>
                    </p>
                </CardContent>
            </Card>
        </AuthLayout>
    )
}

export default Login;
