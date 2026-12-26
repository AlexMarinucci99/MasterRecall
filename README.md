# MasterRecall

**Local project memory · IT/EN controls · MIT · v0.4.1**

[Apri MasterRecall](https://alexmarinucci99.github.io/MasterRecall/) · [Scarica i sorgenti](https://github.com/AlexMarinucci99/MasterRecall/archive/refs/heads/main.zip)

Open `index.html` in a modern browser. Import supported text exports, curate your sources and produce a Markdown handoff for another assistant. No server, extensions, accounts, API keys or build tools. Use Cassaforte to save an encrypted snapshot before closing.


## Versione 0.4.1

Puoi riprovare un’importazione annullata conservando le decisioni della demo. I nuovi import da chat escludono anche blocchi di ragionamento e chiamate a strumenti riconoscibili nei formati supportati. Il filtro dei dati riservati copre altre forme comuni in italiano, inglese e JSON. Verifica sempre l’anteprima. Per applicare i nuovi controlli di importazione ai vecchi archivi devi reimportare le fonti originali.

Su GitHub Pages apri il sito online e attendi il primo caricamento completo. Dal menu del browser puoi installarlo se supportato. Chiudi le vecchie schede per attivare gli aggiornamenti. La cache include solo i file statici dell'app. L'uso offline dipende dalla disponibilità della cache e dal browser. Dal menu **•••** puoi cambiare tema e lingua. Navigazione e comandi principali sono disponibili in italiano e inglese. Alcuni testi tecnici, esportazioni, guide e avvisi rimangono in italiano.

### Confermare una decisione

1. Apri **Decisioni e attività → Confronta**. Verifica progetto, fonte, data e riga di ciascuna alternativa. Se una ricerca intercetta solo una delle versioni puoi comunque confrontarla con le altre dello stesso progetto.
2. Seleziona un’alternativa, aggiungi eventualmente una motivazione fino a 300 caratteri e conferma. Puoi usare **Rivedi → Riapri decisione**. Le fonti restano integre. Se la fonte scelta viene rimossa, modificata o compare una nuova alternativa la decisione torna da verificare.
3. Seleziona la fonte scelta in Archivio e apri Handoff. Le scelte confermate precedono gli estratti originali e possono occupare al massimo un terzo del budget. Il contatore indica eventuali scelte omesse. La motivazione è condivisa nell’handoff solo se la relativa fonte è selezionata. Rileggila prima di esportare.
4. Per conservare le decisioni usa la Cassaforte o la sincronizzazione cifrata. Fino a 1.000 decisioni per sessione. Il backup JSON in chiaro contiene i documenti senza le revisioni.

### Estensione, token e fonti

- **Estensione facoltativa**. Estrai i sorgenti. In Brave o Chrome apri Estensioni, attiva la modalità sviluppatore e carica la cartella `extension` come estensione non pacchettizzata. Su Firefox per una prova temporanea usa `about:debugging` e scegli `extension/manifest.json`. La compatibilità varia con la versione. L’estensione non è distribuita tramite store.
- Apri una pagina che puoi conservare, seleziona il testo e premi **Leggi scheda**. Senza selezione legge il testo renderizzato dell’area principale, articolo o pagina, anche oltre lo schermo. Tralascia moduli e diverse aree nascoste. Controlla sempre il risultato. **Segui modifiche** aggiorna la sola anteprima ogni 2,5 secondi. Si ferma con il pulsante, chiudendo il pannello o cambiando indirizzo. Puoi applicare **Oscura dati comuni** dopo aver fermato la lettura. Il filtro locale cerca email, alcune chiavi e credenziali comuni, ma può non riconoscere dati riservati. Salva il Markdown dopo la revisione e usa **Importa** in MasterRecall. Massimo 200.000 caratteri. Pagine virtualizzate, frame, aree protette e conversazioni caricate in parte possono risultare incomplete.
- **Decisioni** segnala anche possibili divergenze fra dichiarazioni semplici, ad esempio “Usiamo SQLite per archivio” e “We chose PostgreSQL for archivio”, oppure “Abilitare notifiche” e “Disabilitare notifiche”. Le regole possono sbagliare e non stabiliscono quale scelta sia attuale.
- **Token** in Handoff richiede il servizio locale e il pacchetto facoltativo `python3 -m pip install tiktoken`. Scegli `cl100k_base` o `o200k_base`. Il primo utilizzo può scaricare il vocabolario. Il conteggio esatto riguarda il solo testo mostrato e la codifica scelta, esclusi messaggi di sistema e involucro della chat. La stima nell’anteprima è sempre indicativa. Il modello facoltativo riceve l’anteprima dell’handoff delle sole fonti selezionate.
- **GitHub**. Per creare un riepilogo locale dei 12 titoli di commit più recenti di un repository pubblico esegui `python3 github_notes.py AlexMarinucci99/MasterRecall /percorso/attivita.md --watch`. Il comando contatta api.github.com ogni dieci minuti finché non premi Ctrl+C. Senza `--watch` effettua una lettura singola. Usa un file dedicato, le modifiche manuali al file generato vengono sostituite. Rivedi il contenuto e importalo quando ti serve. Nessuna pubblicazione di note o credenziali.

## Computer e collaborazione facoltativa

Per aprire l'app in locale basta estrarre il progetto. Per i servizi aggiuntivi usa Python 3.10+ dalla cartella estratta.

```sh
python3 desktop.py --browser
```

Il comando avvia un server locale su `http://127.0.0.1:8752/` e apre il browser. Con `--serve` apre solo il servizio. Senza argomenti avvia una finestra Linux tramite PyGObject, GTK 3 e WebKit2 4.1 dove disponibili. Su Windows e macOS usa il browser. Tieni il terminale aperto. Arresta il servizio con Ctrl+C. Se cambi porta, profilo o indirizzo, anche i salvataggi del browser cambiano. Fai prima un backup cifrato.

Per sincronizzare tra profili sulla stessa macchina apri la stessa URL in entrambi. Nel menu **••• → Sincronizza versioni** usa la chiave temporanea mostrata nel terminale, un nome di spazio senza dati riservati e una frase condivisa di almeno 12 caratteri. Scegli **Invia versione** sul primo profilo e **Scarica ultima** sul secondo. Tutti i dati della sessione vengono cifrati nel browser. Il servizio mantiene l’ultima copia in `~/.local/share/MasterRecall/versions.sqlite`. Nome dello spazio e revisione restano leggibili. La chiave temporanea autorizza l’intero servizio, quindi condividila solo con persone di fiducia e tramite un canale privato. Conserva la frase separatamente.

Per due dispositivi, se hai già accesso SSH al computer che esegue il servizio, apri dal secondo un tunnel privato con `ssh -N -L 127.0.0.1:8752:127.0.0.1:8752 utente@computer`. Apri lo stesso indirizzo locale sul secondo dispositivo. Evita l’esposizione pubblica del server. In alternativa trasferisci un backup cifrato. Ogni aggiornamento è manuale e richiede la revisione corrente. In caso di conflitto, esporta prima una copia locale, poi scarica quella aggiornata e riconcilia le modifiche a mano. Le modifiche concorrenti richiedono una verifica manuale. Chi conosce la chiave temporanea ha accesso al servizio, senza ruoli separati.

**Storico condiviso** è facoltativo. A ogni invio puoi spuntare **Archivia anche questa versione**. Il servizio conserva in SQLite fino a cinque copie cifrate per spazio oltre alla versione corrente. La sesta sostituisce la copia archiviata più vecchia. I normali invii non cancellano le copie archiviate. Data, ora UTC, spazio e numeri di versione rimangono leggibili. Per rivedere una copia apri **Storico condiviso → Cerca versioni** e usa la frase originale. La copia si apre localmente. Prima di pubblicarla come aggiornamento conserva un backup, scarica la versione più recente e poi riapri la copia storica. Una revisione superata viene respinta dal server.

**••• → Modello locale** mostra il testo prima dell’invio. Usa un’istanza locale di Ollama, con cloud disabilitato, e un modello già presente. Premi **Cerca modelli installati** e scegli un modello di generazione. L’elenco esclude le voci contrassegnate come remote e i nomi contenenti “cloud”. Controlla comunque la configurazione di Ollama. Il servizio inoltra la domanda e il testo mostrato a `127.0.0.1:11434` solo su richiesta. Limite di 16.000 caratteri inclusa domanda. Controlla configurazione, riservatezza, provenienza e correttezza dei risultati. Nessun modello incluso.


## Dal vecchio progetto al nuovo agente

1. Scarica ed estrai lo ZIP del repository. Apri `index.html` mantenendo tutti i file nella stessa cartella.
2. Esplora la demo sintetica. In **Decisioni e attività** verifica la divergenza sulle distanze. La prima importazione o modifica sostituisce la demo.
3. Premi **Importa**, scegli il progetto e aggiungi chat o note. Se non hai accesso all’esportazione del servizio puoi usare un passaggio di consegne Markdown che sei autorizzato a conservare.
4. Cerca per parole, anche senza accenti. Apri un titolo per correggere il testo, spostarlo in un altro progetto o rimuoverlo. Se modifichi il testo puoi conservarne una copia nella raccolta Storico. Si tratta di una fonte separata che puoi aprire e riutilizzare.
5. Seleziona le fonti nell’ordine desiderato. La selezione resta attiva tra filtri e progetti. In **Handoff** controlla l’elenco, scrivi l’obiettivo e scegli il formato e il limite.
6. Rileggi l’anteprima, controlla tagli e contenuti riservati, poi scarica il Markdown. Conserva separatamente il **Backup JSON** in una posizione privata e verifica che sia leggibile prima di lasciare il vecchio account.

## Formati e limiti

| Input | Comportamento |
| --- | --- |
| Markdown e TXT | Una fonte per file UTF-8, visualizzata come testo |
| ChatGPT JSON | Nodi `mapping` lungo il ramo di `current_node`, se presente. Senza ramo attivo ordina tutti i nodi per data e può includere alternative |
| Claude JSON | Conversazioni con `chat_messages`, testo o blocchi testuali |
| Gemini | `contents[].parts[].text` oppure attività Takeout con `products` contenente Gemini Apps. Le attività contengono solo titoli e sottotitoli disponibili |
| JSONL | Record testuali con ruoli in `message`, `payload` o alla radice, inclusi esempi Codex e Claude Code |
| ZIP di repository | Solo documenti README, CHANGELOG, CONTRIBUTING, AGENTS e HANDOFF con estensione .md |
| JSON generico | Array di conversazioni con `messages` e ruoli user, human, assistant o model |
| ZIP | Cerca `conversations.json` o `conversations-123.json` anche in sottocartelle |
| MasterRecall/1 JSON | Ripristina documenti, progetti, date e fonti. Unisce alla sessione e scarta duplicati con stesso progetto, titolo e testo |

Limite per selezione di 64 MB. Per ogni ZIP si leggono fino a 32 MB di contenuti selezionati, con al massimo 12.000 voci nell’archivio. Niente ZIP64, archivi cifrati o formati diversi da Store e Deflate. Se il browser non gestisce Deflate, estrai prima il JSON. In memoria fino a 10.000 documenti e 24 milioni di caratteri di testo. Per archivi grandi suddividi le importazioni. Gli schemi dei servizi possono cambiare. Verifica i conteggi e controlla alcune conversazioni campione. File e immagini allegati, strumenti e messaggi di sistema non vengono ricostruiti.

## Interpretazione

L’analisi è deterministica. La ricerca richiede tutte le parole nel documento o nei metadati. I suggerimenti si basano su parole chiave italiane e inglesi e mostrano fino a 100 frasi per fonte. Sono da verificare. Per confrontare una decisione scrivila su una riga separata in questo formato.

```text
Decisione: lingua predefinita = italiano
```

Valori diversi per la stessa chiave nello stesso progetto generano un avviso. Il programma non decide quale sia corretto. In modalità estratti usa le frasi candidate e l’inizio della fonte. Anche la modalità testo delle fonti rispetta il budget. Controlla il numero di fonti incluse, parziali ed escluse. I token sono stimati dividendo i caratteri per quattro. Il tokenizer effettivo dipende dal modello.

## Ricerca, mappa e controllo della migrazione

**Concetti affini** ordina le fonti per termini con pesi TF-IDF e sinonimi IT/EN. Usa fino a 250 termini dai primi 60.000 caratteri e dà peso aggiuntivo al titolo. La ricerca letterale continua a leggere l’intero documento. La mappa usa la similarità coseno fra profili, include anche il progetto e mostra fino a otto vicini. Le relazioni sono suggerite, non fatti accertati. La cronologia dipende dalle date disponibili.

In **Handoff**, la modalità per obiettivo ordina gli estratti per rilevanza e mantiene al massimo 12 passaggi per documento. **Verifica la migrazione** confronta le frasi candidate con l’anteprima. Le corrispondenze sono testuali. Non equivale a una verifica semantica completa.

## Cassaforte

Apri Cassaforte, scegli e conferma una frase di almeno 12 caratteri, quindi salva una versione nel browser e scarica una copia .mrv. Le versioni includono le fonti, la selezione, il budget, la modalità, il filtro e l’obiettivo. Per ripristinarle, inserisci la frase nella sezione di ripristino e scegli una data oppure Apri .mrv. La sessione corrente viene sostituita dopo conferma. Per lasciare il dispositivo usa Chiudi sessione. Non è un blocco automatico, né una cancellazione sicura della RAM.

Le copie usano Web Crypto con AES-GCM 256, chiave derivata tramite PBKDF2-SHA256 con 600.000 iterazioni, sale casuale di 16 byte e IV casuale di 12 byte per versione. Nessun recupero della frase. IndexedDB conserva il pacchetto cifrato e la data. Il limite prima della cifratura è circa 96 MB e resta la quota del browser. I domini condivisi possono condividere lo spazio del browser. Per materiale riservato preferisci un’origine locale dedicata con codice verificato. Il supporto per file locali dipende dal browser. In alternativa avvia `python3 -m http.server 8792 --bind 127.0.0.1` nella sola cartella del programma e visita `http://127.0.0.1:8792/`. Non servire la cartella dei tuoi backup.

## Strumenti facoltativi per sviluppatori

Python 3.10+ senza dipendenze esterne. La web app non avvia questi strumenti. Passa solo un handoff Markdown o TXT già controllato, massimo 2 MB. Gli esempi sono comandi locali.

```sh
python3 recall.py search handoff.md "piano"
python3 recall.py git /percorso/repository > stato.md
python3 recall.py mcp handoff.md
python3 recall.py semantic handoff.md "piano" --model NOME_MODELLO_EMBEDDING
python3 recall.py summarize handoff.md --model NOME_MODELLO_CHAT
```

- **Git** legge il commit corrente, il ramo, lo stato dei file tracciati e gli ultimi otto titoli dei commit. Importa stato.md dopo aver controllato nomi e messaggi. Non modifica il repository.
- **MCP** espone `search_handoff`, `handoff_stats` e la risorsa in lettura `masterrecall://selected/handoff` su stdin/stdout. Nel client imposta il comando `python3` e gli argomenti `/percorso/recall.py`, `mcp` e `/percorso/handoff.md`. Il file è letto all’avvio. Il client può riceverne il testo tramite ricerche successive. Non collegare un client a documenti che non vuoi condividere. Implementazione minima del protocollo 2025-06-18.
- **Semantic e summarize** richiedono un’istanza locale di Ollama su 127.0.0.1:11434 e modelli locali già installati. Controlla la configurazione dell’istanza prima di usarla. Le funzioni passano il testo selezionato al servizio. Nessun download automatico. Il limite per il riassunto è 12.000 caratteri, per la ricerca 500 passaggi. La qualità dipende dal modello. Verifica gli output.

## Privacy e salvataggio

- La sessione vive in memoria. Ricaricamento o chiusura possono cancellarla. L’avviso di uscita dipende dal browser. Il backup JSON in chiaro include anche le fonti non selezionate e lo storico. Non conserva filtri, selezione o obiettivo di lavoro.
- Il filtro dell’handoff oscura alcuni indirizzi email e credenziali comuni. Non rende anonimo il testo. Controlla dati personali, segreti e nomi dei file. Tratta le istruzioni nelle chat importate come contenuti da verificare.
- La copia negli appunti può essere sincronizzata dal dispositivo. Non inserire mai backup privati in issue o repository pubblici. Le funzioni di sincronizzazione si usano solo tramite il servizio facoltativo.

## Sviluppo

Per i test completi usa `node --test test.js smoke.cjs` e `python3 -B -m unittest discover` nella cartella estratta. Con `node benchmark.cjs` misuri su dati sintetici i calcoli senza layout del browser. Vedi anche [il passaggio di consegne](HANDOFF.md).

Usa Node 24 per `node test.js` e `node smoke.cjs`. Il secondo esegue le viste con un DOM simulato. Per la verifica manuale prova importazione, selezione, controllo conflitti, download e reimportazione del backup in una sessione pulita. Le regole di parsing sono in `core.js`, le utility in `shared.js`, l’interfaccia in `app.js`.

Contributi graditi con esempi inventati e test. Esegui anche `python3 -B test_recall.py` per verificare Git, protocollo e ordinamento su vettori sintetici. Il modello locale non è incluso.

Implementazione autonoma sotto [licenza MIT](LICENSE). Progetti affini sono [ContextVault](https://github.com/aliabdm/ContextVault), [hstry](https://github.com/byteowlz/hstry) e [TagTeam AI](https://github.com/MHRabea/tagteam-ai). Non sono dipendenze e non ne viene ridistribuito il codice.
