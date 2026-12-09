-- =====================================================================
-- Academy aziendale: schema del database (PostgreSQL 17)
-- ATTENZIONE: elimina e ricrea le tabelle (serve per ripartire da zero).
-- =====================================================================

BEGIN;

DROP TABLE IF EXISTS assegnazioni_corsi;
DROP TABLE IF EXISTS corsi;
DROP TABLE IF EXISTS categorie;
DROP TABLE IF EXISTS utenti;

-- La colonna "password" contiene l'hash bcrypt, mai la password in chiaro.
CREATE TABLE utenti (
	id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	nome VARCHAR(50) NOT NULL CHECK (btrim(nome) <> ''),
	cognome VARCHAR(50) NOT NULL CHECK (btrim(cognome) <> ''),
	email VARCHAR(100) NOT NULL UNIQUE CHECK (position('@' IN email) > 1),
	password VARCHAR(255) NOT NULL CHECK (password <> ''),
	ruolo VARCHAR(30) NOT NULL DEFAULT 'Dipendente'
		CHECK (ruolo IN ('Dipendente', 'Referente')),
	-- Gli utenti non si eliminano: si archiviano (non accedono più, lo storico resta).
	archiviato BOOLEAN NOT NULL DEFAULT FALSE,
	data_creazione TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- L'email è univoca senza distinguere maiuscole e minuscole (come nel login).
CREATE UNIQUE INDEX utenti_email_lower_uq ON utenti (lower(email));

CREATE TABLE categorie (
	id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	nome VARCHAR(100) NOT NULL UNIQUE CHECK (btrim(nome) <> ''),
	descrizione TEXT NOT NULL DEFAULT ''
);

CREATE TABLE corsi (
	id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	titolo VARCHAR(150) NOT NULL CHECK (btrim(titolo) <> ''),
	descrizione TEXT NOT NULL DEFAULT '',
	categoria_id INT NOT NULL REFERENCES categorie (id),
	durata_ore NUMERIC(5,1) NOT NULL CHECK (durata_ore > 0),
	obbligatorio BOOLEAN NOT NULL DEFAULT FALSE,
	attivo BOOLEAN NOT NULL DEFAULT TRUE
);

-- Stato "Scaduto": scritto nel DB quando una assegnazione "Assegnato" supera la scadenza
-- (l'aggiornamento è compito del backend).
-- ON DELETE RESTRICT su corso e dipendente: né un corso né un utente con assegnazioni
-- si eliminano (i corsi si disattivano, gli utenti si archiviano).
CREATE TABLE assegnazioni_corsi (
	id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	corso_id INT NOT NULL REFERENCES corsi (id) ON DELETE RESTRICT,
	dipendente_id INT NOT NULL REFERENCES utenti (id) ON DELETE RESTRICT,
	data_assegnazione DATE NOT NULL DEFAULT CURRENT_DATE,
	data_scadenza DATE NOT NULL,
	stato VARCHAR(20) NOT NULL DEFAULT 'Assegnato'
		CHECK (stato IN ('Assegnato', 'Completato', 'Scaduto', 'Annullato')),
	data_completamento DATE,

	CONSTRAINT assegnazioni_scadenza_ck CHECK (data_scadenza >= data_assegnazione),
	CONSTRAINT assegnazioni_completamento_ck
		CHECK (data_completamento IS NULL OR data_completamento >= data_assegnazione),
	-- Completato <=> data di completamento presente.
	CONSTRAINT assegnazioni_stato_completamento_ck
		CHECK ((stato = 'Completato') = (data_completamento IS NOT NULL))
);

-- Un dipendente non può avere lo stesso corso aperto due volte (Assegnato o Scaduto).
-- Completato e Annullato non contano: il corso si può riassegnare.
CREATE UNIQUE INDEX assegnazioni_aperte_uq
	ON assegnazioni_corsi (corso_id, dipendente_id)
	WHERE stato IN ('Assegnato', 'Scaduto');

COMMIT;
