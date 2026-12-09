# Academy aziendale

Applicazione web full stack per la gestione dei **percorsi formativi interni** di un'azienda.

- Il **referente Academy** gestisce il catalogo dei corsi, li assegna ai dipendenti, controlla scadenze e stati e consulta le statistiche di completamento.
- Il **dipendente** vede i corsi che gli sono stati assegnati, ne consulta il dettaglio e li segna come completati.

## Indice

1. [Tecnologie](#tecnologie)
2. [Struttura del progetto](#struttura-del-progetto)
3. [Come avviare l'applicazione](#come-avviare-lapplicazione)
4. [Utenti di prova](#utenti-di-prova)
5. [Funzionalità](#funzionalità)
6. [Regole di business](#regole-di-business)
7. [Database](#database)
8. [API REST](#api-rest)
9. [Sicurezza](#sicurezza)
10. [Frontend](#frontend)
11. [Test delle API](#test-delle-api)
12. [Limiti noti](#limiti-noti)

## Tecnologie

| Parte | Tecnologie |
| --- | --- |
| Frontend (`app/`) | React 19, Vite, Tailwind CSS 4, componenti shadcn/ui, icone lucide-react. Client-side rendering, senza router: la navigazione è gestita con lo stato di React |
| Backend (`api/`) | Node.js 20+, Express 5, driver `pg` con query parametrizzate, `bcryptjs` per le password, `jsonwebtoken` per i token |
| Database (`db/`) | PostgreSQL 17 in Docker, più pgAdmin per consultare le tabelle |

Le tre parti sono separate: il frontend parla con il backend solo tramite le API REST, e solo il backend parla con il database.

```
Browser (React)  --fetch /api/...-->  API (Express)  --SQL-->  PostgreSQL
   app/                                api/server.js             db/
```

## Struttura del progetto

```
.
├── docker-compose.yml        PostgreSQL + pgAdmin
├── db/
│   ├── schema.sql            tabelle e vincoli
│   ├── seed.sql              dati di prova
│   └── pgadmin/servers.json  collegamento già pronto per pgAdmin
├── api/
│   ├── server.js             tutte le API, l'autenticazione e le regole
│   ├── .env.example          modello del file .env
│   └── mock/mock.http        richieste di prova per tutte le API
└── app/
    └── src/
        ├── App.jsx           login, registrazione o applicazione
        ├── pages/            le pagine (Login, Dashboard, Assegnazioni, ...)
        ├── components/       pezzi riutilizzabili (Modale, Filtri, StatoBadge, ...)
        │   └── ui/           componenti di base shadcn/ui
        └── lib/              funzioni di supporto (formato delle date)
```

## Come avviare l'applicazione

### Requisiti

- **Node.js 20.6 o più recente** (serve per leggere il file `.env`)
- **Docker** con Docker Compose

### Passi

1. **Database** (dalla cartella principale):

   ```
   docker compose up -d
   ```

   Al primo avvio PostgreSQL esegue da solo `db/schema.sql` e poi `db/seed.sql`.

2. **Backend**:

   ```
   cd api
   npm install
   ```

   Crea il file `.env` copiando il modello:

   - Windows: `copy .env.example .env`
   - macOS e Linux: `cp .env.example .env`

   Poi apri `.env` e sostituisci `JWT_SECRET` con una chiave casuale di **almeno 32 caratteri**. Senza, l'API non parte. Puoi generarla con:

   ```
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```

   Avvia l'API:

   ```
   npm run dev
   ```

   L'API risponde su http://localhost:3000.

3. **Frontend**:

   ```
   cd app
   npm install
   npm run dev
   ```

   L'applicazione si apre su http://localhost:5173. Il server di sviluppo inoltra da solo le chiamate `/api` al backend.

### Porte e servizi

| Servizio | Indirizzo |
| --- | --- |
| Applicazione | http://localhost:5173 |
| API | http://localhost:3000 |
| PostgreSQL | `localhost:5432`, database `academy`, utente `utente_app`, password `db-simulazione` |
| pgAdmin | http://localhost:5050, accesso con `admin@academy.it` / `admin` (poi chiede la password del database: `db-simulazione`) |

Sono valori di sviluppo: si possono cambiare con un file `.env` nella cartella principale.

### Ripartire dai dati iniziali

Lo schema e i dati di prova vengono caricati solo quando il database è vuoto. Per ricrearlo da zero:

```
docker compose down -v
docker compose up -d
```

## Utenti di prova

La password è la stessa per tutti: `Password123!`

| Ruolo | Email |
| --- | --- |
| Referente Academy | laura.conti@academy.it |
| Referente Academy | davide.fontana@academy.it |
| Dipendente | marco.rossi@academy.it (4 completati, 2 da fare) |
| Dipendente | giulia.bianchi@academy.it |
| Dipendente | luca.verdi@academy.it (ha tutti e quattro gli stati) |
| Dipendente | elena.russo@academy.it |
| Dipendente | paolo.gallo@academy.it (3 corsi scaduti) |
| Dipendente | sofia.greco@academy.it |
| Dipendente | andrea.neri@academy.it |
| Dipendente | chiara.moretti@academy.it (senza assegnazioni) |
| Dipendente archiviato | roberto.galli@academy.it (non può accedere) |

Chi si registra dall'applicazione diventa sempre **Dipendente**. I referenti si inseriscono direttamente nel database.

**Dati di prova:** 5 categorie (Sicurezza, Informatica, Soft skill, Compliance, Lingue), 13 corsi (2 non attivi) e 38 assegnazioni: 20 completate, 9 assegnate, 7 scadute e 2 annullate.

## Funzionalità

### Per tutti

- Registrazione e accesso con email e password. Se le credenziali sono sbagliate compare un messaggio chiaro.
- Menu diverso a seconda del ruolo e pulsante per uscire.
- La sessione resta attiva alla ricarica della pagina (finché il token non scade, dopo 1 ora).
- Messaggi di errore e di conferma, indicatore "Caricamento..." e messaggi per le liste vuote.

### Dipendente

- **Dashboard**: quattro numeri (da completare, scaduti, completati, percentuale di completamento) e l'elenco dei corsi ancora da fare, i più urgenti per primi, con il pulsante "Completa".
- **I miei corsi**: elenco delle proprie assegnazioni con titolo, categoria, durata, date, stato e data di completamento. Filtri per stato, categoria e periodo di scadenza. Dettaglio di un corso e completamento.

### Referente

- **Dashboard**: numeri generali (in corso, scadute, completate, percentuale di completamento) e le assegnazioni scadute da gestire.
- **Catalogo corsi**: elenco con filtri per categoria e stato; creazione, modifica, disattivazione ed eliminazione di un corso.
- **Dipendenti**: elenco dei dipendenti non archiviati.
- **Assegnazioni**: elenco con filtri per dipendente, corso, categoria, stato e periodo di scadenza; assegnazione di un corso a un dipendente, modifica, annullamento ed eliminazione.
- **Statistiche**: per ogni mese e categoria, corsi assegnati, completati e percentuale. Filtri per mese, periodo, categoria e dipendente.

## Regole di business

- Un corso nuovo è sempre **attivo**. Un corso non attivo non si può assegnare, ma resta nelle assegnazioni già fatte.
- Un corso con assegnazioni **non si elimina** (si disattiva). Un utente non si elimina: si archivia.
- Un dipendente non può avere lo stesso corso **aperto due volte** (Assegnato o Scaduto). Se il corso è stato completato o annullato, si può riassegnare.
- Non si assegnano corsi a dipendenti archiviati.
- La data di scadenza non può precedere la data di assegnazione.
- Stati di un'assegnazione: **Assegnato**, **Completato**, **Scaduto**, **Annullato**.
  - Un'assegnazione "Assegnato" con la scadenza passata diventa **Scaduto** (lo stato è scritto nel database ed è aggiornato dal backend ogni volta che si leggono le assegnazioni).
  - Il **dipendente** completa solo un corso in stato "Assegnato" e solo se è suo. La data di completamento è quella di oggi.
  - Il **referente** annulla le assegnazioni "Assegnato" o "Scaduto".
  - Un'assegnazione **Completato** non si annulla e non si elimina.
- Nelle statistiche le assegnazioni annullate non sono contate. La percentuale è completati ÷ assegnati. Il mese è quello di assegnazione.
- Nella dashboard il "Completamento" è calcolato su tutte le assegnazioni escluse le annullate.

## Database

Quattro tabelle (`db/schema.sql`):

| Tabella | Contenuto |
| --- | --- |
| `utenti` | nome, cognome, email, hash della password, ruolo (`Dipendente` o `Referente`), archiviato |
| `categorie` | nome e descrizione |
| `corsi` | titolo, descrizione, categoria, durata in ore, obbligatorio, attivo |
| `assegnazioni_corsi` | corso, dipendente, data di assegnazione, data di scadenza, stato, data di completamento |

Le regole sono scritte anche nel database, non solo nel codice:

- La password è salvata come **hash bcrypt**, mai in chiaro.
- L'email è unica senza distinguere maiuscole e minuscole.
- Il ruolo e lo stato ammettono solo i valori previsti (`CHECK`).
- La durata di un corso deve essere maggiore di zero.
- Una assegnazione è `Completato` **se e solo se** ha una data di completamento.
- La scadenza non può precedere la data di assegnazione.
- Un indice univoco parziale impedisce lo stesso corso aperto due volte allo stesso dipendente.
- Le chiavi esterne con `ON DELETE RESTRICT` impediscono di eliminare un corso o un utente che hanno assegnazioni.

## API REST

Tutte le risposte sono in JSON. Le richieste con un corpo vogliono `Content-Type: application/json`. Gli errori hanno sempre la forma `{ "errore": "messaggio" }`.

Ogni endpoint, tranne login e registrazione, richiede l'header `Authorization: Bearer <token>`.

### Utenti

| Metodo | Percorso | Chi | Cosa fa |
| --- | --- | --- | --- |
| POST | `/api/utenti/login` | tutti | Corpo `{ email, password }`. Risponde `{ token, utente }` |
| POST | `/api/utenti/register` | tutti | Corpo `{ nome, cognome, email, password }`. Crea un Dipendente (201) |
| GET | `/api/utenti/me` | autenticati | Dati dell'utente collegato |

### Categorie e dipendenti

| Metodo | Percorso | Chi | Cosa fa |
| --- | --- | --- | --- |
| GET | `/api/categorie` | autenticati | Elenco delle categorie |
| GET | `/api/dipendenti` | referente | Dipendenti non archiviati |

### Corsi (solo referente)

| Metodo | Percorso | Cosa fa |
| --- | --- | --- |
| GET | `/api/corsi?categoriaId=&attivo=` | Elenco con filtri facoltativi (`attivo` vale `true` o `false`) |
| GET | `/api/corsi/:id` | Dettaglio di un corso |
| POST | `/api/corsi` | Crea un corso (201). Corpo `{ titolo, descrizione?, categoriaId, durataOre, obbligatorio? }` |
| PUT | `/api/corsi/:id` | Modifica un corso (vanno inviati tutti i campi) |
| PUT | `/api/corsi/:id/disattiva` | Disattiva un corso |
| DELETE | `/api/corsi/:id` | Elimina un corso (204). 409 se ha assegnazioni |

### Assegnazioni

| Metodo | Percorso | Chi | Cosa fa |
| --- | --- | --- | --- |
| GET | `/api/assegnazioni-corsi` | autenticati | Elenco. Il dipendente vede solo le proprie |
| GET | `/api/assegnazioni-corsi/:id` | autenticati | Dettaglio. Il dipendente non vede quelle degli altri (404) |
| POST | `/api/assegnazioni-corsi` | referente | Corpo `{ corsoId, dipendenteId, dataScadenza, dataAssegnazione? }` (201) |
| PUT | `/api/assegnazioni-corsi/:id` | referente | Modifica date e stato |
| PUT | `/api/assegnazioni-corsi/:id/completa` | dipendente | Segna come completato un proprio corso |
| PUT | `/api/assegnazioni-corsi/:id/annulla` | referente | Annulla un'assegnazione |
| DELETE | `/api/assegnazioni-corsi/:id` | referente | Elimina (204). 409 se è Completato |

Filtri dell'elenco (tutti facoltativi): `stato`, `categoriaId`, `corsoId`, `dipendenteId` (ignorato per il dipendente), `scadenzaDa` e `scadenzaA` (date nel formato `AAAA-MM-GG`).

### Statistiche (solo referente)

`GET /api/statistiche/academy` con filtri facoltativi `mese`, `da`, `a` (formato `AAAA-MM`), `categoriaId` e `dipendenteId`. Per ogni mese e categoria restituisce `numeroAssegnazioni`, `numeroCompletamenti` e `percentualeCompletamento`.

### Codici di risposta

| Codice | Significato |
| --- | --- |
| 200, 201, 204 | Operazione riuscita (204: nessun corpo) |
| 400 | Dati mancanti o non validi (messaggio nel campo `errore`) |
| 401 | Token mancante, non valido o scaduto; oppure credenziali errate |
| 403 | Ruolo non ammesso per questa operazione |
| 404 | Risorsa non trovata |
| 409 | Conflitto con una regola (email già registrata, corso non attivo, doppione, stato non ammesso, eliminazione non consentita) |
| 500 | Errore interno del server |

## Sicurezza

- **Password**: salvate come hash bcrypt (costo 12). Ogni utente ha un hash diverso anche con la stessa password.
- **Accesso**: dopo il login l'API firma un token **JWT** (HS256, scade in 1 ora) che contiene solo l'id e il ruolo dell'utente. Si accetta solo l'algoritmo HS256.
- **Messaggio unico di login**: email inesistente, password errata e utente archiviato ricevono la stessa risposta ("Credenziali non valide"), per non rivelare quale caso si è verificato.
- **Ruoli**: sono controllati dal **backend** a ogni richiesta (401: non so chi sei, 403: non puoi farlo). Il menu del frontend è solo comodità, non è la protezione.
- **Dati degli altri**: per un dipendente la query aggiunge sempre il filtro sul proprio id, e le assegnazioni altrui rispondono "non trovata".
- **SQL injection**: tutte le query usano parametri (`$1`, `$2`, ...), mai testo incollato.
- **Segreti**: il file `.env` (con `JWT_SECRET`) non va committato ed è già escluso dal `.gitignore`.

## Frontend

- `App.jsx` decide la schermata: login, registrazione oppure applicazione. All'avvio, se nel `localStorage` c'è un token, chiede `/api/utenti/me` per ripristinare la sessione.
- `Dashboard.jsx` contiene la barra laterale (le voci dipendono dal ruolo) e mostra la pagina scelta.
- Ogni pagina (`IMieiCorsi`, `CatalogoCorsi`, `Dipendenti`, `Assegnazioni`, `Statistiche`) carica i propri dati con `fetch`, gestisce errori e caricamento e ricarica la lista quando cambia un filtro.
- Componenti riutilizzabili: `Pagina` (titolo e pulsante principale), `Filtri`, `TabellaCard`, `Modale` (form e dettaglio), `Vuoto`, `StatoBadge`, `Messaggio`, `Campo`, `Indicatore`.
- Lo stile è solo Tailwind e shadcn/ui, senza stili in linea.

## Test delle API

Il file [api/mock/mock.http](api/mock/mock.http) contiene 69 richieste di prova che coprono tutte le API: casi che funzionano, errori di validazione, accessi senza token e operazioni non consentite al dipendente. Sotto ogni richiesta, in un commento, c'è la **risposta attesa** da confrontare con quella ricevuta. Si usa con l'estensione **REST Client** di VS Code.

### Preparazione

1. In VS Code installa l'estensione **REST Client** (autore Huachao Mao, identificativo `humao.rest-client`).
2. Avvia il database e l'API (vedi [Come avviare l'applicazione](#come-avviare-lapplicazione)). L'API deve rispondere su http://localhost:3000.
3. Apri il file `api/mock/mock.http`.

### Come si usa

- Sopra ogni richiesta (sopra la riga con il metodo, per esempio `GET` o `POST`) compare il link **Send Request**: cliccalo, oppure premi `Ctrl+Alt+R` (su Mac `Cmd+Alt+R`) con il cursore dentro la richiesta. La risposta si apre in un pannello a lato, con codice di stato e corpo.
- Confronta la risposta con la riga **Risposta attesa** scritta sotto il titolo della richiesta.
- Le richieste vanno eseguite **dall'alto verso il basso**, perché alcune usano i dati creati da quelle precedenti (per esempio il corso o l'assegnazione appena creati). Se ne salti una, quelle che la usano danno errore.
- Gli indirizzi, l'email e la password stanno in cima al file come variabili (`@baseUrl`, `@email`, `@password`). Il token non va copiato a mano: la richiesta di login è chiamata `login` (`# @name login`) e le altre lo leggono da sola.

### Ordine consigliato

1. **Referente** (è l'utente predefinito, `laura.conti@academy.it`): esegui prima la richiesta **Login** e poi tutte quelle fino alle **Statistiche** comprese: registrazione, utente collegato, categorie, dipendenti, corsi e assegnazioni. Il corso creato viene eliminato poco dopo; le due assegnazioni create servono invece alle sezioni successive.
2. **Dipendente**: arrivato alle richieste con "(dipendente)" nel titolo (**Area dipendente** e **Operazioni non consentite al dipendente**), in cima al file cambia `@email` in `marco.rossi@academy.it`, **rifai la richiesta di Login** (così il token è quello di Marco) e poi esegui quelle sezioni.
3. **Pulizia**: ricambia `@email` in `laura.conti@academy.it`, rifai il login ed esegui la sezione **Pulizia (referente)**. Elimina le assegnazioni create nei passi precedenti.

Il cambio di utente (passi 2 e 3) è l'unica cosa da fare a mano: serve perché il token dipende da chi ha fatto il login e le operazioni "non consentite" vanno provate con il ruolo sbagliato.

### Cosa lascia nel database

Alla fine delle richieste i corsi e le assegnazioni creati vengono eliminati e il database torna come prima. Fa eccezione la **registrazione**: ogni volta crea un nuovo utente di prova (con l'email `anna.gallo.<numero>@academy.it`), che resta e compare nell'elenco dei dipendenti. Per toglierlo si ripristina il database (`docker compose down -v` e poi `docker compose up -d`).

## Limiti noti

- **Deploy**: non è stato fatto. Il file `app/vercel.json` contiene un indirizzo di esempio per l'API, da sostituire se si pubblica.
- **Schermi piccoli**: l'interfaccia si adatta al telefono (menu compatto in alto con voci scorrevoli, filtri su due colonne). Le tabelle larghe, come quella delle assegnazioni, scorrono in orizzontale.
- **Dashboard**: i numeri sono calcolati nel browser a partire dall'elenco delle assegnazioni. Con moltissime assegnazioni sarebbe meglio calcolarli nel database.
- **Registrazione**: crea sempre un Dipendente; un Referente si inserisce direttamente nel database.
