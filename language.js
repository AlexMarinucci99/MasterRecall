'use strict';
// Restrict translation to interface labels. Never rewrite notes, input values, identifiers or table cells.
const captions=new Map([
[
"Memoria dei progetti",
"Project memory"
],
[
"Decisioni e attività",
"Decisions and tasks"
],
[
"Passaggio di consegne",
"Handoff"
],
[
"Mappa delle conoscenze",
"Knowledge map"
],
[
"Cassaforte locale",
"Local vault"
],
[
"Esempi sintetici · La prima importazione o modifica sostituisce la demo.",
"Sample data · Your first import or edit replaces the demo."
],
[
"Modifiche da salvare · Usa Cassaforte per una copia cifrata.",
"Unsaved changes · Save an encrypted copy in Vault."
],
[
"Sessione in memoria · Nessun salvataggio automatico.",
"In-memory session · No autosave."
],
[
"↓ Backup JSON",
"↓ JSON backup"
],
[
"＋ Nota",
"＋ Note"
],
[
"Svuota",
"Clear"
],
[
"Progetti",
"Projects"
],
[
"Prepara handoff →",
"Prepare handoff →"
],
[
"Deseleziona tutto",
"Deselect all"
],
[
"Cerca anche concetti affini",
"Include related concepts"
],
[
"Punteggio per termini e sinonimi IT/EN",
"Terms and IT/EN synonyms"
],
[
"Tutte le parole",
"All words"
],
[
"Seleziona risultati",
"Select results"
],
[
"Mostra altre fonti",
"Show more sources"
],
[
"Nessun risultato. Puoi importare un file o aggiungere una nota.",
"No matches. Import a file or add a note."
],
[
"La selezione resta attiva anche cambiando filtro.",
"Selections are kept across filters."
],
[
"Componi il contesto",
"Compose context"
],
[
"Obiettivo per il prossimo agente",
"Goal for the next agent"
],
[
"Formato",
"Format"
],
[
"Decisioni, attività ed estratti",
"Decisions, tasks and excerpts"
],
[
"Passaggi pertinenti all’obiettivo",
"Relevant passages"
],
[
"Testo delle fonti",
"Source text"
],
[
"Limite di caratteri",
"Character limit"
],
[
"Oscura email e alcune chiavi",
"Mask email addresses and common keys"
],
[
"Filtro parziale. Controlla il testo prima di condividerlo. I limiti si applicano anche al testo delle fonti.",
"Partial filter. Review before sharing. Limits also apply to source text."
],
[
"Fonti in ordine di selezione",
"Sources in selection order"
],
[
"← Modifica selezione",
"← Edit selection"
],
[
"Anteprima Markdown",
"Markdown preview"
],
[
"Verifica la migrazione",
"Check migration coverage"
],
[
"↓ Scarica .md",
"↓ Download .md"
],
[
"Copia testo",
"Copy text"
],
[
"Connessioni",
"Connections"
],
[
"Rimuovi filtri",
"Clear filters"
],
[
"Seleziona un nodo per portarlo al centro. La vicinanza dipende da termini e concetti condivisi. Il grafico mostra al massimo otto collegamenti.",
"Select a node to center it. Up to eight links are based on shared terms and concepts."
],
[
"Fonte centrale",
"Central source"
],
[
"Apri la fonte",
"Open source"
],
[
"Nessuna fonte visibile.",
"No visible sources."
],
[
"Nessuna relazione trovata nel perimetro.",
"No related sources."
],
[
"Cronologia · ultime 20 fonti datate",
"Timeline · 20 latest dated sources"
],
[
"Nuova versione cifrata",
"New encrypted version"
],
[
"Include tutte le fonti, la selezione, il budget e l’obiettivo. Ogni salvataggio crea una versione indipendente. Conserva la frase in un posto sicuro. Se la perdi non è recuperabile.",
"Includes all sources, selection, budget and goal. Each save creates a separate version. Keep your passphrase safe. It cannot be recovered."
],
[
"Frase segreta",
"Passphrase"
],
[
"Ripeti la frase",
"Repeat passphrase"
],
[
"Salva nel browser",
"Save in browser"
],
[
"↓ File cifrato",
"↓ Encrypted file"
],
[
"Le versioni nel browser dipendono da profilo e indirizzo. Puoi perderle cancellando i dati del sito. Scarica anche una copia .mrv prima di cambiare dispositivo o account.",
"Browser versions are specific to your profile and site. Clearing site data can remove them. Download an .mrv backup before changing devices or accounts."
],
[
"Chiudi sessione e svuota la vista",
"Close and clear session"
],
[
"Ripristina una versione",
"Restore a version"
],
[
"Seleziona un salvataggio locale o scegli un file .mrv. Le versioni possono avere frasi diverse.",
"Choose a saved version or .mrv file. Versions can use different passphrases."
],
[
"Salvataggi locali",
"Local versions"
],
[
"Frase di questa versione",
"Version passphrase"
],
[
"Ripristina",
"Restore"
],
[
"Apri .mrv",
"Open .mrv"
],
[
"Elimina versione",
"Delete version"
],
[
"Importa fonti",
"Import sources"
],
[
"Progetto di destinazione",
"Destination project"
],
[
"Scegli file",
"Choose files"
],
[
"Nuova nota",
"New note"
],
[
"Modifica fonte",
"Edit source"
],
[
"Titolo",
"Title"
],
[
"Progetto",
"Project"
],
[
"Testo",
"Text"
],
[
"Salva nella sessione",
"Save in session"
],
[
"Conserva anche il testo precedente in un progetto Storico",
"Keep a copy of the previous text in History"
],
[
"Backup completo",
"Complete backup"
],
[
"Salva backup locale",
"Save local backup"
],
[
"Includi in handoff",
"Include in handoff"
],
[
"Escludi da handoff",
"Exclude from handoff"
],
[
"Modifica",
"Edit"
],
[
"Rimuovi",
"Remove"
],
[
"Usare MasterRecall",
"Using MasterRecall"
]
]);
function translateUI(parent){
  if(!en||!parent?.querySelectorAll)return;
  for(const el of parent.querySelectorAll('h1,h2,h3,button,label,th,small,summary,p,.note,.head p,#mode option')){
    if(el.closest('article,.relation,.selected,[data-project],[data-node],[data-date],#coverage,details.note')||
       el.matches('dialog h2')&&$('toggle')||el.matches('.two section:nth-child(2) h2')&&appName==='MasterRecall')continue;
    for(const node of el.childNodes){
      if(node.nodeType!==3)continue;
      const key=node.data.trim();
      if(captions.has(key))node.data=node.data.replace(key,captions.get(key));
    }
  }
}
