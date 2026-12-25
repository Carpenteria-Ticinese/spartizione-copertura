// Prove del motore tegole. Si lanciano con:  node --test nuova/prove/*.prova.js
// I conti delle falde d'esempio sono fatti a mano e scritti qui, non copiati dal motore.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { spartisciFalda, contaTegole, lunghezzaDaPianta, leggiRegole } = require('../motore/tegole.js');
const tegole = require('../dati/tegole.json').tegole;
const regoleFile = require('../dati/regole.json');

const pada = tegole.find(t => t.id === 'zz-pada');
const R = leggiRegole(regoleFile);
const falda = (lunghezza, larghezza, piu = {}, regole = R) =>
  spartisciFalda({ lunghezza, larghezza, pendenzaPerc: 58, frontoni: false, ...piu }, pada, regole);
const vicino = (a, b) => assert.ok(Math.abs(a - b) < 0.06, `atteso ${b}, uscito ${a}`);

// Tutti i casi: Pada (passo 345–355, larghezza 214), pendenza 58 %.
// Mezzo listone di colmo 6×6 in pianta = 30 mm; sulla falda 30 × √(1 + 0,58²) = 30 × 1,1560 = 34,7 mm.
// «Spazio» = lunghezza − 350 (prima fila) − 34,7 (mezzo listone di colmo).
const CASI = [
  // Spazio 5615,3. Con 16 passi: (5615,3−30)/16 = 349,08 → 349. 16×349 = 5584. Stacco 31,3.
  // Colonne 10000/214 = 46,7 → 47. 47×214 = 10058 → si tagliano 58 mm. Tegole 17×47 = 799 → /6 = 133,2 → 134.
  { nome: 'falda 6,00 × 10,00 m', L: 6000, W: 10000, passo: 349, file: 17, taglio: 0, stacco: 31.3, colonne: 47, tagliaColonna: 58, tegole: 799, frontoni: 0, pacchi: 134 },
  // Spazio 5815,3. 16 passi al massimo = 5680 → stacco 135 (troppo). 17 al minimo = 5865 (non ci sta). Si taglia.
  // 17 × 345 = 5865; ultimo listone a 5785,3 → taglio 79,7. File 18, colonne 8560/214 = 40 giuste.
  // Frontoni: 40−2 = 38 tegole per fila → 684 → 114 pacchi. Frontoni 18+18, 9+9 pacchi.
  { nome: 'falda 6,20 × 8,56 m con frontoni', L: 6200, W: 8560, fr: true, passo: 345, file: 18, taglio: 79.7, stacco: 30, colonne: 40, tagliaColonna: 0, tegole: 684, frontoni: 36, pacchi: 114 },
  // Spazio 3615,3. 10 passi: 358,5 → oltre 355, uso 355: 3550 → stacco 65,3 (troppo). 11 × 345 = 3795 non ci sta. Si taglia.
  // 11 × 345 = 3795 − 3585,3 = 209,7 di taglio. File 12, colonne 6420/214 = 30. 12×30 = 360 → 60 pacchi.
  { nome: 'falda 4,00 × 6,42 m', L: 4000, W: 6420, passo: 345, file: 12, taglio: 209.7, stacco: 30, colonne: 30, tagliaColonna: 0, tegole: 360, frontoni: 0, pacchi: 60 },
  // Spazio 3595,3. 10 passi: (3595,3−30)/10 = 356,5 → 355: 3550 → stacco 45,3: accettato (sotto 5 cm). File 11.
  // Colonne 30, frontoni sì: 28 → 11×28 = 308 → 51,3 → 52 pacchi. Frontoni 11 per lato → 5,5 → 6+6 pacchi.
  { nome: 'falda 3,98 × 6,42 m: stacco 4,5 cm invece del taglio', L: 3980, W: 6420, fr: true, passo: 355, file: 11, taglio: 0, stacco: 45.3, colonne: 30, tagliaColonna: 0, tegole: 308, frontoni: 22, pacchi: 52 },
  // Spazio 7115,3. 20 passi: 354,3 → 354: 7080 → stacco 35,3. File 21. Colonne 12000/214 = 56,07 → 57; 57×214 = 12198 → 198.
  // 21×57 = 1197 → 199,5 → 200.
  { nome: 'falda 7,50 × 12,00 m', L: 7500, W: 12000, passo: 354, file: 21, taglio: 0, stacco: 35.3, colonne: 57, tagliaColonna: 198, tegole: 1197, frontoni: 0, pacchi: 200 },
  // Spazio 1115,3. 3 passi: 361,8 → 355: 1065 → stacco 50,3 (di poco sopra 5 cm). 4 × 345 = 1380. Si taglia: 1380 − 1085,3 = 294,7.
  // Ultimo listone a 1085,3 − 1035 = 50,3 dal penultimo. File 5, colonne 2140/214 = 10 → 50 → 8,3 → 9.
  { nome: 'falda corta 1,50 × 2,14 m', L: 1500, W: 2140, passo: 345, file: 5, taglio: 294.7, stacco: 30, colonne: 10, tagliaColonna: 0, tegole: 50, frontoni: 0, pacchi: 9 },
  // Spazio 14615,3. 42 passi: 347,3 → 347; 41 passi: 355,7 → 355: 14555 → stacco 60,3 (troppo). Quindi 42 × 347 = 14574 → stacco 41,3.
  // File 43, colonne 20000/214 = 93,5 → 94 → 94×214 = 20116 → 116. Frontoni: 92 × 43 = 3956 → 659,3 → 660. Frontoni 43 per lato → 22+22.
  { nome: 'falda molto lunga 15,00 × 20,00 m con frontoni', L: 15000, W: 20000, fr: true, passo: 347, file: 43, taglio: 0, stacco: 41.3, colonne: 94, tagliaColonna: 116, tegole: 3956, frontoni: 86, pacchi: 660 },
  // Spazio 9615,3. 27 passi: 355,01 → 355: 9585 → stacco 30,3. File 28. Colonne 9630/214 = 45. 28×45 = 1260 → 210 pacchi.
  { nome: 'falda 10,00 × 9,63 m', L: 10000, W: 9630, passo: 355, file: 28, taglio: 0, stacco: 30.3, colonne: 45, tagliaColonna: 0, tegole: 1260, frontoni: 0, pacchi: 210 },
];

for (const c of CASI) test(c.nome, () => {
  const f = falda(c.L, c.W, { frontoni: !!c.fr });
  assert.equal(f.passo, c.passo, 'passo');
  assert.equal(f.file, c.file, 'file');
  vicino(f.taglioUltimaFila, c.taglio);
  vicino(f.staccoColmo, c.stacco);
  assert.equal(f.colonne, c.colonne, 'colonne');
  vicino(f.taglioColonna, c.tagliaColonna);
  assert.equal(f.tegole, c.tegole, 'tegole');
  const conto = contaTegole([f], pada, R);
  assert.equal(conto.tegole.pezzi, c.tegole);
  assert.equal(conto.tegole.pacchi, c.pacchi, 'pacchi');
  assert.equal(conto.frontoneSinistra.pezzi + conto.frontoneDestra.pezzi, c.frontoni, 'frontoni');
});

test('pacchi dei frontoni: sinistra e destra si arrotondano da soli', () => {
  const c = contaTegole([falda(3980, 6420, { frontoni: true })], pada, R); // 11 per lato, pacchi da 2
  assert.deepEqual(c.frontoneSinistra, { pezzi: 11, pacchi: 6 });
  assert.deepEqual(c.frontoneDestra, { pezzi: 11, pacchi: 6 });
});

test('i pacchi si arrotondano sul totale del tetto, non per falda', () => {
  // 308 + 308 = 616 tegole → 102,7 → 103 pacchi (per falda sarebbero 52 + 52 = 104). Frontoni 22 per lato → 11.
  const f = falda(3980, 6420, { frontoni: true });
  const c = contaTegole([f, f], pada, R);
  assert.equal(c.tegole.pacchi, 103);
  assert.equal(c.frontoneSinistra.pacchi, 11);
});

test('ogni frontone toglie una tegola', () => {
  const senza = falda(6200, 8560), con = falda(6200, 8560, { frontoni: true });
  assert.equal(senza.tegole - con.tegole, con.frontoniSinistra + con.frontoniDestra);
  assert.equal(con.frontoniSinistra, con.file);
});

test('regole su tutte le lunghezze da 0,42 a 20 m, per ogni tegola', () => {
  for (const t of tegole.filter(x => x.passoMin)) for (let L = 420; L <= 20000; L += 7) {
    const f = spartisciFalda({ lunghezza: L, larghezza: 5000, pendenzaPerc: 58, frontoni: false }, t, R);
    const qui = `${t.id} ${L}`;
    const p = f.posizioniListoni;
    assert.equal(p[0], 350, qui);
    assert.equal(p.length, f.file, qui);
    assert.ok(f.staccoColmo >= 30 - 1e-6 && f.staccoColmo <= 50 + 1e-6, `${qui} stacco ${f.staccoColmo}`);
    // Contro-calcolo a tentativi: esiste un numero di passi che ci sta senza taglio?
    const spazio = L - 350 - 30 * Math.sqrt(1 + 0.58 ** 2);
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
    assert.ok(Math.abs(p.at(-1) + f.staccoColmo + 30 * Math.sqrt(1 + 0.58 ** 2) - L) <= 0.51, qui);
  }
});

test('le colonne coprono sempre tutta la larghezza, senza una colonna di troppo', () => {
  for (let W = 500; W < 20000; W += 13) {
    const f = falda(6000, W);
    assert.ok(f.colonne * 214 >= W && (f.colonne - 1) * 214 < W, String(W));
  }
});

test('riserva: 0 vuol dire 0, 5 % si aggiunge prima dei pacchi', () => {
  const f = falda(6000, 10000); // 799 tegole
  assert.equal(contaTegole([f], pada, leggiRegole(regoleFile, { riservaTegole: 0 })).tegole.pezzi, 799);
  assert.equal(contaTegole([f], pada, leggiRegole(regoleFile, { riservaTegole: 5 })).tegole.pezzi, 839); // 838,95 → 839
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
  assert.ok(falda(6000, 5000, {}, leggiRegole(regoleFile, { ventilazione: 40 })).avvisi.some(a => a.codice === 'ventilazione'));
  assert.ok(!falda(6000, 5000, {}, leggiRegole(regoleFile, { ventilazione: 50 })).avvisi.some(a => a.codice === 'ventilazione'));
});

test('ultima fila troppo stretta: avviso', () => {
  // Spazio 415,3: 1 passo max 355 → stacco 60 → taglio; ultimo listone a 385,3 dal primo − 345 = 40,3 dal penultimo.
  assert.ok(falda(800, 2140).avvisi.some(a => a.codice === 'ultimaFilaStretta'));
});

test('stacco misurato alla testa della tegola, se Umberto lo sceglie', () => {
  // La tegola 423 sporge 25: sotto il bordo del listone ne stanno 375, sopra 48. Spazio 5615,3 − 48 = 5567,3.
  // 16 passi: 5537,3/16 = 346,08 → 346 → 5536. Stacco 31,3 alla testa.
  const f = falda(6000, 5000, {}, leggiRegole(regoleFile, { riferimentoColmo: 'tegola' }));
  assert.equal(f.passo, 346);
  vicino(f.staccoColmo, 31.3);
});

test('listone di colmo 5×6: mezzo listone più stretto', () => {
  // 25 × 1,1560 = 28,9. Spazio 5621,1 → (5621,1−30)/16 = 349,4 → 349 → stacco 37,1.
  vicino(falda(6000, 5000, {}, leggiRegole(regoleFile, { listoneColmoLarghezza: 50 })).staccoColmo, 37.1);
});

test('casi impossibili: messaggio chiaro, niente numeri a caso', () => {
  assert.throws(() => falda(400, 5000), /troppo corta/);
  assert.throws(() => falda(NaN, 5000), /lunghezza/i);
  assert.throws(() => falda(6000, 0), /larghezza/i);
  assert.throws(() => falda(6000, 5000, { pendenzaPerc: 0 }), /pendenza/i);
  assert.throws(() => falda(6000, 300, { frontoni: true }), /frontoni/);
  assert.throws(() => falda(6000, 5000, { frontoni: undefined }), /frontoni/);
  const nel = tegole.find(t => t.id === 'nelskamp');
  assert.throws(() => spartisciFalda({ lunghezza: 6000, larghezza: 5000, pendenzaPerc: 58, frontoni: false }, nel, R), /Nelskamp.*passoMin/);
  assert.throws(() => leggiRegole(regoleFile, { primafila: 300 }), /primafila/);
});

test('regola fuori dai limiti di Umberto: rifiutata', () => {
  assert.throws(() => leggiRegole(regoleFile, { sporgenzaGronda: 60 }), /fra 20 e 30 mm/);
});

test('valori sbagliati nelle regole: errore, mai un numero falso', () => {
  const sbagliate = [{ primaFila: '350' }, { primaFila: null }, { primaFila: -100 }, { staccoColmo: '30' }, { staccoColmo: -20 },
    { staccoColmo: 60 }, { staccoColmoMax: 500 }, { staccoColmoMax: 30 }, { riservaTegole: -10 }, { riservaTegole: '5 %' },
    { ventilazione: 'sei' }, { riferimentoColmo: 'boh' }, { passoViti: 0 }, { strati: 'casa' }, { gomminiNumero: 150.5 }, { chiodiPerIncrocio: 1.5 },
    { pannelloLungo: 500 }, { barraControlistoni: 3000, pezzoMinimo: 2000 }, { toString: 1 }];
  for (const s of sbagliate) assert.throws(() => leggiRegole(regoleFile, s), Error, JSON.stringify(s));
  // Ogni regola non fissa deve avere un controllo.
  for (const [k, r] of Object.entries(regoleFile.regole)) assert.ok(r.fissa || r.limiti || r.scelte, k);
});

test('dati sbagliati nella tegola: errore', () => {
  for (const s of [{ largFrontone: 'abc' }, { largFrontone: -50 }, { pendMinPerc: '32,5' }, { pzPacco: 6.5 }, { passoMin: 360 }]) {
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

test('colonna quasi inesistente o fra due frontoni: avviso', () => {
  const codici = f => f.avvisi.map(a => a.codice);
  // 10060 = 47 × 214 + 2 → della colonna 48 restano 2 mm.
  assert.ok(codici(falda(6000, 10060)).includes('colonnaStretta'));
  assert.ok(!codici(falda(6000, 10000)).includes('colonnaStretta')); // restano 156 mm
  // 9000 = 42 × 214 + 12.
  const f = falda(5250, 9000, { frontoni: true });
  assert.match(f.avvisi.find(a => a.codice === 'colonnaConFrontoni').testo, /1,2 cm/);
  assert.ok(!codici(falda(6200, 8560, { frontoni: true })).includes('colonnaConFrontoni')); // 40 colonne giuste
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
  assert.doesNotMatch(testo(falda(7970, 5000, {}, leggiRegole(regoleFile, { staccoColmo: 5, staccoColmoMax: 10 }))), /-/);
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

test('frontone di larghezza sua', () => {
  // 8560 − 2 × 150 = 8260 / 214 = 38,6 → 39 tegole + 2 frontoni = 41 posti. 39 × 214 + 300 = 8646 → 86.
  const f = spartisciFalda({ lunghezza: 6200, larghezza: 8560, pendenzaPerc: 58, frontoni: true }, { ...pada, largFrontone: 150 }, R);
  assert.equal(f.colonne, 41);
  assert.equal(f.tegolePerFila, 39);
  vicino(f.taglioColonna, 86);
});

test('prima fila cambiata nelle regole', () => {
  // Con 300: spazio 5665,3 → 5635,3/16 = 352,2 → 352 × 16 = 5632 → stacco 33,3.
  const f = falda(6000, 5000, {}, leggiRegole(regoleFile, { primaFila: 300 }));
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
  const campa = tegole.find(t => t.id === 'zz-campa');
  const c = contaTegole([spartisciFalda({ lunghezza: 6000, larghezza: 5000, pendenzaPerc: 58, frontoni: true }, campa, R)], campa, R);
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
