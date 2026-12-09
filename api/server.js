import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pg from 'pg';

// Le colonne NUMERIC (durata, percentuali) escono come numeri, non come testo.
pg.types.setTypeParser(1700, (valore) => Number(valore));
// Le colonne DATE escono come testo "2026-07-31", senza conversioni di fuso orario.
pg.types.setTypeParser(1082, (valore) => valore);

const PORT = process.env.PORT ?? 3000;
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '1h';

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL non è impostata. Copia .env.example in .env.');
  process.exit(1);
}
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error('JWT_SECRET non è impostata o è troppo corta (minimo 32 caratteri).');
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const app = express();
app.use(express.json());

// ---------------------------------------------------------------
// Autenticazione e autorizzazione
// ---------------------------------------------------------------

// Verifica "Authorization: Bearer <token>". Se il token è valido imposta
// req.utente = { id, ruolo }, altrimenti risponde 401 e la rotta non viene eseguita.
function autentica(req, res, next) {
  const [schema, token] = (req.get('Authorization') ?? '').split(' ');

  if (schema !== 'Bearer' || !token) {
    res.set('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ errore: 'Token mancante' });
  }

  try {
    // Si accetta solo HS256: un token firmato in altro modo viene rifiutato.
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    req.utente = { id: Number(payload.sub), ruolo: payload.ruolo };
    next();
  } catch (err) {
    res.set('WWW-Authenticate', 'Bearer error="invalid_token"');
    const errore = err.name === 'TokenExpiredError' ? 'Token scaduto' : 'Token non valido';
    return res.status(401).json({ errore });
  }
}

// Controlla il ruolo dell'utente autenticato. Da usare sempre DOPO autentica.
//   401: non sappiamo chi sei.  403: sappiamo chi sei, ma non puoi farlo.
// Il ruolo è letto dal token: se cambia nel DB vale dal login successivo.
function richiediRuolo(...ruoliAmmessi) {
  return (req, res, next) => {
    if (!req.utente) {
      res.set('WWW-Authenticate', 'Bearer');
      return res.status(401).json({ errore: 'Token mancante' });
    }
    if (!ruoliAmmessi.includes(req.utente.ruolo)) {
      return res.status(403).json({ errore: 'Operazione non consentita per il tuo ruolo' });
    }
    next();
  };
}

const soloReferenti = richiediRuolo('Referente');
const soloDipendenti = richiediRuolo('Dipendente');

// POST /api/utenti/login: { email, password } -> { token, utente }
app.post('/api/utenti/login', async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== 'string' || typeof password !== 'string' || email.trim() === '' || password === '') {
    return res.status(400).json({ errore: 'Email e password sono obbligatorie' });
  }

  const { rows } = await pool.query(
    'SELECT id, nome, cognome, email, ruolo, password, archiviato FROM utenti WHERE lower(email) = lower($1)',
    [email.trim()]
  );
  const utente = rows[0];

  // Stessa risposta per email inesistente, password errata e utente archiviato:
  // non si rivela quale caso si è verificato.
  if (!utente || utente.archiviato || !(await bcrypt.compare(password, utente.password))) {
    return res.status(401).json({ errore: 'Credenziali non valide' });
  }

  // Nel token solo id (sub) e ruolo: il payload è leggibile da chiunque.
  const token = jwt.sign({ sub: String(utente.id), ruolo: utente.ruolo }, JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: JWT_EXPIRES_IN,
  });

  res.status(200).json({
    token,
    utente: { id: utente.id, nome: utente.nome, cognome: utente.cognome, email: utente.email, ruolo: utente.ruolo },
  });
});

// POST /api/utenti/register: { nome, cognome, email, password }
// Il ruolo non arriva mai dal client: chi si registra è sempre un Dipendente.
app.post('/api/utenti/register', async (req, res) => {
  const { nome, cognome, email, password } = req.body ?? {};

  if ([nome, cognome, email, password].some((v) => typeof v !== 'string')) {
    return res.status(400).json({ errore: 'Nome, cognome, email e password sono obbligatori' });
  }

  if (nome.trim() === '' || cognome.trim() === '' || email.trim() === '') {
    return res.status(400).json({ errore: 'Nome, cognome ed email sono obbligatori' });
  }
  if (password.trim() === '') {
    return res.status(400).json({ errore: 'La password non può essere vuota' });
  }
  if (nome.trim().length > 50 || cognome.trim().length > 50) {
    return res.status(400).json({ errore: 'Nome e cognome possono avere al massimo 50 caratteri' });
  }
  if (password.length < 8) {
    return res.status(400).json({ errore: 'La password deve avere almeno 8 caratteri' });
  }
  // Formato: qualcosa, @, qualcosa, punto, qualcosa (senza spazi), es. nome@azienda.it
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim().length > 100) {
    return res.status(400).json({ errore: 'Email non valida (massimo 100 caratteri)' });
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO utenti (nome, cognome, email, password, ruolo)
       VALUES ($1, $2, $3, $4, 'Dipendente')
       RETURNING id, nome, cognome, email, ruolo`,
      [nome.trim(), cognome.trim(), email.trim(), await bcrypt.hash(password, 12)]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    // Email già presente: lo garantisce il vincolo di univocità del DB.
    if (err.code === '23505') {
      return res.status(409).json({ errore: 'Email già registrata' });
    }
    throw err;
  }
});

// GET /api/utenti/me: dati dell'utente a cui appartiene il token.
// Il frontend la usa per ripristinare la sessione dopo un ricaricamento.
app.get('/api/utenti/me', autentica, async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, nome, cognome, email, ruolo, archiviato FROM utenti WHERE id = $1',
    [req.utente.id]
  );
  const utente = rows[0];

  // Token valido ma utente eliminato o archiviato nel frattempo.
  if (!utente || utente.archiviato) {
    return res.status(401).json({ errore: 'Token non valido' });
  }

  res.json({ id: utente.id, nome: utente.nome, cognome: utente.cognome, email: utente.email, ruolo: utente.ruolo });
});

// GET /api/categorie: elenco delle categorie (per i filtri e i form).
// Basta essere autenticati: servono sia al referente sia al dipendente.
app.get('/api/categorie', autentica, async (req, res) => {
  const { rows } = await pool.query('SELECT id, nome, descrizione FROM categorie ORDER BY nome');
  res.json(rows);
});

// GET /api/dipendenti: elenco dei dipendenti non archiviati (solo referenti).
// Serve alla pagina dei dipendenti e ai menu di scelta del dipendente (assegnazioni e statistiche).
app.get('/api/dipendenti', autentica, soloReferenti, async (req, res) => {
  const { rows } = await pool.query(
    "SELECT id, nome, cognome, email FROM utenti WHERE ruolo = 'Dipendente' AND archiviato = false ORDER BY cognome, nome"
  );
  res.json(rows);
});

// ---------------------------------------------------------------
// Corsi (catalogo): riservato ai referenti
// ---------------------------------------------------------------

// Query base dei corsi: un JOIN con la tabella categorie per avere il nome della categoria.
const SELECT_CORSO = `
  SELECT c.id, c.titolo, c.descrizione, c.categoria_id AS "categoriaId", cat.nome AS categoria,
         c.durata_ore AS "durataOre", c.obbligatorio, c.attivo
  FROM corsi c
  JOIN categorie cat ON c.categoria_id = cat.id`;

// GET /api/corsi?categoriaId=&attivo=true|false
app.get('/api/corsi', autentica, soloReferenti, async (req, res) => {
  const { categoriaId, attivo } = req.query;

  // Filtri opzionali: se presenti devono essere validi.
  // Si costruisce il WHERE aggiungendo una condizione per ogni filtro presente.
  const condizioni = [];
  const valori = [];

  if (categoriaId !== undefined && categoriaId !== '') {
    const categoria = Number(categoriaId);
    if (!Number.isInteger(categoria) || categoria < 1 || categoria > 2147483647) {
      return res.status(400).json({ errore: 'categoriaId non valido' });
    }
    valori.push(categoria);
    condizioni.push(`c.categoria_id = $${valori.length}`);
  }

  if (attivo !== undefined && attivo !== '') {
    if (attivo !== 'true' && attivo !== 'false') {
      return res.status(400).json({ errore: 'attivo deve essere true o false' });
    }
    valori.push(attivo === 'true');
    condizioni.push(`c.attivo = $${valori.length}`);
  }

  let sql = SELECT_CORSO;
  if (condizioni.length > 0) {
    sql += ' WHERE ' + condizioni.join(' AND ');
  }
  sql += ' ORDER BY cat.nome, c.titolo';

  const { rows } = await pool.query(sql, valori);
  res.json(rows);
});

// GET /api/corsi/:id
app.get('/api/corsi/:id', autentica, soloReferenti, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    return res.status(400).json({ errore: 'Id non valido' });
  }

  const { rows } = await pool.query(`${SELECT_CORSO} WHERE c.id = $1`, [id]);
  if (!rows[0]) {
    return res.status(404).json({ errore: 'Corso non trovato' });
  }
  res.json(rows[0]);
});

// Valida il corpo di creazione/modifica di un corso. Restituisce { errore } oppure { corso }.
async function validaCorso(body) {
  const { titolo, descrizione, categoriaId, durataOre, obbligatorio } = body ?? {};

  if (typeof titolo !== 'string' || titolo.trim() === '') {
    return { errore: 'Il titolo è obbligatorio' };
  }
  if (titolo.trim().length > 150) {
    return { errore: 'Il titolo può avere al massimo 150 caratteri' };
  }
  if (descrizione !== undefined && descrizione !== null && typeof descrizione !== 'string') {
    return { errore: 'La descrizione non è valida' };
  }
  if (!Number.isInteger(categoriaId) || categoriaId < 1 || categoriaId > 2147483647) {
    return { errore: 'La categoria è obbligatoria' };
  }
  if (typeof durataOre !== 'number' || !Number.isFinite(durataOre) || durataOre <= 0) {
    return { errore: 'La durata deve essere un numero maggiore di zero' };
  }
  if (durataOre > 9999) {
    return { errore: 'La durata non può superare 9999 ore' };
  }
  if (obbligatorio !== undefined && typeof obbligatorio !== 'boolean') {
    return { errore: 'Il campo obbligatorio deve essere true o false' };
  }

  const categoria = await pool.query('SELECT 1 FROM categorie WHERE id = $1', [categoriaId]);
  if (categoria.rowCount === 0) {
    return { errore: 'Categoria inesistente' };
  }

  return {
    corso: {
      titolo: titolo.trim(),
      descrizione: (descrizione ?? '').trim(),
      categoriaId,
      durataOre,
      obbligatorio: obbligatorio ?? false,
    },
  };
}

// POST /api/corsi: { titolo, descrizione?, categoriaId, durataOre, obbligatorio? }
// Un corso nuovo è sempre attivo: lo stato non si decide alla creazione.
app.post('/api/corsi', autentica, soloReferenti, async (req, res) => {
  const { errore, corso } = await validaCorso(req.body);
  if (errore) {
    return res.status(400).json({ errore });
  }

  const inserito = await pool.query(
    `INSERT INTO corsi (titolo, descrizione, categoria_id, durata_ore, obbligatorio)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [corso.titolo, corso.descrizione, corso.categoriaId, corso.durataOre, corso.obbligatorio]
  );

  const { rows } = await pool.query(`${SELECT_CORSO} WHERE c.id = $1`, [inserito.rows[0].id]);
  res.status(201).json(rows[0]);
});

// PUT /api/corsi/:id: stessi campi del POST, tutti da inviare (sostituzione completa).
// Lo stato attivo/non attivo non si cambia da qui: ci sono le rotte apposite.
app.put('/api/corsi/:id', autentica, soloReferenti, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    return res.status(400).json({ errore: 'Id non valido' });
  }

  const { errore, corso } = await validaCorso(req.body);
  if (errore) {
    return res.status(400).json({ errore });
  }

  const aggiornato = await pool.query(
    `UPDATE corsi
     SET titolo = $1, descrizione = $2, categoria_id = $3, durata_ore = $4, obbligatorio = $5
     WHERE id = $6`,
    [corso.titolo, corso.descrizione, corso.categoriaId, corso.durataOre, corso.obbligatorio, id]
  );
  if (aggiornato.rowCount === 0) {
    return res.status(404).json({ errore: 'Corso non trovato' });
  }

  const { rows } = await pool.query(`${SELECT_CORSO} WHERE c.id = $1`, [id]);
  res.json(rows[0]);
});

// PUT /api/corsi/:id/disattiva: il corso non sarà più proposto per nuove assegnazioni.
// Le assegnazioni già esistenti non cambiano.
app.put('/api/corsi/:id/disattiva', autentica, soloReferenti, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    return res.status(400).json({ errore: 'Id non valido' });
  }

  const aggiornato = await pool.query('UPDATE corsi SET attivo = false WHERE id = $1', [id]);
  if (aggiornato.rowCount === 0) {
    return res.status(404).json({ errore: 'Corso non trovato' });
  }

  const { rows } = await pool.query(`${SELECT_CORSO} WHERE c.id = $1`, [id]);
  res.json(rows[0]);
});

// DELETE /api/corsi/:id: un corso con assegnazioni collegate non si elimina (409);
// in quel caso si può solo disattivare. Risponde 204 senza corpo.
app.delete('/api/corsi/:id', autentica, soloReferenti, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    return res.status(400).json({ errore: 'Id non valido' });
  }

  try {
    const eliminato = await pool.query('DELETE FROM corsi WHERE id = $1', [id]);
    if (eliminato.rowCount === 0) {
      return res.status(404).json({ errore: 'Corso non trovato' });
    }
  } catch (err) {
    // Corso con assegnazioni collegate: lo impedisce la chiave esterna del DB.
    if (err.code === '23503') {
      return res.status(409).json({ errore: 'Impossibile eliminare il corso: ha assegnazioni collegate. Puoi disattivarlo.' });
    }
    throw err;
  }

  res.status(204).end();
});

// ---------------------------------------------------------------
// Assegnazioni dei corsi
// ---------------------------------------------------------------

const STATI = ['Assegnato', 'Completato', 'Scaduto', 'Annullato'];

// Query base delle assegnazioni: corso, categoria e dipendente collegati con tre JOIN.
const SELECT_ASSEGNAZIONE = `
  SELECT a.id, a.corso_id AS "corsoId", c.titolo AS corso,
         cat.id AS "categoriaId", cat.nome AS categoria, c.durata_ore AS "durataOre",
         a.dipendente_id AS "dipendenteId", u.nome AS "dipendenteNome", u.cognome AS "dipendenteCognome",
         a.data_assegnazione AS "dataAssegnazione", a.data_scadenza AS "dataScadenza",
         a.stato, a.data_completamento AS "dataCompletamento"
  FROM assegnazioni_corsi a
  JOIN corsi c ON a.corso_id = c.id
  JOIN categorie cat ON c.categoria_id = cat.id
  JOIN utenti u ON a.dipendente_id = u.id`;

// Le assegnazioni ancora "Assegnato" con la scadenza passata diventano "Scaduto".
// Da chiamare prima di leggere le assegnazioni.
async function aggiornaScadute() {
  await pool.query(
    "UPDATE assegnazioni_corsi SET stato = 'Scaduto' WHERE stato = 'Assegnato' AND data_scadenza < CURRENT_DATE"
  );
}

// Intero tra 1 e 2147483647 (da un testo), altrimenti null.
function idDaTesto(testo) {
  const n = Number(testo);
  return Number.isInteger(n) && n >= 1 && n <= 2147483647 ? n : null;
}

// Data nel formato AAAA-MM-GG e realmente esistente (non 2026-13-45).
function dataValida(testo) {
  if (typeof testo !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(testo)) {
    return false;
  }
  const data = new Date(`${testo}T00:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === testo;
}

// GET /api/assegnazioni-corsi?stato=&categoriaId=&corsoId=&dipendenteId=&scadenzaDa=&scadenzaA=
// Il dipendente vede solo le proprie assegnazioni; il referente le vede tutte.
// Il filtro dipendenteId è solo per i referenti.
app.get('/api/assegnazioni-corsi', autentica, async (req, res) => {
  const { stato, categoriaId, corsoId, dipendenteId, scadenzaDa, scadenzaA } = req.query;

  const condizioni = [];
  const valori = [];

  if (req.utente.ruolo === 'Dipendente') {
    // Il dipendente è sempre limitato alle proprie assegnazioni (il filtro dipendenteId viene ignorato).
    valori.push(req.utente.id);
    condizioni.push(`a.dipendente_id = $${valori.length}`);
  } else if (dipendenteId !== undefined && dipendenteId !== '') {
    const dipendente = idDaTesto(dipendenteId);
    if (dipendente === null) {
      return res.status(400).json({ errore: 'dipendenteId non valido' });
    }
    valori.push(dipendente);
    condizioni.push(`a.dipendente_id = $${valori.length}`);
  }

  if (stato !== undefined && stato !== '') {
    if (!STATI.includes(stato)) {
      return res.status(400).json({ errore: `stato non valido (valori ammessi: ${STATI.join(', ')})` });
    }
    valori.push(stato);
    condizioni.push(`a.stato = $${valori.length}`);
  }

  if (categoriaId !== undefined && categoriaId !== '') {
    const categoria = idDaTesto(categoriaId);
    if (categoria === null) {
      return res.status(400).json({ errore: 'categoriaId non valido' });
    }
    valori.push(categoria);
    condizioni.push(`c.categoria_id = $${valori.length}`);
  }

  if (corsoId !== undefined && corsoId !== '') {
    const corso = idDaTesto(corsoId);
    if (corso === null) {
      return res.status(400).json({ errore: 'corsoId non valido' });
    }
    valori.push(corso);
    condizioni.push(`a.corso_id = $${valori.length}`);
  }

  // Filtro per scadenza: periodo tra due date (entrambe facoltative).
  if (scadenzaDa !== undefined && scadenzaDa !== '') {
    if (!dataValida(scadenzaDa)) {
      return res.status(400).json({ errore: 'scadenzaDa deve essere una data nel formato AAAA-MM-GG' });
    }
    valori.push(scadenzaDa);
    condizioni.push(`a.data_scadenza >= $${valori.length}`);
  }

  if (scadenzaA !== undefined && scadenzaA !== '') {
    if (!dataValida(scadenzaA)) {
      return res.status(400).json({ errore: 'scadenzaA deve essere una data nel formato AAAA-MM-GG' });
    }
    valori.push(scadenzaA);
    condizioni.push(`a.data_scadenza <= $${valori.length}`);
  }

  let sql = SELECT_ASSEGNAZIONE;
  if (condizioni.length > 0) {
    sql += ' WHERE ' + condizioni.join(' AND ');
  }
  sql += ' ORDER BY a.data_scadenza, a.id';

  await aggiornaScadute();
  const { rows } = await pool.query(sql, valori);
  res.json(rows);
});

// Data di oggi nel formato AAAA-MM-GG.
function oggi() {
  return new Date().toISOString().slice(0, 10);
}

// Legge una assegnazione (con corso, categoria e dipendente). Restituisce undefined se non esiste.
async function leggiAssegnazione(id) {
  const { rows } = await pool.query(`${SELECT_ASSEGNAZIONE} WHERE a.id = $1`, [id]);
  return rows[0];
}

// GET /api/assegnazioni-corsi/:id
// Il dipendente può vedere solo le proprie: per quelle degli altri la risposta è 404.
app.get('/api/assegnazioni-corsi/:id', autentica, async (req, res) => {
  const id = idDaTesto(req.params.id);
  if (id === null) {
    return res.status(400).json({ errore: 'Id non valido' });
  }

  await aggiornaScadute();
  const assegnazione = await leggiAssegnazione(id);

  if (!assegnazione || (req.utente.ruolo === 'Dipendente' && assegnazione.dipendenteId !== req.utente.id)) {
    return res.status(404).json({ errore: 'Assegnazione non trovata' });
  }
  res.json(assegnazione);
});

// POST /api/assegnazioni-corsi: { corsoId, dipendenteId, dataScadenza, dataAssegnazione? }
// Solo i referenti. Se manca, la data di assegnazione è oggi. Lo stato iniziale è "Assegnato".
app.post('/api/assegnazioni-corsi', autentica, soloReferenti, async (req, res) => {
  const { corsoId, dipendenteId, dataScadenza } = req.body ?? {};
  const dataAssegnazione = req.body?.dataAssegnazione ?? oggi();

  if (!Number.isInteger(corsoId) || corsoId < 1 || corsoId > 2147483647) {
    return res.status(400).json({ errore: 'Il corso è obbligatorio' });
  }
  if (!Number.isInteger(dipendenteId) || dipendenteId < 1 || dipendenteId > 2147483647) {
    return res.status(400).json({ errore: 'Il dipendente è obbligatorio' });
  }
  if (!dataValida(dataAssegnazione)) {
    return res.status(400).json({ errore: 'La data di assegnazione deve essere nel formato AAAA-MM-GG' });
  }
  if (!dataValida(dataScadenza)) {
    return res.status(400).json({ errore: 'La data di scadenza è obbligatoria (formato AAAA-MM-GG)' });
  }
  if (dataScadenza < dataAssegnazione) {
    return res.status(400).json({ errore: 'La data di scadenza non può essere precedente alla data di assegnazione' });
  }

  const corso = await pool.query('SELECT attivo FROM corsi WHERE id = $1', [corsoId]);
  if (corso.rowCount === 0) {
    return res.status(400).json({ errore: 'Corso inesistente' });
  }
  if (!corso.rows[0].attivo) {
    return res.status(409).json({ errore: 'Il corso non è attivo: non può essere assegnato' });
  }

  // Si può assegnare solo a un dipendente non archiviato.
  const dipendente = await pool.query(
    "SELECT archiviato FROM utenti WHERE id = $1 AND ruolo = 'Dipendente'",
    [dipendenteId]
  );
  if (dipendente.rowCount === 0 || dipendente.rows[0].archiviato) {
    return res.status(400).json({ errore: 'Dipendente non valido' });
  }

  // Lo stesso corso non può essere assegnato due volte allo stesso dipendente finché è aperto.
  const messaggioDuplicato = 'Il dipendente ha già questo corso assegnato e non completato';
  const aperta = await pool.query(
    "SELECT 1 FROM assegnazioni_corsi WHERE corso_id = $1 AND dipendente_id = $2 AND stato IN ('Assegnato', 'Scaduto')",
    [corsoId, dipendenteId]
  );
  if (aperta.rowCount > 0) {
    return res.status(409).json({ errore: messaggioDuplicato });
  }

  try {
    const inserita = await pool.query(
      `INSERT INTO assegnazioni_corsi (corso_id, dipendente_id, data_assegnazione, data_scadenza)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [corsoId, dipendenteId, dataAssegnazione, dataScadenza]
    );
    await aggiornaScadute();
    res.status(201).json(await leggiAssegnazione(inserita.rows[0].id));
  } catch (err) {
    // Due richieste insieme: l'indice univoco del DB blocca la seconda.
    if (err.code === '23505') {
      return res.status(409).json({ errore: messaggioDuplicato });
    }
    throw err;
  }
});

// PUT /api/assegnazioni-corsi/:id: { dataAssegnazione, dataScadenza, stato, dataCompletamento? }
// Solo i referenti. Corso e dipendente non si cambiano. Vanno inviati tutti i campi.
// - Con stato "Completato" la data di completamento è obbligatoria; negli altri stati viene azzerata.
// - Con stato "Assegnato" o "Scaduto" lo stato vero dipende dalla scadenza (passata = Scaduto).
app.put('/api/assegnazioni-corsi/:id', autentica, soloReferenti, async (req, res) => {
  const id = idDaTesto(req.params.id);
  if (id === null) {
    return res.status(400).json({ errore: 'Id non valido' });
  }

  const { dataAssegnazione, dataScadenza, stato, dataCompletamento } = req.body ?? {};

  if (!dataValida(dataAssegnazione)) {
    return res.status(400).json({ errore: 'La data di assegnazione deve essere nel formato AAAA-MM-GG' });
  }
  if (!dataValida(dataScadenza)) {
    return res.status(400).json({ errore: 'La data di scadenza deve essere nel formato AAAA-MM-GG' });
  }
  if (dataScadenza < dataAssegnazione) {
    return res.status(400).json({ errore: 'La data di scadenza non può essere precedente alla data di assegnazione' });
  }
  if (!STATI.includes(stato)) {
    return res.status(400).json({ errore: `Stato non valido (valori ammessi: ${STATI.join(', ')})` });
  }
  if (dataCompletamento !== undefined && dataCompletamento !== null) {
    if (!dataValida(dataCompletamento)) {
      return res.status(400).json({ errore: 'La data di completamento deve essere nel formato AAAA-MM-GG' });
    }
    if (dataCompletamento < dataAssegnazione) {
      return res.status(400).json({ errore: 'La data di completamento non può essere precedente alla data di assegnazione' });
    }
  }
  if (stato === 'Completato' && !dataCompletamento) {
    return res.status(400).json({ errore: 'Per lo stato Completato serve la data di completamento' });
  }

  let statoFinale = stato;
  let completamento = null;
  if (stato === 'Completato') {
    completamento = dataCompletamento;
  } else if (stato === 'Assegnato' || stato === 'Scaduto') {
    statoFinale = dataScadenza < oggi() ? 'Scaduto' : 'Assegnato';
  }

  try {
    const aggiornata = await pool.query(
      `UPDATE assegnazioni_corsi
       SET data_assegnazione = $1, data_scadenza = $2, stato = $3, data_completamento = $4
       WHERE id = $5`,
      [dataAssegnazione, dataScadenza, statoFinale, completamento, id]
    );
    if (aggiornata.rowCount === 0) {
      return res.status(404).json({ errore: 'Assegnazione non trovata' });
    }
  } catch (err) {
    // Riaprire un'assegnazione quando il dipendente ne ha già un'altra aperta per lo stesso corso.
    if (err.code === '23505') {
      return res.status(409).json({ errore: 'Il dipendente ha già questo corso assegnato e non completato' });
    }
    throw err;
  }

  res.json(await leggiAssegnazione(id));
});

// PUT /api/assegnazioni-corsi/:id/completa
// Solo i dipendenti, solo per le proprie assegnazioni. Si completa un corso "Assegnato":
// uno Scaduto, Completato o Annullato non si può completare. La data di completamento è oggi.
app.put('/api/assegnazioni-corsi/:id/completa', autentica, soloDipendenti, async (req, res) => {
  const id = idDaTesto(req.params.id);
  if (id === null) {
    return res.status(400).json({ errore: 'Id non valido' });
  }

  await aggiornaScadute();
  const assegnazione = await leggiAssegnazione(id);

  // Le assegnazioni degli altri dipendenti risultano "non trovate".
  if (!assegnazione || assegnazione.dipendenteId !== req.utente.id) {
    return res.status(404).json({ errore: 'Assegnazione non trovata' });
  }
  if (assegnazione.stato !== 'Assegnato') {
    return res.status(409).json({ errore: `Non si può completare un corso in stato ${assegnazione.stato}` });
  }
  // La data di completamento non può precedere quella di assegnazione.
  if (assegnazione.dataAssegnazione > oggi()) {
    return res.status(409).json({ errore: 'Il corso non è ancora disponibile' });
  }

  await pool.query(
    "UPDATE assegnazioni_corsi SET stato = 'Completato', data_completamento = CURRENT_DATE WHERE id = $1",
    [id]
  );
  res.json(await leggiAssegnazione(id));
});

// PUT /api/assegnazioni-corsi/:id/annulla
// Solo i referenti. Si annulla un'assegnazione Assegnata o Scaduta: una Completata non si annulla.
app.put('/api/assegnazioni-corsi/:id/annulla', autentica, soloReferenti, async (req, res) => {
  const id = idDaTesto(req.params.id);
  if (id === null) {
    return res.status(400).json({ errore: 'Id non valido' });
  }

  await aggiornaScadute();
  const assegnazione = await leggiAssegnazione(id);
  if (!assegnazione) {
    return res.status(404).json({ errore: 'Assegnazione non trovata' });
  }
  if (assegnazione.stato === 'Completato' || assegnazione.stato === 'Annullato') {
    return res.status(409).json({ errore: `Non si può annullare un'assegnazione in stato ${assegnazione.stato}` });
  }

  await pool.query("UPDATE assegnazioni_corsi SET stato = 'Annullato' WHERE id = $1", [id]);
  res.json(await leggiAssegnazione(id));
});

// DELETE /api/assegnazioni-corsi/:id: solo i referenti. Risponde 204 senza corpo.
// Un'assegnazione completata fa parte dello storico: non si elimina (409).
app.delete('/api/assegnazioni-corsi/:id', autentica, soloReferenti, async (req, res) => {
  const id = idDaTesto(req.params.id);
  if (id === null) {
    return res.status(400).json({ errore: 'Id non valido' });
  }

  const assegnazione = await leggiAssegnazione(id);
  if (!assegnazione) {
    return res.status(404).json({ errore: 'Assegnazione non trovata' });
  }
  if (assegnazione.stato === 'Completato') {
    return res.status(409).json({ errore: "Non si può eliminare un'assegnazione in stato Completato" });
  }

  await pool.query('DELETE FROM assegnazioni_corsi WHERE id = $1', [id]);
  res.status(204).end();
});

// ---------------------------------------------------------------
// Statistiche: riservate ai referenti
// ---------------------------------------------------------------

// Mese nel formato AAAA-MM (es. 2026-05).
function meseValido(testo) {
  return typeof testo === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(testo);
}

// GET /api/statistiche/academy?mese=&da=&a=&categoriaId=&dipendenteId=
// Per ogni mese (di assegnazione) e categoria: assegnazioni, completamenti e percentuale.
// Le assegnazioni annullate non vengono contate.
// Filtri (facoltativi): mese singolo, periodo (da - a, mesi inclusi), categoria, dipendente.
app.get('/api/statistiche/academy', autentica, soloReferenti, async (req, res) => {
  const { mese, da, a, categoriaId, dipendenteId } = req.query;

  const condizioni = ["a.stato != 'Annullato'"];
  const valori = [];

  if (mese !== undefined && mese !== '') {
    if (!meseValido(mese)) {
      return res.status(400).json({ errore: 'mese deve essere nel formato AAAA-MM' });
    }
    valori.push(mese);
    condizioni.push(`to_char(a.data_assegnazione, 'YYYY-MM') = $${valori.length}`);
  }

  if (da !== undefined && da !== '') {
    if (!meseValido(da)) {
      return res.status(400).json({ errore: 'da deve essere nel formato AAAA-MM' });
    }
    valori.push(da);
    condizioni.push(`to_char(a.data_assegnazione, 'YYYY-MM') >= $${valori.length}`);
  }

  if (a !== undefined && a !== '') {
    if (!meseValido(a)) {
      return res.status(400).json({ errore: 'a deve essere nel formato AAAA-MM' });
    }
    valori.push(a);
    condizioni.push(`to_char(a.data_assegnazione, 'YYYY-MM') <= $${valori.length}`);
  }

  if (categoriaId !== undefined && categoriaId !== '') {
    const categoria = idDaTesto(categoriaId);
    if (categoria === null) {
      return res.status(400).json({ errore: 'categoriaId non valido' });
    }
    valori.push(categoria);
    condizioni.push(`cat.id = $${valori.length}`);
  }

  if (dipendenteId !== undefined && dipendenteId !== '') {
    const dipendente = idDaTesto(dipendenteId);
    if (dipendente === null) {
      return res.status(400).json({ errore: 'dipendenteId non valido' });
    }
    valori.push(dipendente);
    condizioni.push(`a.dipendente_id = $${valori.length}`);
  }

  const { rows } = await pool.query(
    `SELECT to_char(a.data_assegnazione, 'YYYY-MM') AS mese,
            cat.id AS "categoriaId", cat.nome AS categoria,
            COUNT(*) AS "numeroAssegnazioni",
            SUM(CASE WHEN a.stato = 'Completato' THEN 1 ELSE 0 END) AS "numeroCompletamenti"
     FROM assegnazioni_corsi a
     JOIN corsi c ON a.corso_id = c.id
     JOIN categorie cat ON c.categoria_id = cat.id
     WHERE ${condizioni.join(' AND ')}
     GROUP BY mese, cat.id, cat.nome
     ORDER BY mese, cat.nome`,
    valori
  );

  // COUNT e SUM tornano come testo: li converto in numeri e calcolo la percentuale (2 decimali).
  const statistiche = rows.map((riga) => {
    const assegnazioni = Number(riga.numeroAssegnazioni);
    const completamenti = Number(riga.numeroCompletamenti);
    return {
      mese: riga.mese,
      categoriaId: riga.categoriaId,
      categoria: riga.categoria,
      numeroAssegnazioni: assegnazioni,
      numeroCompletamenti: completamenti,
      percentualeCompletamento: Math.round((completamenti / assegnazioni) * 10000) / 100,
    };
  });

  res.json(statistiche);
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ errore: 'JSON non valido' });
  console.error(err.message);
  res.status(500).json({ errore: 'Errore interno del server' });
});

app.listen(PORT, () => console.log(`Academy API su http://localhost:${PORT}`));
