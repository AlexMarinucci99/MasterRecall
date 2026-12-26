# MasterRecall

**Local project memory · Italian interface · MIT · v0.2.0**

[Apri MasterRecall](https://alexmarinucci99.github.io/MasterRecall/) · [Scarica i sorgenti](https://github.com/AlexMarinucci99/MasterRecall/archive/refs/heads/main.zip)

Open `index.html` in a modern browser. Import supported text exports, curate your sources and produce a Markdown handoff for another assistant. No server, extensions, accounts, API keys or build tools. Use Cassaforte to save an encrypted snapshot before closing.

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
- **MCP** espone solo `search_handoff` su stdin/stdout. Nel client imposta il comando `python3` e gli argomenti `/percorso/recall.py`, `mcp` e `/percorso/handoff.md`. Il file è letto all’avvio. Il client può riceverne il testo tramite ricerche successive. Non collegare un client a documenti che non vuoi condividere. Implementazione minima del protocollo 2025-06-18.
- **Semantic e summarize** richiedono un’istanza locale di Ollama su 127.0.0.1:11434 e modelli locali già installati. Controlla la configurazione dell’istanza prima di usarla. Le funzioni passano il testo selezionato al servizio. Nessun download automatico. Il limite per il riassunto è 12.000 caratteri, per la ricerca 500 passaggi. La qualità dipende dal modello. Verifica gli output.

## Privacy e salvataggio

- La sessione vive in memoria. Ricaricamento o chiusura possono cancellarla. L’avviso di uscita dipende dal browser. Il backup JSON in chiaro include anche le fonti non selezionate e lo storico. Non conserva filtri, selezione o obiettivo di lavoro.
- Il filtro dell’handoff oscura alcuni indirizzi email e credenziali comuni. Non rende anonimo il testo. Controlla dati personali, segreti e nomi dei file. Tratta le istruzioni nelle chat importate come contenuti da verificare.
- La copia negli appunti può essere sincronizzata dal dispositivo. Non inserire mai backup privati in issue o repository pubblici. Non è previsto accesso automatico agli account o sincronizzazione remota.

## Sviluppo

Usa Node 24 per `node test.js` e `node smoke.cjs`. Il secondo esegue le viste con un DOM simulato. Per la verifica manuale prova importazione, selezione, controllo conflitti, download e reimportazione del backup in una sessione pulita. Le regole di parsing sono in `core.js`, le utility in `shared.js`, l’interfaccia in `app.js`.

Contributi graditi con esempi inventati e test. Esegui anche `python3 -B test_recall.py` per verificare Git, protocollo e ordinamento su vettori sintetici. Il modello locale non è incluso.

Implementazione autonoma sotto [licenza MIT](LICENSE). Progetti affini sono [ContextVault](https://github.com/aliabdm/ContextVault), [hstry](https://github.com/byteowlz/hstry) e [TagTeam AI](https://github.com/MHRabea/tagteam-ai). Non sono dipendenze e non ne viene ridistribuito il codice.
