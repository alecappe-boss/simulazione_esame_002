import { useEffect, useState } from "react";
import Login from "./components/Login";
import Register from "./components/Register";
import Dashboard from "./components/Dashboard";

function App() {
    const [utente, setUtente] = useState(null);
    const [caricamento, setCaricamento] = useState(true);
    const [modalita, setModalita] = useState("login");
    const [successo, setSuccesso] = useState("");

    // Al caricamento della pagina ripristina la sessione dal token salvato.
    useEffect(() => {
        async function ripristinaSessione() {
            const token = localStorage.getItem("token");
            if (!token) {
                setCaricamento(false);
                return;
            }

            try {
                const risposta = await fetch("/api/utenti/me", {
                    headers: { Authorization: "Bearer " + token }
                });
                if (risposta.ok) {
                    setUtente(await risposta.json());
                } else if (risposta.status === 401) {
                    localStorage.removeItem("token");
                }
            } catch {
                // server non raggiungibile: resta il login
            }
            setCaricamento(false);
        }

        ripristinaSessione();
    }, []);

    function esci() {
        localStorage.removeItem("token");
        setUtente(null);
        setSuccesso("");
        setModalita("login");
    }

    if (caricamento) {
        return <p className="p-5 font-sans">Caricamento...</p>
    }

    if (utente) {
        return <Dashboard utente={utente} onEsci={esci} />
    }

    if (modalita === "registrazione") {
        return (
            <Register
                onRegistrato={() => {
                    setSuccesso("Registrazione completata, ora puoi accedere.");
                    setModalita("login");
                }}
                onVaiALogin={() => setModalita("login")}
            />
        )
    }

    return (
        <Login
            onLogin={setUtente}
            successo={successo}
            onVaiARegistrazione={() => {
                setSuccesso("");
                setModalita("registrazione");
            }}
        />
    )
}

export default App;
