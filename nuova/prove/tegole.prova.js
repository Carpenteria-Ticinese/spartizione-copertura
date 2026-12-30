// Prove del motore tegole. Si lanciano con:  node --test nuova/prove/*.prova.js
// I conti delle falde d'esempio sono fatti a mano e scritti qui, non copiati dal motore.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { spartisciFalda, contaTegole, cambiaPrimaFila, cambiaMisuraColmo, lunghezzaDaPianta, leggiRegole } = require('../motore/tegole.js');
const tegole = require('../dati/tegole.json').tegole;
const regoleFile = require('../dati/regole.json');

const pada = tegole.find(t => t.id === 'zz-pada');
const R = leggiRegole(regoleFile); // le regole vere: stacco alla testa della tegola, riserva 3 %
// Le prove più vecchie misurano lo stacco al listone e non hanno riserva: la scelta esiste ancora.
const conListone = (modifiche = {}) => leggiRegole(regoleFile, { riferimentoColmo: 'listone', riservaTegole: 0, ...modifiche });
const RL = conListone();
const falda = (lunghezza, larghezza, piu = {}, regole = RL) =>
  spartisciFalda({ lunghezza, larghezza, pendenzaPerc: 58, frontoni: false, ...piu }, pada, regole);
const vicino = (a, b) => assert.ok(Math.abs(a - b) < 0.06, `atteso ${b}, uscito ${a}`);

// Tutti i casi: Pada (lunga 423, passo 345–355, larghezza 214), pendenza 58 %, regole vere.
// Mezzo listone di colmo 6×6 sulla falda: 30 × √(1 + 0,58²) = 34,7. Testa sopra il listone: 423 − 350 − 25 = 48.
// «Utile» = lunghezza − 350 − 34,7 − 48 − 30 = lunghezza − 462,7: dal primo all'ultimo listone, con 3 cm di stacco.
// Frontoni: sinistra 252 + destra 194 = 446. Doppio bordo 272. Gioco laterale 20.
// Riserva 3 % in su, poi pacchi da 6.
const CASI = [
  // Utile 5537,3 / 16 = 346,08 → 346 → 5536, stacco 31,3. Colonne 46,7 → 47, taglio 58. 17 × 47 = 799. Riserva 23,97 → 24. 823/6 → 138.
  { nome: 'falda 6,00 × 10,00 m', L: 6000, W: 10000, passo: 346, file: 17, taglio: 0, stacco: 31.3, colonne: 47, tagliaColonna: 58, tegole: 799, riserva: 24, pacchi: 138 },
  // Utile 5737,3. 16 × 355 = 5680 → stacco 87,3 no; 17 × 345 = 5865 → taglio 127,7. File 18.
  // 8560 − 446 = 8114; 38 × 214 = 8132 → 18 in più: dentro il gioco. 18 × 38 = 684. Riserva 20,52 → 21. 705/6 → 118.
  { nome: 'falda 6,20 × 8,56 m con frontoni: si taglia in alto', L: 6200, W: 8560, fr: true, passo: 345, file: 18, taglio: 127.7, stacco: 30, colonne: 40, tagliaColonna: 0, tegole: 684, riserva: 21, pacchi: 118 },
  // Utile 3537,3 / 10 = 353,7 → 353 → stacco 37,3. File 11 × 30 = 330. Riserva 9,9 → 10. 340/6 → 57.
  { nome: 'falda 4,00 × 6,42 m', L: 4000, W: 6420, passo: 353, file: 11, taglio: 0, stacco: 37.3, colonne: 30, tagliaColonna: 0, tegole: 330, riserva: 10, pacchi: 57 },
  // Utile 3567,3: 10 × 355 = 3550 → stacco 47,3: accettato. 6420 − 446 = 5974; 28 × 214 = 5992 → 18: gioco. 11 × 28 = 308. Riserva 9,24 → 10. 318/6 = 53.
  { nome: 'falda 4,03 × 6,42 m con frontoni: stacco 4,7 cm invece del taglio', L: 4030, W: 6420, fr: true, passo: 355, file: 11, taglio: 0, stacco: 47.3, colonne: 30, tagliaColonna: 0, tegole: 308, riserva: 10, pacchi: 53 },
  // Utile 7037,3 / 20 = 351,9 → 351 → 7020, stacco 47,3. 21 × 57 = 1197. Riserva 35,91 → 36. 1233/6 → 206.
  { nome: 'falda 7,50 × 12,00 m', L: 7500, W: 12000, passo: 351, file: 21, taglio: 0, stacco: 47.3, colonne: 57, tagliaColonna: 198, tegole: 1197, riserva: 36, pacchi: 206 },
  // Utile 1037,3: 3 × 345 = 1035, stacco 32,3. File 4 × 10 = 40. Riserva 1,2 → 2. 42/6 = 7.
  { nome: 'falda corta 1,50 × 2,14 m', L: 1500, W: 2140, passo: 345, file: 4, taglio: 0, stacco: 32.3, colonne: 10, tagliaColonna: 0, tegole: 40, riserva: 2, pacchi: 7 },
  // Utile 14537,3: 41 × 354 = 14514 → stacco 53,3, troppo: 23 passi da 355 e 18 da 354 → stacco 30,3. File 42.
  // 19990 − 446 = 19544: 91 tegole → avanzano 70, 92 → mancano 144. Con doppio bordo 19272: 90 → avanzano 12: torna.
  // 42 × 90 = 3780. Riserva 113,4 → 114. 3894/6 = 649. Doppi bordi 42 → 10,5 → 11 pacchi da 4.
  { nome: 'falda molto lunga 15,00 × 19,99 m: serve il doppio bordo', L: 15000, W: 19990, fr: true, passo: 354, file: 42, taglio: 0, stacco: 30.3, colonne: 93, tagliaColonna: 0, tegole: 3780, riserva: 114, pacchi: 649, doppi: 42, pacchiDoppi: 11 },
  // Utile 9537,3 / 27 = 353,2 → 353 → 9531, stacco 36,3. 28 × 45 = 1260. Riserva 37,8 → 38. 1298/6 → 217.
  { nome: 'falda 10,00 × 9,63 m', L: 10000, W: 9630, passo: 353, file: 28, taglio: 0, stacco: 36.3, colonne: 45, tagliaColonna: 0, tegole: 1260, riserva: 38, pacchi: 217 },
];

for (const c of CASI) test(c.nome, () => {
  const f = falda(c.L, c.W, { frontoni: !!c.fr }, R);
  assert.equal(f.passo, c.passo, 'passo');
  assert.equal(f.file, c.file, 'file');
  vicino(f.taglioUltimaFila, c.taglio);
  vicino(f.staccoColmo, c.stacco);
  assert.equal(f.colonne, c.colonne, 'colonne');
  vicino(f.taglioColonna, c.tagliaColonna);
  assert.equal(f.tegole, c.tegole, 'tegole');
  const conto = contaTegole([f], pada, R);
  assert.deepEqual(conto.tegole, { pezzi: c.tegole, riserva: c.riserva, totale: c.tegole + c.riserva, pacchi: c.pacchi });
  assert.equal(conto.frontoneSinistra.pezzi, c.fr ? c.file : 0, 'frontoni');
  assert.deepEqual(conto.doppioBordo, { pezzi: c.doppi ?? 0, pacchi: c.pacchiDoppi ?? 0 });
});

test('frontoni: la larghezza non torna → avviso con quanto allargare o stringere', () => {
  // 8700 − 446 = 8254: 39 tegole → mancano 92; 38 → avanzano 122.
  // Con doppio bordo 7982: 37 tegole → avanzano 64; 38 → mancano 150.
  // Allargare 9,2 (senza doppio bordo) oppure stringere 6,4 (con doppio bordo). Il conto tiene le 39: mai scarso.
  const f = falda(6000, 8700, { frontoni: true }, R);
  assert.equal(f.tegolePerFila, 39);
  assert.equal(f.doppioBordo, false);
  vicino(f.taglioColonna, 92);
  const testo = f.avvisi.find(a => a.codice === 'larghezzaNonTorna').testo;
  assert.match(testo, /allargare lo sporto laterale di 9,2 cm in tutto, i due lati insieme \(39 tegole per fila, senza doppio bordo\)/);
  assert.match(testo, /stringerlo di 6,4 cm \(37 tegole per fila, con doppio bordo\)/);
  assert.match(testo, /ultima scelta/i);
});

test('frontoni: gioco laterale cambiato, e bordo del gioco', () => {
  const torna = (W, gioco) => falda(6000, W, { frontoni: true }, leggiRegole(regoleFile, { giocoLaterale: gioco })).larghezzaTorna;
  // 446 + 40 × 214 = 9006.
  assert.equal(torna(9006, 0), true);
  assert.equal(torna(9026, 20), true);
  assert.equal(torna(8986, 20), true);
  assert.equal(torna(9027, 20), false);
  assert.equal(torna(9027, 21), true);
});

test('frontoni: se torna senza doppio bordo, il doppio bordo non si usa', () => {
  // Gioco largo 60: 446 + 272 + 36 × 214 = 8422 tornerebbe giusto col doppio bordo; senza, 37 tegole avanzano 58: basta.
  const f = falda(6000, 8422, { frontoni: true }, leggiRegole(regoleFile, { giocoLaterale: 60 }));
  assert.equal(f.doppioBordo, false);
  assert.equal(falda(6000, 8422, { frontoni: true }, R).doppioBordo, true); // gioco 20: 58 è troppo
});

test('tegola senza doppio bordo: non lo propone mai', () => {
  const campa = tegole.find(t => t.id === 'zz-campa');
  for (let W = 3000; W < 6000; W += 17) {
    const f = spartisciFalda({ lunghezza: 6000, larghezza: W, pendenzaPerc: 58, frontoni: true }, campa, R);
    assert.equal(f.doppioBordo, false);
    assert.doesNotMatch(JSON.stringify(f.avvisi), /con doppio bordo/);
  }
});

test('larghezze contro-calcolate a tentativi', () => {
  for (let W = 1500; W < 15000; W += 7) {
    const f = falda(6000, W, { frontoni: true }, R);
    const larga = f.tegolePerFila * 214 + 446 + (f.doppioBordo ? 272 : 0);
    let senza = false, con = false;
    for (let n = 1; n < 80; n++) {
      senza ||= Math.abs(W - 446 - n * 214) <= 20;
      con ||= Math.abs(W - 718 - n * 214) <= 20;
    }
    assert.equal(f.larghezzaTorna, senza || con, String(W));
    assert.equal(f.doppioBordo && f.larghezzaTorna, con && !senza, String(W));
    assert.ok(larga >= W - 20, String(W));
  }
});

test('prima fila troppo alta: errore, la tegola non arriva alla gronda', () => {
  // La testa della Pada sale sempre 48: sotto il listone ne restano 375. Con 420 o 450 non arriva al filo.
  for (const primaFila of [380, 420, 450]) {
    assert.throws(() => falda(6000, 5000, { primaFila }, R), /non arriva alla gronda/);
  }
});

test('prima fila cambiata a mano: la testa resta quella della tegola, cambia la sporgenza', () => {
  // Con 330: sporge 375 − 330 = 45. Utile 6000 − 330 − 34,7 − 48 − 30 = 5557,3 / 16 = 347,3 → 347 → 5552, stacco 35,3.
  const f = falda(6000, 5000, { primaFila: 330 }, R);
  assert.equal(f.passo, 347);
  vicino(f.staccoColmo, 35.3);
  vicino(f.sporgenza, 45);
  assert.match(f.avvisi.find(a => a.codice === 'sporgenza').testo, /4,5 cm.*fra 2 cm e 3 cm/);
  // Ai bordi (2 e 3 cm) nessun avviso; appena fuori sì.
  const ha = primaFila => falda(6000, 5000, { primaFila }, R).avvisi.some(a => a.codice === 'sporgenza');
  assert.deepEqual([344, 345, 355, 356].map(ha), [true, false, false, true]);
});

test('prima fila delle altre tegole: proposta, mai 35 cm in silenzio', () => {
  // Lunghezza − 25 − 48.
  const attese = { 'zz-arteso': 397, 'zz-campa': 367, 'zz-fama': 367, 'zz-vauban': 317, 'zz-casta': 307 };
  for (const [id, mm] of Object.entries(attese)) {
    const f = spartisciFalda({ lunghezza: 6000, larghezza: 5000, pendenzaPerc: 58, frontoni: false }, tegole.find(t => t.id === id), R);
    assert.equal(f.posizioniListoni[0], mm, id);
    assert.equal(f.originePrimaFila, 'proposta, da misurare', id);
    assert.match(f.avvisi.find(a => a.codice === 'primaFila').testo, /misura sulla tegola vera prima di tracciare/i);
  }
  // Arteso: utile 6000 − 397 − 34,7 − 48 − 30 = 5490,3 / 14 = 392,2 → 392 → 5488, stacco 32,3. 15 file.
  const f = spartisciFalda({ lunghezza: 6000, larghezza: 5000, pendenzaPerc: 58, frontoni: false }, tegole.find(t => t.id === 'zz-arteso'), R);
  assert.deepEqual([f.passo, f.file], [392, 15]);
  vicino(f.staccoColmo, 32.3);
  // Pada: 35 cm di Umberto, nessun avviso.
  const p = falda(6000, 5000, {}, R);
  assert.equal(p.posizioniListoni[0], 350);
  assert.equal(p.avvisi.length, 0);
  assert.deepEqual(tegole.filter(t => t.primaFila != null).map(t => [t.id, t.primaFila]), [['zz-pada', 350]]);
  assert.equal('primaFila' in regoleFile.regole, false); // nessuna misura che cambia tutte le tegole insieme
});

test('sporgenza e testa cambiate nelle regole', () => {
  const arteso = tegole.find(t => t.id === 'zz-arteso');
  const f = (m, primaFila) => spartisciFalda({ lunghezza: 6000, larghezza: 5000, pendenzaPerc: 58, frontoni: false, primaFila }, arteso, leggiRegole(regoleFile, m));
  assert.equal(f({ sporgenzaGronda: 30 }).posizioniListoni[0], 392);
  // Testa 60: prima fila 385; utile 6000 − 385 − 34,7 − 60 − 30 = 5490,3 / 14 → 392, stacco 32,3.
  const g = f({ testaSopraListone: 60 });
  assert.deepEqual([g.posizioniListoni[0], g.passo], [385, 392]);
  vicino(g.staccoColmo, 32.3);
  const avvisa = m => f(m, 385).avvisi.some(a => a.codice === 'sporgenza'); // sporge 37
  assert.equal(avvisa({}), true);
  assert.equal(avvisa({ sporgenzaMax: 40 }), false);
  assert.equal(avvisa({ sporgenzaMin: 38, sporgenzaMax: 50 }), true);
});

test('tegola senza lunghezza: errore, o avviso se la prima fila è scritta a mano', () => {
  const alegra = tegole.find(t => t.id === 'zz-alegra');
  const f = primaFila => spartisciFalda({ lunghezza: 6000, larghezza: 5000, pendenzaPerc: 58, frontoni: false, primaFila }, alegra, conListone());
  assert.throws(() => f(), /lunghezza della tegola/);
  assert.match(f(350).avvisi.find(a => a.codice === 'sporgenza').testo, /non è controllata/);
});

test('quanto sale la testa: dato della tegola, se manca 48', () => {
  const arteso = { ...tegole.find(t => t.id === 'zz-arteso'), testaSopraListone: 60 };
  const f = spartisciFalda({ lunghezza: 6000, larghezza: 5000, pendenzaPerc: 58, frontoni: false }, arteso, R);
  assert.equal(f.posizioniListoni[0], 385); // 470 − 25 − 60
  // Misura presa sulla tegola vera e scritta nei dati: niente avviso.
  const misurata = { ...arteso, primaFila: 390 };
  const g = spartisciFalda({ lunghezza: 6000, larghezza: 5000, pendenzaPerc: 58, frontoni: false }, misurata, R);
  assert.equal(g.posizioniListoni[0], 390);
  assert.ok(!g.avvisi.some(a => a.codice === 'primaFila'));
});

test('falda strettissima e scarti minimi: testi giusti', () => {
  assert.equal(falda(6000, 660.0001, { frontoni: true }, leggiRegole(regoleFile, { giocoLaterale: 0 })).larghezzaTorna, true);
  assert.throws(() => falda(6000, 446.0001, { frontoni: true }, R), /troppo stretta/);
  const testo = f => f.avvisi.find(a => a.codice === 'larghezzaNonTorna').testo;
  assert.match(testo(falda(6000, 9006.1, { frontoni: true }, leggiRegole(regoleFile, { giocoLaterale: 0 }))), /stringerlo di meno di 1 mm/);
  assert.match(testo(falda(6000, 500, { frontoni: true }, R)), /1 tegola per fila/);
});

test('dati mancanti: errore chiaro, non un numero', () => {
  assert.throws(() => spartisciFalda({ lunghezza: 6000, larghezza: 5000, pendenzaPerc: 58, frontoni: true }, { ...pada, largFrontoneDestra: null }, R), /frontone destro/);
  const con = (id, frontoni) => () => spartisciFalda({ lunghezza: 6000, larghezza: 5000, pendenzaPerc: 58, frontoni }, tegole.find(t => t.id === id), R);
  assert.throws(con('wierer-doppia-romana', false), /lunghezza della tegola/);
  assert.throws(con('zz-monteso', true), /larghezza del frontone/);
  assert.doesNotThrow(con('zz-monteso', false));
});

test('dati ZZ: larghezze e pacchi dell\'ordine del 25.12', () => {
  const attesi = { 'zz-pada': [252, 194, 272, 6], 'zz-campa': [230, 195, null, 6], 'zz-arteso': [230, 235, null, 5], 'zz-neva-nova': [240, 195, null, 6],
    'zz-fama': [240, 195, 260, 6], 'zz-jura': [230, 195, 260, 6], 'zz-swiss-tl': [230, 235, 255, 5], 'zz-monteso': [null, null, null, 5], 'zz-plano': [null, null, null, 5] };
  for (const [id, dati] of Object.entries(attesi)) {
    const t = tegole.find(x => x.id === id);
    assert.deepEqual([t.largFrontoneSinistra, t.largFrontoneDestra, t.largDoppioBordo, t.pzPacco], dati, id);
  }
  assert.ok(tegole.every(t => t.pzPacco !== 10)); // i «10 per pacco» dell'app vecchia erano sbagliati
});

test('pacchi dei frontoni: sinistra e destra si arrotondano da soli', () => {
  const c = contaTegole([falda(3980, 6420, { frontoni: true })], pada, RL); // 11 per lato, pacchi da 2
  assert.deepEqual(c.frontoneSinistra, { pezzi: 11, pacchi: 6 });
  assert.deepEqual(c.frontoneDestra, { pezzi: 11, pacchi: 6 });
});

test('i pacchi si arrotondano sul totale del tetto, non per falda', () => {
  // 308 + 308 = 616 tegole → 102,7 → 103 pacchi (per falda sarebbero 52 + 52 = 104). Frontoni 22 per lato → 11.
  const f = falda(3980, 6420, { frontoni: true });
  const c = contaTegole([f, f], pada, RL);
  assert.equal(c.tegole.pacchi, 103);
  assert.equal(c.frontoneSinistra.pacchi, 11);
});

test('ogni frontone toglie una tegola', () => {
  const senza = falda(6200, 8560), con = falda(6200, 8560, { frontoni: true });
  assert.equal(senza.tegole - con.tegole, con.frontoniSinistra + con.frontoniDestra);
  assert.equal(con.frontoniSinistra, con.file);
});

for (const [dove, regole] of [['listone', conListone()], ['tegola', R]]) test(`regole su tutte le lunghezze da 0,56 a 20 m, per ogni tegola (stacco: ${dove})`, () => {
  const buone = tegole.filter(x => x.passoMin && !x.colmoFabbricante && (dove === 'listone' || x.lunghezza)); // il colmo del fabbricante ha prove sue
  assert.ok(buone.length >= 8);
  for (const t of buone) for (let L = 560; L <= 20000; L += 7) {
    const f = spartisciFalda({ lunghezza: L, larghezza: 5000, pendenzaPerc: 58, frontoni: false, primaFila: dove === 'listone' ? 300 : undefined }, t, regole);
    const testa = dove === 'tegola' ? 48 : 0;
    // A mano 300 con «listone» (va bene anche per le tegole corte); se no quella della tegola o la proposta.
    const prima = dove === 'listone' ? 300 : t.id === 'zz-pada' ? 350 : t.lunghezza - 73;
    const qui = `${t.id} ${L}`;
    const p = f.posizioniListoni;
    assert.equal(p[0], prima, qui);
    assert.equal(p.length, f.file, qui);
    assert.ok(f.staccoColmo >= 30 - 1e-6 && f.staccoColmo <= 50 + 1e-6, `${qui} stacco ${f.staccoColmo}`);
    // Contro-calcolo a tentativi: esiste un numero di passi che ci sta senza taglio?
    const spazio = L - prima - testa - 30 * Math.sqrt(1 + 0.58 ** 2);
    let ciSta = spazio >= 30 && spazio <= 50;
    for (let n = 1; n < 140 && !ciSta; n++) ciSta = n * t.passoMin <= spazio - 30 && n * t.passoMax >= spazio - 50;
    assert.equal(f.taglioUltimaFila === 0, ciSta, `${qui}: taglio solo se necessario`);
    const interi = f.taglioUltimaFila ? p.slice(0, -1) : p;
    for (let i = 1; i < interi.length; i++) {
      const passo = interi[i] - interi[i - 1];
      assert.ok(passo >= t.passoMin && passo <= t.passoMax, `${qui}: passo ${passo}`);
    }
    if (f.taglioUltimaFila) assert.ok(f.taglioUltimaFila < t.passoMin, qui);
    // L'ultimo listone segnato e lo stacco devono chiudere la falda (segni al millimetro).
    assert.ok(Math.abs(p.at(-1) + f.staccoColmo + testa + 30 * Math.sqrt(1 + 0.58 ** 2) - L) <= 0.51, qui);
  }
});

test('le colonne coprono sempre tutta la larghezza, senza una colonna di troppo', () => {
  for (let W = 500; W < 20000; W += 13) {
    const f = falda(6000, W);
    assert.ok(f.colonne * 214 >= W && (f.colonne - 1) * 214 < W, String(W));
  }
});

test('riserva: a parte, in su, prima dei pacchi; 0 vuol dire 0', () => {
  const f = falda(6000, 10000); // 799 tegole
  assert.deepEqual(contaTegole([f], pada, conListone()).tegole, { pezzi: 799, riserva: 0, totale: 799, pacchi: 134 });
  // 5 %: 39,95 → 40. 839/6 = 139,8 → 140.
  assert.deepEqual(contaTegole([f], pada, conListone({ riservaTegole: 5 })).tegole, { pezzi: 799, riserva: 40, totale: 839, pacchi: 140 });
  assert.equal(regoleFile.regole.riservaTegole.valore, 3);
});

test('pendenza bassa: avviso giallo, ma il calcolo si fa', () => {
  const f = falda(6000, 10000, { pendenzaPerc: 30 });
  assert.ok(f.file > 0);
  const a = f.avvisi.find(x => x.codice === 'pendenza');
  assert.equal(a.livello, 'giallo');
  assert.match(a.testo, /30 %.*32,5 %/);
  assert.equal(falda(6000, 10000).avvisi.some(x => x.codice === 'pendenza'), false);
});

test('ventilazione sotto 5 cm: avviso; 5 cm giusti: niente', () => {
  assert.ok(falda(6000, 5000, {}, conListone({ ventilazione: 40 })).avvisi.some(a => a.codice === 'ventilazione'));
  assert.ok(!falda(6000, 5000, {}, conListone({ ventilazione: 50 })).avvisi.some(a => a.codice === 'ventilazione'));
});

test('ultima fila troppo stretta: avviso', () => {
  // Spazio 415,3: 1 passo max 355 → stacco 60 → taglio; ultimo listone a 385,3 dal primo − 345 = 40,3 dal penultimo.
  assert.ok(falda(800, 2140).avvisi.some(a => a.codice === 'ultimaFilaStretta'));
});

test('stacco misurato alla testa della tegola, se Umberto lo sceglie', () => {
  // La tegola 423 sporge 25: sotto il bordo del listone ne stanno 375, sopra 48. Spazio 5615,3 − 48 = 5567,3.
  // 16 passi: 5537,3/16 = 346,08 → 346 → 5536. Stacco 31,3 alla testa.
  const f = falda(6000, 5000, {}, conListone({ riferimentoColmo: 'tegola' }));
  assert.equal(f.passo, 346);
  vicino(f.staccoColmo, 31.3);
});

test('listone di colmo 5×6: mezzo listone più stretto', () => {
  // 25 × 1,1560 = 28,9. Spazio 5621,1 → (5621,1−30)/16 = 349,4 → 349 → stacco 37,1.
  vicino(falda(6000, 5000, {}, conListone({ listoneColmoLarghezza: 50 })).staccoColmo, 37.1);
});

test('casi impossibili: messaggio chiaro, niente numeri a caso', () => {
  assert.throws(() => falda(400, 5000), /troppo corta/);
  assert.throws(() => falda(NaN, 5000), /lunghezza/i);
  assert.throws(() => falda(6000, 0), /larghezza/i);
  assert.throws(() => falda(6000, 5000, { pendenzaPerc: 0 }), /pendenza/i);
  assert.throws(() => falda(6000, 300, { frontoni: true }), /frontoni/);
  assert.throws(() => falda(6000, 5000, { frontoni: undefined }), /frontoni/);
  assert.throws(() => spartisciFalda({ lunghezza: 6000, larghezza: 5000, pendenzaPerc: 58, frontoni: false }, { ...pada, passoMin: null }, R), /Pada.*passoMin/);
  assert.throws(() => conListone({ primafila: 300 }), /primafila/);
});

test('regola fuori dai limiti di Umberto: rifiutata', () => {
  assert.throws(() => conListone({ sporgenzaGronda: 60 }), /fra 20 e 30 mm/);
});

test('valori sbagliati nelle regole: errore, mai un numero falso', () => {
  const sbagliate = [{ primaFila: 350 }, { legnoDispluvi: 'niente' }, { sporgenzaMin: 40 }, { barraColmo: 2000, pezzoMinimo: 1200 }, { staccoColmo: '30' }, { staccoColmo: -20 },
    { staccoColmo: 60 }, { staccoColmoMax: 500 }, { staccoColmoMax: 30 }, { riservaTegole: -10 }, { riservaTegole: '5 %' },
    { ventilazione: 'sei' }, { riferimentoColmo: 'boh' }, { passoViti: 0 }, { strati: 'casa' }, { gomminiNumero: 150.5 }, { chiodiPerIncrocio: 1.5 },
    { pannelloLungo: 500 }, { barraControlistoni: 3000, pezzoMinimo: 2000 }, { toString: 1 }];
  for (const s of sbagliate) assert.throws(() => leggiRegole(regoleFile, s), Error, JSON.stringify(s));
  // Ogni regola non fissa deve avere un controllo.
  for (const [k, r] of Object.entries(regoleFile.regole)) assert.ok(r.fissa || r.limiti || r.scelte, k);
});

test('dati sbagliati nella tegola: errore', () => {
  for (const s of [{ largFrontoneSinistra: 'abc' }, { largFrontoneDestra: -50 }, { largDoppioBordo: '272' }, { primaFila: '350' }, { testaSopraListone: -5 }, { pendMinPerc: '32,5' }, { pzPacco: 6.5 }, { passoMin: 360 }]) {
    assert.throws(() => spartisciFalda({ lunghezza: 6000, larghezza: 5000, pendenzaPerc: 58, frontoni: true }, { ...pada, ...s }, R), Error, JSON.stringify(s));
  }
});

test('passo mai oltre il massimo, neanche per i decimali', () => {
  // Spazio = 405,0003: 1 passo da 355 → stacco 50,0003. Prima usciva passo 356.
  for (const L of [802, 1157, 1512, 1867]) {
    const f = falda(L, 5000, { pendenzaPerc: 120.6 });
    assert.ok(f.gruppiPassi.every(g => g.passo <= 355), String(L));
  }
  assert.ok(falda(lunghezzaDaPianta(1046, 44), 5000, { pendenzaPerc: 44 }).gruppiPassi.every(g => g.passo <= 355));
});

test('colonna quasi inesistente: avviso', () => {
  const codici = f => f.avvisi.map(a => a.codice);
  // 10060 = 47 × 214 + 2 → della colonna 48 restano 2 mm.
  assert.ok(codici(falda(6000, 10060)).includes('colonnaStretta'));
  assert.ok(!codici(falda(6000, 10000)).includes('colonnaStretta')); // restano 156 mm
});

test('taglio per pochi millimetri: lo dice', () => {
  // 8,00 m al 45 %: spazio 7617,1; 22 × 345 = 7590 → stacco 27,1 senza tagliare.
  const testo = f => f.avvisi.find(a => a.codice === 'ultimaFilaTagliata').testo;
  assert.match(testo(falda(8000, 5000, { pendenzaPerc: 45 })), /stacco a 2,7 cm/);
  // 1,50 m: con una fila in meno lo stacco è 50,3.
  assert.match(testo(falda(1500, 2140)), /fila in meno lo stacco è appena più di 5 cm/);
  assert.doesNotMatch(testo(falda(4000, 6420)), /Per poco/);
  // Taglio di 0,3 mm: 350 + 34,7 + 30 + 16 × 345 = 5934,7 → 5934,4.
  assert.match(testo(falda(5934.4, 5000)), /meno di 1 mm/);
  // Mai proporre uno stacco sotto zero.
  assert.doesNotMatch(testo(falda(7970, 5000, {}, conListone({ staccoColmo: 5, staccoColmoMax: 10 }))), /-/);
});

test('falda lunga con due passi: i gruppi dicono quanti', () => {
  // 16,00 m: spazio 15615,3, utile 15585,3. 44 passi: 354,2 → 354 × 44 = 15576 → stacco 39,3: un passo solo.
  assert.deepEqual(falda(16000, 5000).gruppiPassi, [{ passo: 354, quanti: 44 }]);
  // 15,85 m: utile 15435,3. 44 passi: 350,8 → 350 × 44 = 15400 → resto 35 → stacco 65: troppo. 35 passi da 351 + 9 da 350.
  const f = falda(15850, 5000);
  assert.deepEqual(f.gruppiPassi, [{ passo: 351, quanti: 35 }, { passo: 350, quanti: 9 }]);
  vicino(f.staccoColmo, 30.3);
});

test('soglie degli avvisi: 10 cm fra i listoni, 6 cm di colonna', () => {
  const ha = (f, c) => f.avvisi.some(a => a.codice === c);
  assert.ok(ha(falda(1500, 2140), 'ultimaFilaStretta')); // 50,3 mm
  assert.ok(!ha(falda(4000, 2140), 'ultimaFilaStretta')); // 3585,3 − 3450 = 135,3 mm
  assert.ok(ha(falda(6000, 47 * 214 + 50), 'colonnaStretta'));
  assert.ok(!ha(falda(6000, 47 * 214 + 70), 'colonnaStretta'));
});

test('i passi mostrati sono millimetri interi', () => {
  // 4,00 m: 10 passi da 345, ultimo 135,3 → 135.
  assert.deepEqual(falda(4000, 6420).gruppiPassi, [{ passo: 345, quanti: 10 }, { passo: 135, quanti: 1 }]);
});

test('prima fila cambiata nelle regole', () => {
  // Con 300: spazio 5665,3 → 5635,3/16 = 352,2 → 352 × 16 = 5632 → stacco 33,3.
  const f = falda(6000, 5000, { primaFila: 300 });
  assert.equal(f.posizioniListoni[0], 300);
  assert.equal(f.passo, 352);
  vicino(f.staccoColmo, 33.3);
});

test('una fila sola, superficie, pendenza al limite', () => {
  const f = falda(420, 2140); // spazio 35,3: ci sta solo la prima fila
  assert.equal(f.file, 1);
  assert.equal(f.passo, null);
  vicino(falda(6000, 10000).superficieMq, 60);
  assert.ok(!falda(6000, 5000, { pendenzaPerc: 32.5 }).avvisi.some(a => a.codice === 'pendenza'));
  assert.match(falda(6000, 5000, { pendenzaPerc: 32.46 }).avvisi.find(a => a.codice === 'pendenza').testo, /appena meno di 32,5 %/);
});

test('conto del tetto: frontoni uguali per tutte le falde; pacco mancante detto chiaro', () => {
  assert.throws(() => contaTegole([falda(6000, 5000), falda(6000, 5000, { frontoni: true })], pada, R), /tutto il tetto/);
  assert.throws(() => contaTegole([], pada, R), /falda/);
  const senzaPacco = { ...pada, pzPaccoFrontone: null };
  const c = contaTegole([spartisciFalda({ lunghezza: 6000, larghezza: 5000, pendenzaPerc: 58, frontoni: true }, senzaPacco, R)], senzaPacco, R);
  assert.ok(c.tegole.pacchi > 0);
  assert.equal(c.frontoneSinistra.pacchi, null);
  assert.match(c.frontoneSinistra.manca, /frontone/);
});

test('dalla pianta alla falda: 3 in piano al 75 % fanno 3,75', () => {
  vicino(lunghezzaDaPianta(3000, 75), 3750); // triangolo 3-4-5
  assert.throws(() => lunghezzaDaPianta(3000, -75), /pendenza/);
});

test('nessun grado visibile in dati e messaggi', () => {
  assert.doesNotMatch(JSON.stringify([tegole, regoleFile]), /°|gradi/i);
  const tutti = [falda(800, 2140, { pendenzaPerc: 10 }), falda(6000, 10000, { frontoni: true })].flatMap(f => f.avvisi);
  assert.doesNotMatch(JSON.stringify(tutti), /°|gradi/i);
});

test("l'app di oggi non è cambiata", () => {
  const radice = path.join(__dirname, '..', '..');
  const diff = execFileSync('git', ['diff', '--name-only', 'origin/main', '--', '.', ':!nuova'], { cwd: radice, encoding: 'utf8' });
  assert.equal(diff, '');
});

test('prima fila: vince quella del tetto, poi quella della tegola, poi la proposta', () => {
  const arteso = tegole.find(t => t.id === 'zz-arteso');
  const f = (t, primaFila) => spartisciFalda({ lunghezza: 6000, larghezza: 5000, pendenzaPerc: 58, frontoni: false, primaFila }, t, R);
  const chi = x => [x.posizioniListoni[0], x.originePrimaFila];
  assert.deepEqual(chi(f(pada, 355)), [355, 'di questo tetto']);
  assert.deepEqual(chi(f(pada)), [350, 'della tegola']);
  assert.deepEqual(chi(f(arteso, 390)), [390, 'di questo tetto']);
  assert.deepEqual(chi(f(arteso)), [397, 'proposta, da misurare']);
  assert.deepEqual(chi(f({ ...arteso, primaFila: 395 }, null)), [395, 'della tegola']);
  // Fuori da 20–50 cm (per esempio 35 scritto in centimetri), o non un numero: errore.
  for (const x of [35, 199, 501, '350', -350, NaN, 0]) assert.throws(() => f(pada, x), /prima fila/i, String(x));
  for (const x of [35, 501]) assert.throws(() => f({ ...pada, primaFila: x }), /prima fila/i, String(x));
});

test('prima fila «per sempre»: cambia una tegola sola, senza toccare i dati di partenza', () => {
  const file = require('../dati/tegole.json');
  const prima = JSON.stringify(file);
  const nuovo = cambiaPrimaFila(file, 'zz-campa', 360, R);
  assert.equal(JSON.stringify(file), prima);
  const diverse = nuovo.tegole.filter((t, i) => JSON.stringify(t) !== JSON.stringify(file.tegole[i]));
  assert.deepEqual(diverse, [{ ...file.tegole.find(t => t.id === 'zz-campa'), primaFila: 360 }]);
  assert.equal(cambiaPrimaFila(nuovo, 'zz-campa', null, R).tegole.find(t => t.id === 'zz-campa').primaFila, null); // torna alla proposta
  assert.throws(() => cambiaPrimaFila(file, 'campa', 360, R), /campa/);
  for (const x of [36, '360', undefined]) assert.throws(() => cambiaPrimaFila(file, 'zz-campa', x, R), /prima fila/i);
  assert.throws(() => cambiaPrimaFila(file, 'zz-campa', 400, R), /non arriva alla gronda/); // 440 − 48 = 392
});

// ---- Nelskamp (SCHEDA_NELSKAMP.md) ----
const nelskamp = id => tegole.find(t => t.id === `nelskamp-${id}`);
const faldaN = (id, lunghezza, larghezza, pendenzaPerc, frontoni = false) => spartisciFalda({ lunghezza, larghezza, pendenzaPerc, frontoni }, nelskamp(id), R);

test('Nelskamp: dati della scheda', () => {
  const campi = ['lunghezza', 'passoMin', 'passoMax', 'largCop', 'pzPacco', 'pendMinPerc', 'largFrontoneSinistra', 'largFrontoneDestra', 'largDoppioBordo'];
  assert.deepEqual(campi.map(c => nelskamp('f14')[c]), [423, 332, 345, 200, 36, 40.4, 217, 148, 275]);
  assert.deepEqual(campi.map(c => nelskamp('h10')[c]), [488, 369, 399, 249, 30, 40.4, 278, 201, 321]);
  assert.deepEqual(campi.map(c => nelskamp('finkenberger')[c]), [420, 314, 345, 300, 34, 40.4, 310, 270, 340]);
  for (const id of ['f14', 'h10', 'finkenberger']) {
    const t = nelskamp(id);
    assert.deepEqual([t.primaFila, t.testaSopraListone, t.pzPaccoFrontone, t.pzPaccoDoppioBordo], [null, null, null, null], id);
    assert.match(t.daConfermare.join(' '), /Pezzi per pacco di frontoni e doppio bordo/);
    assert.doesNotMatch(t.daConfermare.join(' '), /bordo esterno|bordo fuori|interno/i); // confermato da Umberto
  }
  assert.equal(tegole.filter(t => t.marca === 'Nelskamp').length, 3);
});

// Colmo del fabbricante: distanza dal centro del colmo al bordo alto dell'ultimo listone. Niente gioco: al millimetro.
const passi = f => f.gruppiPassi.map(g => `${g.quanti}×${g.passo}`).join(' ');

test('Nelskamp, colmo del fabbricante secondo la pendenza', () => {
  const colmo = (id, p) => faldaN(id, 6000, 6000, p).colmo.fabbricante;
  for (const id of ['f14', 'finkenberger']) {
    assert.deepEqual([30, 57.7, 57.74, 57.8, 100, 100.1, 150].map(p => colmo(id, p)), [40, 40, 40, 35, 35, 30, 30], id);
  }
  const punti = [[46.6, 65], [57.7, 60], [70, 55], [83.9, 50], [100, 45], [119.2, 40], [142.8, 35]];
  for (const [p, mm] of punti) vicino(colmo('h10', p), mm);
  assert.equal(colmo('h10', 30), 65); // fuori: il valore più vicino
  assert.equal(colmo('h10', 200), 35);
  vicino(colmo('h10', 50), 63.5); // 65 − 5 × 3,4/11,1
  vicino(colmo('h10', 109.6), 42.5); // a metà fra 100 e 119,2
  // Le altre tegole non hanno misura del fabbricante: resta la regola di Umberto.
  assert.deepEqual(tegole.filter(t => t.colmoFabbricante).map(t => t.id), ['nelskamp-f14', 'nelskamp-h10', 'nelskamp-finkenberger']);
  assert.equal(falda(6000, 5000, {}, R).colmo.fabbricante, null);
});

test('Nelskamp F 14: 5,85 × 8,37 m, 50 %, con frontoni', () => {
  // Prima fila 423 − 73 = 350. Colmo 40 dal centro. Utile 5850 − 350 − 40 = 5460. 16 passi: 341,25 → 4 da 342 e 12 da 341. File 17.
  // Larghezza 8370 − 365 = 8005 = 40 × 200 + 5: torna. 17 × 40 = 680; riserva 20,4 → 21; 701/36 → 20 pacchi.
  const f = faldaN('f14', 5850, 8370, 50, true);
  assert.deepEqual([f.posizioniListoni[0], passi(f), f.file, f.tegolePerFila, f.doppioBordo], [350, '4×342 12×341', 17, 40, false]);
  assert.equal(f.posizioniListoni.at(-1), 5810);
  vicino(f.colmo.distanza, 40);
  assert.equal(f.staccoColmo, null);
  // Mezzo listone di colmo 30 × 1,1180 = 33,5 → posto 6,5 mm. Non si sa quanto sale la tegola: si chiede di misurare.
  vicino(f.colmo.posto, 6.5);
  assert.match(f.avvisi.find(a => a.codice === 'colmoPosto').testo, /misura quanto la tegola sale sopra il listone: qui c'è posto per 0,[67] cm/i);
  const c = contaTegole([f], nelskamp('f14'), R);
  assert.deepEqual(c.tegole, { pezzi: 680, riserva: 21, totale: 701, pacchi: 20 });
  assert.match(c.frontoneSinistra.manca, /pezzi per pacco \(frontone\)/);
  assert.ok(f.avvisi.some(a => a.codice === 'primaFila')); // 350 come la Pada, ma qui è una proposta
});

test('Nelskamp F 14: ultima fila tagliata', () => {
  // 6,00 m al 60 %: colmo 35. Utile 5615. 16 × 345 = 5520 non arriva, 17 × 332 = 5644 non ci sta: taglio 29. File 18.
  const f = faldaN('f14', 6000, 6000, 60);
  assert.deepEqual([f.passo, f.file], [332, 18]);
  vicino(f.taglioUltimaFila, 29);
  assert.equal(f.posizioniListoni.at(-1), 5965);
});

test('colmo: la testa batte contro il listone di Umberto → ultimo listone più basso del minimo', () => {
  const f14 = { ...nelskamp('f14'), testaSopraListone: 30, primaFila: 350 };
  const f = (t, p, r = R) => spartisciFalda({ lunghezza: 5850, larghezza: 6000, pendenzaPerc: p, frontoni: false }, t, r);
  // Al 50 %: posto 6,5 mm, la tegola sale 30 → abbassare 23,5. Distanza 33,54 + 30 = 63,5.
  // Utile 5436,46: 16 passi → 339 e resto 12 → 12 da 340, 4 da 339; avanza mezzo millimetro.
  const g = f(f14, 50);
  vicino(g.colmo.abbassato, 23.5);
  assert.equal(passi(g), '12×340 4×339');
  assert.ok(g.colmo.distanza >= 63.54 && g.colmo.distanza < 64.55);
  assert.match(g.avvisi.find(a => a.codice === 'colmoAbbassato').testo, /2,4 cm.*listone di colmo/);
  assert.ok(!g.avvisi.some(a => a.codice === 'colmoPosto'));
  // Listone da 5 cm: mezzo 27,95 → abbassare 17,95.
  vicino(f(f14, 50, leggiRegole(regoleFile, { listoneColmoLarghezza: 50 })).colmo.abbassato, 17.95);
  // La tegola sale 6: ci sta, non si tocca niente e nessun avviso.
  const h = f({ ...f14, testaSopraListone: 6 }, 50);
  assert.equal(h.colmo.abbassato, 0);
  assert.ok(!h.avvisi.some(a => a.codice.startsWith('colmo')));
});

test('colmo: tetto ripido, il listone di Umberto è più largo della misura del fabbricante', () => {
  // F 14 al 100 %: fabbricante 35, mezzo listone 30 × 1,4142 = 42,4. L'ultimo listone finirebbe dentro: si abbassa di 7,4.
  const f = faldaN('f14', 5850, 6000, 100);
  vicino(f.colmo.abbassato, 7.4);
  vicino(f.colmo.posto, 0);
  assert.ok(f.colmo.distanza >= 42.42);
  const testo = f.avvisi.filter(a => a.codice.startsWith('colmo')).map(a => a.testo).join(' ');
  assert.match(testo, /0,7 cm/);
  assert.match(testo, /misura quanto la tegola sale/i);
  assert.doesNotMatch(testo, /-/);
});

test('Nelskamp H 10: 7,00 × 8,27 m, 50 %, serve il doppio bordo', () => {
  // Prima fila 488 − 73 = 415. Colmo 63,47. Utile 6521,5: 17 passi → 383 e resto 10,5 → 10 da 384, 7 da 383. File 18.
  // 8270 − 479 = 7791: 31 × 249 avanzano 72. Col doppio bordo 7470 = 30 × 249 giusti. 18 × 30 = 540; riserva 17; 557/30 → 19.
  const f = faldaN('h10', 7000, 8270, 50, true);
  assert.deepEqual([f.posizioniListoni[0], passi(f), f.file, f.tegolePerFila, f.doppioBordo], [415, '10×384 7×383', 18, 30, true]);
  vicino(f.colmo.posto, 29.9); // 63,47 − 33,54
  const c = contaTegole([f], nelskamp('h10'), R);
  assert.equal(c.tegole.pacchi, 19);
  assert.deepEqual([c.doppioBordo.pezzi, c.doppioBordo.pacchi], [18, null]);
});

test('Nelskamp Finkenberger: il passo massimo dipende dalla pendenza', () => {
  // Sul confine fra due fasce vale il passo più corto.
  const massimo = p => faldaN('finkenberger', 5060, 6000, p).passoMax;
  assert.deepEqual([30, 40.3, 40.4, 40.44, 40.5, 50, 57.7, 57.74, 57.8, 80].map(massimo), [320, 320, 320, 320, 335, 335, 335, 335, 345, 345]);
  // Prima fila 347. 4,82 m al 50 %: utile 4820 − 347 − 40 = 4433; con 335 servono 14 passi: 9 da 317, 5 da 316. 15 file.
  let f = faldaN('finkenberger', 4820, 6000, 50);
  assert.deepEqual([passi(f), f.file, f.tegole], ['9×317 5×316', 15, 300]);
  // Al 60 %: colmo 35, utile 4438; con 345 bastano 13 passi: 5 da 342, 8 da 341. 14 file.
  f = faldaN('finkenberger', 4820, 6000, 60);
  assert.deepEqual([passi(f), f.file], ['5×342 8×341', 14]);
  // 5,06 m al 40 %: utile 4673; 14 × 320 = 4480 non arriva, 15 × 314 = 4710 non ci sta: taglio 37. 16 file, e avviso pendenza.
  f = faldaN('finkenberger', 5060, 6000, 40);
  assert.deepEqual([f.passo, f.file], [314, 16]);
  vicino(f.taglioUltimaFila, 37);
  assert.match(f.avvisi.find(a => a.codice === 'pendenza').testo, /40 %.*40,4 %/);
  // Al 50 % la stessa falda torna: 11 da 334, 3 da 333.
  f = faldaN('finkenberger', 5060, 6000, 50);
  assert.deepEqual([passi(f), f.file, f.taglioUltimaFila], ['11×334 3×333', 15, 0]);
});

test('Nelskamp: regole su tutte le lunghezze e pendenze', () => {
  for (const id of ['f14', 'h10', 'finkenberger']) for (const sale of [null, 0, 20, 55]) for (const p of [35, 50, 57.7, 80, 110, 160]) {
    const t = { ...nelskamp(id), testaSopraListone: sale, primaFila: nelskamp(id).lunghezza - 80 };
    for (let L = 1000; L < 14000; L += 37) {
      const f = spartisciFalda({ lunghezza: L, larghezza: 5000, pendenzaPerc: p, frontoni: false }, t, R);
      const qui = `${id} ${sale} ${p} ${L}`;
      const mezzo = 30 * Math.sqrt(1 + (p / 100) ** 2);
      const serve = Math.max(f.colmo.fabbricante, mezzo + (sale ?? 0));
      const ultimo = L - f.posizioniListoni.at(-1);
      assert.ok(Math.abs(ultimo - f.colmo.distanza) <= 0.51, qui);
      assert.ok(f.colmo.distanza >= serve - 1e-6 && f.colmo.distanza <= serve + 1.01, `${qui} ${f.colmo.distanza} ${serve}`);
      let ciSta = false;
      const spazio = L - t.primaFila - serve;
      for (let n = 1; n < 60 && !ciSta; n++) ciSta = n * t.passoMin <= spazio && n * f.passoMax >= spazio - 1;
      assert.equal(f.taglioUltimaFila === 0, ciSta, qui);
      const g = f.taglioUltimaFila ? f.gruppiPassi.slice(0, -1) : f.gruppiPassi;
      assert.ok(g.every(x => x.passo >= t.passoMin && x.passo <= f.passoMax), qui);
    }
  }
});

test('misura del colmo scritta male: errore', () => {
  const con = colmoFabbricante => () => spartisciFalda({ lunghezza: 5000, larghezza: 6000, pendenzaPerc: 50, frontoni: false }, { ...nelskamp('f14'), colmoFabbricante }, R);
  for (const x of ['40', {}, { modo: 'boh', punti: [{ pendenza: 50, mm: 40 }] }, { modo: 'retta', punti: [] }, { modo: 'retta', punti: [{ pendenza: 60, mm: 40 }, { pendenza: 50, mm: 35 }] },
    { modo: 'fasce', punti: [{ pendenza: 50, mm: '40' }], oltre: 30 }, { modo: 'fasce', punti: [{ pendenza: 50, mm: 40 }] }, { modo: 'fasce', punti: [null], oltre: 30 }, { modo: 'fasce', punti: [{ pendenza: 50, mm: -4 }], oltre: 30 }]) {
    assert.throws(con(x), /colmoFabbricante/, JSON.stringify(x));
  }
});

test('fasce di passo scritte male: errore', () => {
  const con = fasce => () => spartisciFalda({ lunghezza: 5000, larghezza: 6000, pendenzaPerc: 50, frontoni: false }, { ...nelskamp('finkenberger'), passoMaxPendenza: fasce }, R);
  for (const x of ['no', [], [{ finoA: 40, passoMax: 300 }], [{ finoA: 40, passoMax: 350 }], [{ finoA: '40', passoMax: 320 }],
    [{ finoA: 57, passoMax: 335 }, { finoA: 40, passoMax: 320 }], [{ finoA: 40, passoMax: 335 }, { finoA: 57, passoMax: 320 }], [null]]) {
    assert.throws(con(x), /passoMaxPendenza/, JSON.stringify(x));
  }
});

// ---- Misura del colmo scritta a mano ----
test('colmo a mano, Pada: vince la misura scritta, al millimetro', () => {
  // 6,00 m al 58 %: utile = 6000 − 350 − 34,7 − 48 − misura = 5567,3 − misura. 16 passi.
  const f = (misuraColmo, L = 6000, t = pada) => spartisciFalda({ lunghezza: L, larghezza: 5000, pendenzaPerc: 58, frontoni: false, misuraColmo }, t, R);
  const avviso = x => x.avvisi.find(a => a.codice === 'colmoMisura')?.testo;
  // 4 cm: 5527,3 → 345 e resto 7,3 → 7 da 346, 9 da 345. Stacco 40,3.
  let x = f(40);
  assert.equal(passi(x), '7×346 9×345');
  vicino(x.staccoColmo, 40.3);
  assert.equal(x.colmo.origine, 'di questo tetto');
  assert.equal(avviso(x), undefined);
  // 6 cm su 6,05 m: 5557,3 → 5 da 348, 11 da 347. Passa i 5 cm: solo avviso.
  x = f(60, 6050);
  assert.equal(passi(x), '5×348 11×347');
  vicino(x.staccoColmo, 60.3);
  assert.match(avviso(x), /6 cm.*più di 5 cm/);
  // 0: la testa tocca il listone di colmo. Solo avviso, il calcolo va avanti: 15 da 348, 1 da 347.
  x = f(0);
  assert.equal(passi(x), '15×348 1×347');
  assert.match(avviso(x), /tocca il listone di colmo/);
  // Per sempre su quella tegola: «tua». Quella del tetto vince ancora.
  const mia = { ...pada, misuraColmo: 40 };
  assert.deepEqual([f(undefined, 6000, mia).colmo.origine, passi(f(undefined, 6000, mia))], ['tua', '7×346 9×345']);
  assert.equal(f(30, 6000, mia).colmo.origine, 'di questo tetto');
  // Non toccata: base, come prima.
  assert.equal(f().colmo.origine, 'tua, di base');
  assert.deepEqual([passi(f()), passi(f(null))], ['16×346', '16×346']);
});

test('colmo a mano, Nelskamp F 14: dal centro del colmo, senza abbassare', () => {
  const f = (misuraColmo, t = {}) => spartisciFalda({ lunghezza: 5850, larghezza: 6000, pendenzaPerc: 50, frontoni: false, misuraColmo }, { ...nelskamp('f14'), ...t }, R);
  const testi = x => x.avvisi.filter(a => a.codice.startsWith('colmo')).map(a => a.testo).join(' ');
  assert.equal(f().colmo.origine, 'del fabbricante');
  // 5 cm: utile 5450 → 10 da 341, 6 da 340. Posto 50 − 33,5 = 16,5.
  let x = f(50);
  assert.equal(passi(x), '10×341 6×340');
  assert.equal(x.colmo.origine, 'di questo tetto');
  vicino(x.colmo.posto, 16.5);
  assert.match(testi(x), /posto per 1,6 cm/);
  // 2 cm: il listone finisce dentro quello di colmo (mezzo = 33,5). Avviso, ma la misura resta: 8 da 343, 8 da 342.
  x = f(20);
  assert.equal(passi(x), '8×343 8×342');
  assert.equal(x.colmo.abbassato, 0);
  assert.match(testi(x), /ultimo listone finisce dentro il listone di colmo/);
  assert.doesNotMatch(testi(x), /-|posto per/);
  // Si sa che sale 30: con 5 cm la testa tocca (33,5 + 30 = 63,5). Avviso, niente abbassamento.
  x = f(50, { testaSopraListone: 30, primaFila: 350 });
  assert.equal(passi(x), '10×341 6×340');
  assert.match(testi(x), /testa della tegola tocca il listone di colmo/);
  // Con 12 cm lo stacco è 120 − 63,5 = 56,5: più di 5.
  assert.match(testi(f(120, { testaSopraListone: 30, primaFila: 350 })), /5,6 cm.*più di 5 cm/);
  assert.equal(testi(f(100, { testaSopraListone: 30, primaFila: 350 })), ''); // 36,5: va bene
});

test('colmo a mano: valori sbagliati, errore', () => {
  // 3 e 4 sono centimetri scritti al posto dei millimetri.
  for (const x of [3, 4, 9.9, 301, -5, '40', NaN]) {
    assert.throws(() => falda(6000, 5000, { misuraColmo: x }, R), /misura al colmo/i, String(x));
    assert.throws(() => spartisciFalda({ lunghezza: 6000, larghezza: 5000, pendenzaPerc: 58, frontoni: false }, { ...pada, misuraColmo: x }, R), /misura al colmo/i, String(x));
    assert.throws(() => cambiaMisuraColmo(require('../dati/tegole.json'), 'zz-pada', x, R), /misura al colmo/i, String(x));
  }
  assert.ok(falda(6000, 5000, { misuraColmo: 10 }, R).file > 0);
  assert.ok(falda(6000, 5000, { misuraColmo: 300 }, R).file > 0);
});

test('colmo «per sempre»: una tegola sola, e si torna alla base', () => {
  const file = require('../dati/tegole.json');
  const prima = JSON.stringify(file);
  const nuovo = cambiaMisuraColmo(file, 'nelskamp-h10', 70, R);
  assert.equal(JSON.stringify(file), prima);
  assert.deepEqual(nuovo.tegole.filter((t, i) => JSON.stringify(t) !== JSON.stringify(file.tegole[i])), [{ ...nelskamp('h10'), misuraColmo: 70 }]);
  assert.equal(JSON.stringify(cambiaMisuraColmo(nuovo, 'nelskamp-h10', null, R)), prima); // ↩ Torna alla misura di base
  assert.throws(() => cambiaMisuraColmo(file, 'h10', 70, R), /h10/);
  assert.throws(() => cambiaMisuraColmo(file, 'nelskamp-h10', undefined, R), /misura al colmo/i);
});

test('colmo misurato al listone (regola vecchia): la testa che sale di più tocca', () => {
  // Con «listone» la Pada sale 48: a 30 tocca, a 60 no.
  const testo = m => falda(6000, 5000, { misuraColmo: m }).avvisi.find(a => a.codice === 'colmoMisura')?.testo;
  assert.match(testo(30), /tocca/);
  assert.equal(testo(60), undefined);
});

test('colmo senza posto: l\'avviso dice cosa fare', () => {
  // F 14 al 58 %: colmo 35, mezzo listone 34,7: posto 0,3 mm.
  const testo = faldaN('f14', 6000, 6000, 58).avvisi.find(a => a.codice === 'colmoPosto').testo;
  assert.match(testo, /misura quanto la tegola sale sopra il listone: qui non c'è posto, l'ultimo listone va abbassato di quanto sale/i);
});

test('misura al colmo sbagliata nella tegola: errore anche se il tetto ha la sua', () => {
  assert.throws(() => spartisciFalda({ lunghezza: 6000, larghezza: 5000, pendenzaPerc: 58, frontoni: false, misuraColmo: 30 }, { ...pada, misuraColmo: '40' }, R), /misura al colmo/i);
});
