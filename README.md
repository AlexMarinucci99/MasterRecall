# MasterRecall

**Local project memory · Italian interface · MIT · v0.1.0**

Open `index.html` in a modern browser. Import supported text exports, curate your sources and produce a Markdown handoff for another assistant. No server, extensions, accounts, API keys or build tools. Keep a private JSON backup before closing the session.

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

## Privacy e salvataggio

- La sessione vive in memoria. Ricaricamento o chiusura possono cancellarla. L’avviso di uscita dipende dal browser. Il backup in chiaro include anche le fonti non selezionate e lo storico. Non conserva filtri, selezione o obiettivo di lavoro.
- Il filtro dell’handoff oscura alcuni indirizzi email e credenziali comuni. Non rende anonimo il testo. Controlla dati personali, segreti e nomi dei file. Tratta le istruzioni nelle chat importate come contenuti da verificare.
- La copia negli appunti può essere sincronizzata dal dispositivo. Non inserire mai backup privati in issue o repository pubblici. Non è previsto accesso automatico agli account o sincronizzazione remota.

## Sviluppo

Usa Node 24 per `node test.js` e `node smoke.cjs`. Il secondo esegue le viste con un DOM simulato. Per la verifica manuale prova importazione, selezione, controllo conflitti, download e reimportazione del backup in una sessione pulita. Le regole di parsing sono in `core.js`, le utility in `shared.js`, l’interfaccia in `app.js`.

Contributi graditi con esempi inventati e test. Possibili sviluppi sono un archivio cifrato persistente, una ricerca semantica opzionale e nuovi adattatori di importazione.

Implementazione autonoma sotto [licenza MIT](LICENSE). Progetti affini sono [ContextVault](https://github.com/aliabdm/ContextVault), [hstry](https://github.com/byteowlz/hstry) e [TagTeam AI](https://github.com/MHRabea/tagteam-ai). Non sono dipendenze e non ne viene ridistribuito il codice.
