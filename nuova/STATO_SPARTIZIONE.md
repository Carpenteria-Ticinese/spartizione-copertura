# STATO_SPARTIZIONE

- 24.12.2026 — Ramo creato dal Direttore.
- 25.12.2026 11:26 — ORDINE 25.12 11:10 letto. Sessione cloud partita dal pezzo 1.
- 25.12.2026 — ORDINE 25.12 11:10 fatto. Pezzi 1–5 finiti.
- 25.12.2026 — ORDINE 25.12 12:05 letto e scritto: stacco alla testa della tegola, frontoni e doppio bordo ZZ, larghezza che torna o no, pacchi ZZ. Riserva 3 % (Umberto, in chat). Controlli: SÌ copritetto; programmatore prima NO (prima fila più lunga della tegola), corretto, poi SÌ.
- ORDINE 25.12 12:05 fatto.
- 26.12.2026 — **ORDINE 25.12 13:00 letto e scritto**: prima fila per tegola (proposta con avviso), gioco 2 cm, legno dei displuvi. Nei 5 esempi la Pada non cambia, tranne le righe dei displuvi. Controlli: SÌ copritetto; programmatore prima NO (numero dei displuvi nei tetti storti), corretto, poi SÌ tutti e due.
- ORDINE 25.12 13:00 fatto.
- 30.12.2026 — **ORDINI 30.12 09:10 e 12:30 letti e scritti**: prima fila di questo tetto o della tegola (`cambiaPrimaFila`), tolta la regola generale, tre Nelskamp. Pada identica. Controlli: SÌ copritetto e SÌ programmatore.
- Ordini 30.12 09:10 e 12:30 fatti.
- 30.12.2026 — **ORDINI 30.12 13:10 e 13:15 letti e scritti**: colmo del fabbricante per le Nelskamp, misura del colmo modificabile (`cambiaMisuraColmo`, `misuraColmo` nel tetto). Pada e altre tegole identiche. Controlli: SÌ copritetto e SÌ programmatore. Dopo i SÌ, due ritocchi piccoli con le loro prove (testo «non c'è posto», misura sbagliata nella tegola = errore): non ricontrollati da un altro.
- Ordini 30.12 fatti tutti.
- 02.01.2027 — **ORDINE 31.12 09:25 letto.** A (motore) FATTA: displuvi e frontoni insieme, casa che finisce prima del colmo. SÌ copritetto e SÌ programmatore.
- B (bozza delle schermate) scritta: `bozza.html`, si rifà con `node nuova/crea_bozza.js`; sorgenti in `bozza/`, spiegazioni in `motore/spiega.js`. Prova nel browser: `node nuova/prove/bozza.schermo.js`, foto in `foto_bozza/`. Controllo separato: prima NO (colmo e sporti dell'esempio passavano in silenzio), corretto, poi SÌ. Dopo il SÌ un ritocco piccolo, provato nel browser ma non ricontrollato da un altro (avviso sporti finché non sono scritti tutti, tasto «Ho controllato»).
- **ORDINE 31.12 fatto. FERMO.** 129 prove verdi, 592 numeri a schermo uguali al motore. Umberto in chat: **misure in cm, 2 chiodi alla giunta, riserva di legno 3 %, pacchi da 8 listoni e da 6 controlistoni**: messi nel motore con le prove, SÌ del controllo separato. Riserva 3 % su **tutto** il legno, anche colmo e displuvi (Umberto: «in generale il 3 %»). Umberto prova la bozza con un tetto vero verso fine gennaio: fino ad allora niente da fare, niente controlli a orario. Aspetto le altre risposte in `PER_UMBERTO_SPARTIZIONE.md`. Riparto solo con «leggi gli ordini» o «continua».
- Per l'interfaccia: tasto «↩ Torna alla misura di base»; dire accanto al campo che la misura del colmo a mano è al millimetro (3 cm scritti a mano non sono uguali ai 3–5 di base); salvare anche le regole e i dati del tetto (oggi il calcolo si porta dietro solo la tegola: se cambia una regola e si ricalcola, i numeri cambiano); messaggi della prima fila in cm; dopo il cambio «per sempre» togliere la nota «da misurare».
- Resta aperto, non blocca: un vecchio `regole.json` con `primaFila` viene ignorato senza avviso; tetto vuoto dà un messaggio in inglese; alcune prove in più.
- Prossimo pezzo: l'interfaccia con Umberto.
- Ultimo ritocco dopo i SÌ: controlistone sotto la punta (pochi cm), con la sua prova. Poi SÌ copritetto e SÌ programmatore.

## Pezzi
| Pezzo | Stato |
|---|---|
| 1. Analisi app di oggi e dati | FATTO. Controllo separato: prima NO (regole mancanti), corretto, poi SÌ |
| 2. Motore tegole (`motore/tegole.js`) | FATTO. Controlli: prima NO (colonne strette, regole sbagliate accettate, 1 mm oltre il passo), corretto, poi SÌ copritetto e SÌ programmatore |
| 3. Motore quantità (`motore/quantita.js`) | FATTO. Controlli: prima NO (blocco con certi valori, controlistone doppio), corretto, poi SÌ carpentiere e SÌ programmatore |
| 4. Più falde e padiglione (`motore/tetto.js`, `motore/forma.js`) | FATTO. Controlli: prima NO (listoni scarsi sui displuvi, legno mancante non detto), corretto, poi SÌ copritetto e SÌ programmatore |
| 5. Pagina di prova (`prova.html`, si rifà con `node nuova/crea_prova.js`) | FATTO. SÌ copritetto e SÌ programmatore |

## Pezzo 1 — Perché i numeri di oggi sono sbagliati
App vera fatta girare con Pada, senza modificarla. Numeri visti sullo schermo.

1. **Superficie doppia.** Il campo si chiama «Larghezza falda» ma sotto c'è scritto «da gronda a gronda». Poi la usa per ogni falda. Casa larga 10 m, lunga 10 m, 58 %, 2 falde: dice 231,2 m² e 3316 tegole. Il tetto vero è 115,6 m²: conta il doppio. Barriera vapore e m² netti di isolante vengono moltiplicati per le falde una seconda volta.
2. **Tegole contate a m², non a file.** Fa superficie × 13,4 + 7 %. Falda 6,00 × 10,00 m: 861 tegole. Ma le sue stesse file e colonne fanno 17 × 46 = 782 (senza il 7 % ne conterebbe 804). I due numeri non si parlano.
3. **Prima fila sbagliata.** Mette il primo listone a 5,5 cm dalla gronda. Deve essere a 35 cm.
4. **Manca una fila.** Scrive 17 file ma 18 listoni. Ogni listone porta una fila di tegole.
5. **Colmo.** Toglie 5 cm fissi e lascia lì il resto. Falda 6,20 m: restano 6 cm in più (11 in tutto) e consiglia di spostare i primi listoni. Non prova a tagliare e non lo dice. Scrive anche «min 80–100 mm dal colmo», ma ne toglie 50.
6. **Una colonna in meno.** Falda lunga 10 m: scrive 46 tegole per fila. Con il suo stesso taglio (18,5 cm per lato) ne servono 47: 45 intere e 2 tagliate.
7. **Frontoni non calcolati.** Nessuna tegola tolta, nessun pacco. C'è solo una scorta fissa di 2–3 pezzi.
8. **Riserva 0 % ignorata.** Se scrivi 0 usa 7: stesse 861 tegole.
9. **Pendenza bassa: si blocca.** Con Pada al 30 % non calcola niente. Deve dare solo un avviso giallo.
10. **Barre = metri divisi per 5.** Non guarda dove cadono le giunte.
11. **Dati che non tornano fra loro** (pezzi al m² contro passo × larghezza): Alegra, Coppo del Borgo, Portoghese Possagno, Plano, Casta, Bellus, Roma 1.2, Coppo 50 Ticino. Sono segnati in `dati/tegole.json`.
12. **Pezzi per pacco sbagliati.** L'app dice 10 per quasi tutte le ZZ: sono 6 o 5.

## Scelte del motore
- Colmo del fabbricante e misura scritta a mano: al millimetro, senza il margine 3–5 cm. Per questo capita più spesso di tagliare l'ultima fila o di usare due passi vicini.
- Nei tetti ripidi il listone di colmo di Umberto è più largo della misura del fabbricante anche senza contare la tegola: l'ultimo listone scende fino al suo fianco.
- Misura al colmo a mano: 0 oppure 10–300 mm; 3 o 4 sono presi per centimetri scritti per sbaglio, errore.
- Prima fila: vince quella del tetto, poi quella della tegola, poi la proposta. Il risultato dice da dove viene. Fuori da 20–50 cm: errore.
- Ogni calcolo si porta dietro una copia della sua tegola: salvato, resta con la sua misura.
- Finkenberger, pendenza proprio sul confine: vale il passo più corto (40,4 % → 32 cm; la scheda darebbe 33,5).
- I displuvi si contano giusti solo se ci sono tutte le falde del tetto.
- Quanto la tegola sale sopra il listone è un dato della tegola. Se si cambia la prima fila a mano, cambia la sporgenza: fuori da 2–3 cm esce un avviso; se la tegola non arriva alla gronda, errore.
- Se con i frontoni la larghezza non torna, il conto usa la soluzione che copre tutto (mai scarso) e l'avviso dice di quanto allargare o stringere.
- La riserva vale solo per le tegole, non per frontoni e doppio bordo.
- Manca un dato della tegola (lunghezza, frontoni): errore chiaro. Le tegole senza lunghezza (Wierer, Possagno, coppi…) adesso non si calcolano.
- Fra più soluzioni buone prende quella con **meno file**. Lo stacco dal colmo resta fra 3 e 5 cm.
- Il passo è al millimetro intero, uguale per tutta la falda. Solo nelle falde molto lunghe usa due passi vicini (es. 35,1 e 35,0).
- Se deve tagliare, usa il passo minimo: si butta il pezzo più piccolo. Taglio in alto, sull'ultima fila.
- Le giunte dei listoni cadono sempre su un controlistone: servono più barre che metri ÷ 5.
- Lunghezza della falda: dal filo dell'asse conica al centro del colmo, sul tetto. Anche gli sporti sul tetto.
- Prove: `node --test nuova/prove/*.prova.js`
- Displuvi: ogni tegola toccata dal displuvio conta intera. Il legno dei displuvi sta su righe sue, con le sue viti nella nota. Le tegole di colmo NON sono contate: l'ufficio vede i metri.
- Displuvi e frontoni insieme: il frontone va solo sui lati dritti. Le tegole partono dal frontone e si tagliano sul displuvio, quindi la larghezza torna sempre e il doppio bordo non si usa.
- Casa che finisce prima del colmo: per lo sporto in alto (`sportoColmo`) o perché la falda in punta è più stretta dello sporto laterale.
- La regola m² × 3 + 10 % dà più metri del calcolo vero con Pada: nei 5 esempi dal 14 al 20 % in più.

## DA CONFERMARE (non inventato, segnato nei dati)
- Prima fila e testa delle tegole diverse da Pada: proposta = lunghezza − 2,5 − 4,8 cm. Da misurare sulla tegola vera.
- Gioco laterale: messo 2 cm in tutto per falda.
- Monteso e Plano: larghezze dei frontoni. Fama, Jura, Swiss TL: pezzi per pacco del doppio bordo.
- Soglie degli avvisi: colonna sotto 6 cm, listoni sotto 10 cm, controlistoni sotto 6 cm.
- Legno dei displuvi: messo un controlistone per falda + un listone 6×6 (regola `legnoDispluvi`), 10 cm in più a pezzo per i tagli obliqui.
- Listoni e controlistoni larghi 5 cm (serve solo per i tagli obliqui).
- Nelskamp: quanto la tegola sale sopra il listone (serve per il colmo); bordo del listone nella misura di F 14 e Finkenberger.
- Displuvi e frontoni insieme: doppio bordo mai usato su queste falde; in punta, se la fila è più stretta del frontone, si conta lo stesso un frontone intero.
- Nelskamp: pezzi per pacco di frontoni e doppio bordo; «Doppelkremper» = doppio bordo.
- Misure del rotolo di telo (messo 1,5 × 50 m) e dove va il freno vapore.
- Listone di colmo 5×6: quale lato si vede dall'alto.
- Coppi: posa sotto e sopra, il motore conta un solo strato.

## Fuori dal motore
Lamiera, ondulata, shingle, piode, ardesia: non sono tegole con questa posa. Restano nell'app di oggi.
