# Bacheca appelli: come si aggiorna

Fonte: https://sis.unimc.it/ListaAppelliOfferta.do (pubblica, senza accesso).
L'aggiornamento settimanale può cambiare SOLO `appelli.json`. Nessun altro file del sito.

1. Apri la fonte nel browser. I campi ricaricano la pagina: aspetta qualche secondo dopo ognuno.
   Nell'ordine: "Data Esame a" (`#inputTextDataA`) = 31/12 dell'anno prossimo rispetto alla fine
   dell'anno accademico in corso (per il 2026/27: 31/12/2027); Dipartimento (`#selectionFacolta`) =
   DSFBCT, valore 10026; Corso (`#selectionCds`) = [M29] Scienze della Formazione Primaria, valore 10362;
   poi "Avvia Ricerca" (`#btnRicerca`). Per i campi: imposta il valore e lancia l'evento `change`.
2. Esegui nella pagina dei risultati `leggi-pagina.js`, poi leggi il testo della pagina e copialo
   tale e quale (compresa la riga CONTROLLO) in un file fuori dal sito.
3. `python3 strumenti/appelli/costruisci-appelli.py FILE AAAA-MM-GG` con la data di oggi.
   Elenca aggiunte (+) e date tolte (-). Se si ferma con ERRORE, non si pubblica niente.
   Se dice NESSUNA NOVITA, il file e la scritta "Aggiornato al" restano come sono.
4. `git status --short` deve mostrare solo `appelli.json`: solo allora commit e push su main.

`materie.json` contiene l'elenco delle materie per anno. Una materia mai vista finisce in "Altro":
per spostarla nel suo anno va aggiunta lì (lo decide Lorenzo).
Se è solo un nome scritto male sul sito (doppione di una materia che c'è già), va in `unisci`
di `materie.json`: "nome sbagliato": "nome giusto".
