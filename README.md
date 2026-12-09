# Academy aziendale

Applicazione web per la gestione dei percorsi formativi interni: il referente Academy gestisce il catalogo dei corsi, li assegna ai dipendenti e consulta le statistiche; il dipendente vede i propri corsi e li segna come completati.

- **Frontend** (`app/`): React + Vite + Tailwind, client-side rendering.
- **Backend** (`api/`): Node.js + Express, autenticazione con token JWT.
- **Database** (`db/`): PostgreSQL, avviato con Docker. Lo schema e i dati di prova vengono caricati alla prima creazione del database.

## Come avviare l'applicazione

Servono Node.js e Docker.

1. **Database** (dalla cartella principale):

   ```
   docker compose up -d
   ```

2. **Backend**:

   ```
   cd api
   copy .env.example .env
   npm install
   npm run dev
   ```

   Nel file `.env` va scritta una `JWT_SECRET` di almeno 32 caratteri casuali.
   L'API risponde su http://localhost:3000.

3. **Frontend**:

   ```
   cd app
   npm install
   npm run dev
   ```

   L'applicazione si apre su http://localhost:5173.

Per riportare il database ai dati iniziali: `docker compose down -v` e poi `docker compose up -d`.

## Utenti di prova

La password è la stessa per tutti: `Password123!`

| Ruolo | Email |
| --- | --- |
| Referente Academy | laura.conti@academy.it |
| Referente Academy | davide.fontana@academy.it |
| Dipendente | marco.rossi@academy.it |
| Dipendente | giulia.bianchi@academy.it |
| Dipendente | luca.verdi@academy.it |
| Dipendente | elena.russo@academy.it |
| Dipendente | paolo.gallo@academy.it |
| Dipendente | sofia.greco@academy.it |
| Dipendente | andrea.neri@academy.it |
| Dipendente | chiara.moretti@academy.it (senza assegnazioni) |
| Dipendente archiviato | roberto.galli@academy.it (non può accedere) |

Chi si registra dall'applicazione diventa sempre Dipendente. I referenti si inseriscono direttamente nel database.

## Funzionalità

- **Dipendente**: elenco dei propri corsi con filtri per stato, categoria e scadenza, dettaglio, completamento.
- **Referente**: catalogo corsi (creazione, modifica, disattivazione, eliminazione), assegnazioni con filtri per dipendente, corso, categoria e stato (assegnazione, modifica, annullamento), statistiche per mese e categoria con filtri per periodo, categoria e dipendente.

Le regole di accesso sono controllate dal backend, non solo dall'interfaccia.

## Test delle API

Il file `api/mock/mock.http` contiene le richieste di prova per tutte le API, con la risposta attesa di ciascuna. Si usa con l'estensione **REST Client** di VS Code: prima si esegue la richiesta di login, poi le altre.
