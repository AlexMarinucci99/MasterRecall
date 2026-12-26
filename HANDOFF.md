# MasterRecall · 0.4.0 · Passaggio tecnico

Applicazione statica senza build, pubblicata dalla radice di main. Licenza MIT. Sorgenti e soli esempi sintetici. Il README descrive installazione, formato e limiti.

## Dove intervenire

`index.html` carica gli script classici in ordine. `app.js` gestisce la sessione in memoria. `core.js` contiene il dominio, `shared.js` le utilità di interfaccia e ZIP. `platform.js` gestisce tema, PWA e servizi. `language.js` contiene le traduzioni dei comandi. Mantieni quattro colori per tema in `style.css`, senza bagliori. Non tradurre valori dell'utente o identificatori. `vault.js` gestisce file e versioni cifrate. Conserva la compatibilità con i formati esistenti prima di cambiare schema.

`memory.js` gestisce ricerca per sinonimi, copertura e grafo. `core.js` importa dati e segnala divergenze nel singolo progetto. `recall.py` espone a MCP solo il documento selezionato. `github_notes.py` legge titoli pubblici. `extension/` contiene una cattura facoltativa su richiesta. Il modello riceve solo l’anteprima dell’handoff, la sincronizzazione include la sessione completa.

Verifica su esportazioni autorizzate con rami multipli e schemi nuovi. Prima di un rilascio sugli store prova i browser di destinazione con profili separati e controlla i permessi. La ricerca web è lessicale con sinonimi. Gli embedding richiedono il comando Python dedicato.

Le revisioni in `memory.js` collegano le alternative alla fonte e alla riga. `snapshot` le serializza come indici, `restoreState` verifica la coerenza prima di modificare la sessione. I vecchi salvataggi senza revisioni restano leggibili. Mantieni separati backup JSON e archivio cifrato. La suite GitHub prova anche i due vocabolari tiktoken su testo sintetico.

Le due app condividono lo stesso codice base del servizio locale. Lo storico è disabilitato per ogni nuovo invio salvo scelta esplicita. Il servizio aggiunge la tabella `archive` alla prima richiesta. Le copie precedenti restano leggibili fino alla rotazione. Testare un database della versione 0.3.1 prima di cambiare schema.

## Controlli di rilascio

1. Lavora su un ramo dedicato. Node 24 e Python 3.10+. Esegui i test e il benchmark descritti nel README. I test usano un DOM simulato e un server locale temporaneo. I servizi esterni richiedono una prova separata.
2. Verifica in un profilo pulito la demo, importazione valida e invalida, cambio tema e lingua, schermo stretto, salvataggio, ripristino e file esportati. Verifica anche il primo avvio offline dopo un caricamento online completo. Non inviare dati personali alle issue.
3. Aggiorna versione in HTML, riferimenti agli asset e nome cache in `sw.js`, poi verifica che ogni asset sia presente. Non estendere la cache a richieste API. Il servizio desktop offre solo file statici autorizzati.
4. Dopo la pubblicazione verifica workflow, indirizzo Pages e footer. Per tornare indietro crea un commit di ripristino e una nuova versione della cache. Non cancellare i dati dei profili senza backup.

## Confini di fiducia

`desktop.py` offre una finestra Linux opzionale e un servizio Python su loopback con chiave effimera. Le revisioni condivise in SQLite sono snapshot cifrati, senza merge né permessi per singolo utente. Il servizio locale può accedere ai prompt inviati esplicitamente al modello. Controllare le configurazioni e le dipendenze prima di usare dati riservati. Nessun audit indipendente o certificazione.
