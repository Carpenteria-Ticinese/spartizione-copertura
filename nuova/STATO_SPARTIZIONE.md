# STATO_SPARTIZIONE

- 24.12.2026 — Ramo creato dal Direttore.
- 25.12.2026 11:26 — ORDINE 25.12 11:10 letto. Sessione cloud partita dal pezzo 1.
- 25.12.2026 — ORDINE 25.12 11:10 fatto. **Pezzi 1–5 finiti. FERMO.** Aspetto le 3 risposte di Umberto (`PER_UMBERTO_SPARTIZIONE.md`).
- Prossimo pezzo: mettere le risposte nelle regole, poi l'interfaccia con Umberto.
- Ultimo ritocco dopo i SÌ: controlistone sotto la punta (pochi cm), con la sua prova. Non ricontrollato da un altro.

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

## Scelte del motore
- Fra più soluzioni buone prende quella con **meno file**. Lo stacco dal colmo resta fra 3 e 5 cm.
- Il passo è al millimetro intero, uguale per tutta la falda. Solo nelle falde molto lunghe usa due passi vicini (es. 35,1 e 35,0).
- Se deve tagliare, usa il passo minimo: si butta il pezzo più piccolo. Taglio in alto, sull'ultima fila.
- Le giunte dei listoni cadono sempre su un controlistone: servono più barre che metri ÷ 5.
- Lunghezza della falda: dal filo dell'asse conica al centro del colmo, sul tetto. Anche gli sporti sul tetto.
- Prove: `node --test nuova/prove/*.prova.js`

- Displuvi: ogni tegola toccata dal displuvio conta intera. Legno e tegole di colmo dei displuvi NON sono contati: l'uscita ufficio lo dice e dà i metri.
- Non ancora calcolato: tetto con displuvi e frontoni insieme; casa che finisce prima del colmo.
- La regola m² × 3 + 10 % dà più metri del calcolo vero con Pada: nei 5 esempi dal 10 al 20 % in più.

## DA CONFERMARE (non inventato, segnato nei dati)
- Colmo: i 3 cm vanno al bordo alto dell'ultimo listone o alla testa della tegola?
- Colmo, numeri: la Pada sale 4,8 cm sopra il suo listone (42,3 − 35 − 2,5). Con 3 cm misurati al listone, la testa supera di 1,8 cm il fianco del listone di colmo.
- Chiodi: dove si giuntano due listoni ne basta 1 o ne servono 2? Oggi 1.
- Riserva di legno: oggi nessuna.
- Soglie degli avvisi: colonna sotto 6 cm, listoni sotto 10 cm, controlistoni sotto 6 cm.
- Displuvi: che legno si mette e quanto.
- Listoni e controlistoni larghi 5 cm (serve solo per i tagli obliqui).
- Nelskamp: modello e scheda. Nell'app di oggi non c'è.
- Larghezza vera del frontone e del doppio bordo; quando serve il doppio bordo.
- Riserva di tegole (oggi 0 %).
- Misure del rotolo di telo (messo 1,5 × 50 m) e dove va il freno vapore.
- Listone di colmo 5×6: quale lato si vede dall'alto.
- Coppi: posa sotto e sopra, il motore conta un solo strato.
- Prima fila a 35 cm per tegole diverse da Pada e Nelskamp.

## Fuori dal motore
Lamiera, ondulata, shingle, piode, ardesia: non sono tegole con questa posa. Restano nell'app di oggi.
