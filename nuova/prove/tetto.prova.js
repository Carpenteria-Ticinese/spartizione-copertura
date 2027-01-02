// Prove del tetto intero: più falde, trapezi e triangoli (padiglione).
//   node --test nuova/prove/*.prova.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { calcolaTetto } = require('../motore/tetto.js');
const { tegole } = require('../dati/tegole.json');
const regoleFile = require('../dati/regole.json');

const pada = tegole.find(t => t.id === 'zz-pada');
// Conti fatti con lo stacco al listone e senza riserva; le regole vere sono provate in «regole vere».
const tetto = (t, modifiche) => calcolaTetto({ pendenzaPerc: 58, frontoni: false, colmo: 0, ...t }, pada, regoleFile,
  { riferimentoColmo: 'listone', riservaTegole: 0, ...modifiche });
const senzaSporti = { sportoGronda: 0, sportoSinistra: 0, sportoDestra: 0 };

test('due falde diverse con frontoni: i pacchi sono del tetto intero', () => {
  // Falda nord 6,20 × 8,56: 684 tegole, 18 file. Falda sud 3,98 × 8,56: 11 file × 38 = 418.
  // 1102 tegole → 183,7 → 184 pacchi. Frontoni 29 per lato → 14,5 → 15 pacchi per lato.
  const r = tetto({ frontoni: true, colmo: 8560, falde: [
    { nome: 'Nord', lunghezza: 6200, larghezza: 8560, ...senzaSporti },
    { nome: 'Sud', lunghezza: 3980, larghezza: 8560, ...senzaSporti }] });
  assert.deepEqual(r.falde.map(f => [f.nome, f.file, f.tegole]), [['Nord', 18, 684], ['Sud', 11, 418]]);
  assert.deepEqual(r.conto.tegole, { pezzi: 1102, riserva: 0, totale: 1102, pacchi: 184 });
  assert.deepEqual(r.conto.frontoneSinistra, { pezzi: 29, pacchi: 15 });
  assert.equal(r.quantita.listoneColmo.metri, 8.56);
});

test('regole vere: esempio 1 della pagina, riserva su una riga sua', () => {
  // Falda 6,00 × 10,70: 17 file, passo 34,6. 10700 − 446 = 10254; 48 × 214 = 10272 → 18: torna. Due falde: 2 × 17 × 48 = 1632.
  // Riserva 3 %: 48,96 → 49. 1681/6 = 280,2 → 281 pacchi. Frontoni 34 per lato → 17 pacchi.
  const f = { lunghezza: 6000, larghezza: 10700, ...senzaSporti };
  const r = calcolaTetto({ pendenzaPerc: 58, frontoni: true, colmo: 10700, falde: [f, f] }, pada, regoleFile);
  assert.equal(r.falde[0].passo, 346);
  const riga = nome => r.ufficio.find(x => x[0] === nome);
  assert.deepEqual(riga('Tegole da posare'), ['Tegole da posare', '1632', 'pezzi', '']);
  assert.deepEqual(riga('Riserva di tegole 3 %'), ['Riserva di tegole 3 %', '49', 'pezzi', '']);
  assert.deepEqual(riga('Tegole da ordinare'), ['Tegole da ordinare', '1681', 'pezzi', '281 pacchi']);
  assert.equal(riga('Frontone sinistra')[3], '17 pacchi');
  // Listoni 77 barre; 3 % = 2,31 → 3; 80 → 10 pacchi da 8. Controlistoni 46; 1,38 → 2; 48 → 8 pacchi da 6.
  assert.deepEqual(['Listoni', 'Riserva di listoni 3 %', 'Listoni da ordinare'].map(x => riga(x).slice(1)), [
    ['77', 'barre da 5 m', '363,8 m'], ['3', 'barre da 5 m', ''], ['80', 'barre da 5 m', '10 pacchi da 8']]);
  assert.deepEqual(['Controlistoni', 'Riserva di controlistoni 3 %', 'Controlistoni da ordinare'].map(x => riga(x)[1]), ['46', '2', '48']);
  assert.equal(riga('Controlistoni da ordinare')[3], '8 pacchi da 6');
  assert.deepEqual(['Listone di colmo', 'Riserva di listone di colmo 3 %', 'Listone di colmo da ordinare'].map(x => riga(x)[1]), ['3', '1', '4']);
  assert.equal(riga('Doppio bordo'), undefined);
});

test('larghezza che non torna: lo sa anche l\'ufficio', () => {
  const r = calcolaTetto({ pendenzaPerc: 58, frontoni: true, colmo: 8700, falde: [{ nome: 'Nord', lunghezza: 6000, larghezza: 8700, ...senzaSporti }] },
    pada, regoleFile, { riservaTegole: 7.5 });
  assert.match(r.ufficio.find(x => /Nord/.test(x[0]))[3], /allargare/);
  assert.ok(r.ufficio.some(x => x[0] === 'Riserva di tegole 7,5 %'));
});

test('doppio bordo: in cantiere e in ufficio', () => {
  // 446 + 272 + 36 × 214 = 8422. File 17 → 17 doppi bordi → 4,25 → 5 pacchi.
  const r = calcolaTetto({ pendenzaPerc: 58, frontoni: true, colmo: 8422, falde: [{ lunghezza: 6000, larghezza: 8422, ...senzaSporti }] }, pada, regoleFile);
  assert.deepEqual(r.ufficio.find(x => x[0] === 'Doppio bordo'), ['Doppio bordo', '17', 'pezzi', '5 pacchi']);
  assert.match(JSON.stringify(r.cantiere), /36 tegole \+ 2 frontoni \+ 1 doppio bordo accanto al frontone sinistro/);
});

test('casa 10 × 10 m da gronda a gronda: 115,6 m², non il doppio come l\'app vecchia', () => {
  const f = { lunghezzaInPianta: 5000, larghezza: 10000, ...senzaSporti };
  const r = tetto({ colmo: 10000, falde: [f, f] });
  assert.equal(Math.round(r.quantita.superficieMq * 10) / 10, 115.6);
});

// Triangolo largo 6,42 in gronda, lungo 4,00. A ogni lato rientra 3210/4000 = 0,8025 mm per mm.
const TRIANGOLO = { nome: 'Triangolo', lunghezza: 4000, larghezza: 6420, larghezzaColmo: 0, ...senzaSporti };

test('triangolo: tegole fila per fila', () => {
  // File come nella falda 4,00: 350, 695, … 3800, e l'ultima tagliata. 12 file.
  // La punta della tegola sta 375 sotto il listone: 0, 320, 665, 1010, 1355, 1700, 2045, 2390, 2735, 3080, 3425, 3770.
  // Colonne perse per lato = parte intera di punta × 0,8025 / 214: 0 1 2 3 5 6 7 8 10 11 12 14.
  const f = tetto({ falde: [TRIANGOLO] }).falde[0];
  assert.deepEqual(f.tegoleFile, [30, 28, 26, 24, 20, 18, 16, 14, 10, 8, 6, 2]);
  assert.equal(f.tegole, 202);
  assert.ok(f.avvisi.some(a => a.codice === 'displuvio'));
});

test('triangolo: legno, isolante, teli', () => {
  const q = tetto({ falde: [TRIANGOLO] }).quantita;
  assert.equal(q.superficieMq, 12.84); // 4,00 × 6,42 / 2
  // Controlistoni a 60, 120 … 600 (negli angoli sono lunghi zero): 10 file.
  // 0,748+1,495+2,243+2,991+3,738+3,514+2,766+2,019+1,271+0,523 = 21,31 m al centro.
  // Taglio obliquo: il lato lungo sta 25 mm più in là → 25 × 4000/3210 = 31 mm in più a pezzo → 21,62 m. In barre da 5 m: 5.
  assert.equal(q.controlistoni.file, 10);
  assert.equal(Math.round(q.controlistoni.metri * 100) / 100, 21.62);
  assert.equal(q.controlistoni.barre, 5);
  // Listoni: 12 × 6420 − 1,605 × (somma delle posizioni 26760) = 34090 mm al bordo alto.
  // Il bordo basso, 50 mm più giù, è più lungo: 12 × 50 × 1,605 = 963 → 35053 mm.
  assert.equal(Math.round(q.listoni.metri * 100) / 100, 35.05);
  // Incroci per fila, bordi compresi: 12 11 10 9 8 7 6 6 4 4 2 2.
  // Giunte: le prime 5 file sono più larghe di una barra → 1 giunta per fila: 81 + 5.
  assert.equal(q.chiodi, 86);
  // Pannelli, file lunghe 642, 546, 449, 353, 257, 161 cm: 6+4+4+3+2+2 = 21; punta 64 × 40 cm: 1. In tutto 22.
  assert.equal(q.isolante[1].pannelli, 22);
  // Strisce 6,92 + 5,07 + 2,83 + 0,58 = 15,4 m → 1 rotolo.
  assert.deepEqual(q.teloSottotetto, { strisce: 4, rotoli: 1 });
  assert.equal(q.ganciParaneve, 26); // 25,68
});

test('padiglione 10 × 7 m al 70 %: listoni misurati sul lato lungo, 51 barre', () => {
  // Contate dal controllore separato con un suo conto (al bordo alto ne uscivano 49: scarso).
  const t = (larghezza, larghezzaColmo) => ({ lunghezzaInPianta: 3500, larghezza, larghezzaColmo, ...senzaSporti });
  const r = tetto({ pendenzaPerc: 70, colmo: 3000, falde: [t(10000, 3000), t(10000, 3000), t(7000, 0), t(7000, 0)] });
  assert.equal(r.quantita.listoni.barre, 51);
  assert.deepEqual(r.falde[0].tegoleFile, [47, 45, 43, 40, 37, 35, 32, 29, 27, 24, 21, 19]);
  assert.deepEqual(r.falde[2].tegoleFile, [33, 31, 29, 26, 23, 21, 18, 15, 13, 10, 7, 5]);
});

test('padiglione 12 × 8 m: la superficie è la pianta × 1,156', () => {
  // Trapezi: gronda 12, colmo 4, rientro 4. Triangoli: gronda 8. In pianta 4 m di profondità. 96 m² × 1,15603 = 110,98.
  const trapezio = { lunghezzaInPianta: 4000, larghezza: 12000, larghezzaColmo: 4000, ...senzaSporti };
  const triangolo = { lunghezzaInPianta: 4000, larghezza: 8000, larghezzaColmo: 0, ...senzaSporti };
  const r = tetto({ colmo: 4000, falde: [trapezio, trapezio, triangolo, triangolo] });
  assert.equal(Math.round(r.quantita.superficieMq * 100) / 100, 110.98);
  // Displuvio: √(4,000² + 4,624²) = 6,114 m. Sono 4: 24,5 m. Per i tagli obliqui 10 cm in più a pezzo: 6,214.
  // Controlistoni, uno per falda: 8 × 6,214 = 49,7 m. Listone: 4 × 6,214 = 24,9 m.
  // Barre da 5 m: 5+1,214 | 3,786+2,428 | 2,572+3,642 | 1,358+4,856 → 4 pezzi con 5 barre; 8 con 10.
  // Viti: 7+3+6+4+4+6+3+7 = 40 ogni 4 → 80.
  const d = r.quantita.displuvi;
  assert.equal(d.numero, 4);
  assert.equal(d.metri.toFixed(1), '24.5');
  assert.deepEqual([d.controlistoni.metri.toFixed(1), d.controlistoni.barre, d.controlistoni.viti], ['49.7', 10, 80]);
  assert.deepEqual([d.listone.metri.toFixed(1), d.listone.barre], ['24.9', 5]);
  // Riserva 3 %: 0,3 → 1 e 0,15 → 1.
  assert.deepEqual([d.controlistoni.riserva, d.controlistoni.daOrdinare, d.listone.riserva, d.listone.daOrdinare], [1, 11, 1, 6]);
  for (const f of r.falde) {
    // Le tegole devono coprire la falda, ma restare sotto il rettangolo intero.
    assert.ok(f.tegole * 0.214 * 0.355 >= f.superficieMq && f.tegole < f.file * f.colonne);
  }
});

test('casa del trapezio: lo sporto di gronda si toglie sotto', () => {
  // Triangolo 4,00 × 6,42 con sporto 1,00: resta un triangolo 3,00 × 4,815 = 7,2225 m².
  const q = tetto({ falde: [{ ...TRIANGOLO, sportoGronda: 1000 }] }).quantita;
  assert.ok(Math.abs(q.isolante[0].superficieMq - 7.2225) < 1e-9);
});

test('trapezio con un lato dritto', () => {
  // Rientro tutto a destra: a sinistra la colonna 1 c'è in ogni fila.
  const f = { lunghezza: 4000, larghezza: 6420, larghezzaColmo: 3210, rientroSinistra: 0, ...senzaSporti };
  const r = tetto({ falde: [f] });
  assert.equal(r.quantita.superficieMq, 19.26);
  // Perse solo a destra, 0,8025 mm per mm: 0 1 2 3 5 6 7 8 10 11 12 14 → 360 − 79 = 281.
  assert.equal(r.falde[0].tegole, 281);
});

test('triangolo storto con decimali: si calcola', () => {
  assert.ok(tetto({ falde: [{ lunghezza: 4000, larghezza: 3000, larghezzaColmo: 0, rientroSinistra: 29.2, ...senzaSporti }] }).quantita.superficieMq > 5.99);
});

test('ogni falda può avere la sua pendenza', () => {
  const f = { lunghezzaInPianta: 4000, larghezza: 5000, ...senzaSporti };
  const r = tetto({ falde: [f, { ...f, pendenzaPerc: 75 }] });
  assert.equal(Math.round(r.falde[1].lunghezza), 5000); // triangolo 3-4-5
});

test('ufficio: la misura della barra non si arrotonda', () => {
  const testo = JSON.stringify(tetto({ falde: [TRIANGOLO] }, { barraListoni: 4500, barraControlistoni: 2500, barraColmo: 6400 }).ufficio);
  for (const b of ['4,5', '2,5', '6,4']) assert.match(testo, new RegExp(`barre da ${b} m`));
});

test('forme impossibili: errore', () => {
  assert.throws(() => tetto({ falde: [{ ...TRIANGOLO, sportoDestra: 500 }] }), /Triangolo.*displuvio/);
  assert.throws(() => tetto({ falde: [{ ...TRIANGOLO, larghezzacolmo: 0 }] }), /larghezzacolmo/);
  assert.throws(() => tetto({ falde: [{ ...TRIANGOLO, frontoni: true }] }), /frontoni/);
  assert.throws(() => tetto({ falde: [null] }), /Falda 1/);
  assert.throws(() => tetto({ falde: [{ ...TRIANGOLO, larghezza: -1 }] }), /Triangolo/);
  assert.throws(() => tetto({ frontoni: true, falde: [TRIANGOLO] }), /nessun lato dritto/i);
  assert.throws(() => tetto({ falde: [{ ...TRIANGOLO, larghezzaColmo: 7000 }] }), /colmo/);
  assert.throws(() => tetto({ falde: [{ ...TRIANGOLO, larghezzaColmo: '0' }] }), /colmo/);
  assert.throws(() => tetto({ falde: [{ ...TRIANGOLO, rientroSinistra: 7000 }] }), /rientro/);
  assert.throws(() => tetto({ falde: [{ ...TRIANGOLO, sportoSinistra: 500 }] }), /displuvio/);
  assert.throws(() => tetto({ falde: [] }), /falda/);
  assert.throws(() => tetto({ falde: [{ ...TRIANGOLO, lunghezzaInPianta: 3000 }] }), /in pianta/);
});

test('le due uscite: cantiere e ufficio, in italiano e in %', () => {
  const r = tetto({ falde: [TRIANGOLO, { nome: 'Nord', lunghezza: 6200, larghezza: 8560, ...senzaSporti }] });
  const testo = JSON.stringify([r.cantiere, r.ufficio]);
  assert.match(testo, /Nord/);
  assert.match(testo, /34,5 cm/);
  assert.match(testo, /ganci paraneve/i);
  assert.doesNotMatch(testo, /°|gradi|NaN|undefined|null/i);
});

test('la pagina di prova è aggiornata, senza gradi e senza buchi', () => {
  const fs = require('node:fs'), path = require('node:path');
  const { pagina } = require('../crea_prova.js');
  const salvata = fs.readFileSync(path.join(__dirname, '..', 'prova.html'), 'utf8');
  assert.equal(salvata, pagina(), 'rilanciare: node nuova/crea_prova.js');
  assert.doesNotMatch(salvata, /°|NaN|undefined|null|https?:/);
});

test('controlistone sotto la punta: si misura fino alla punta', () => {
  // Caso trovato dal controllore separato: 61,324 m col suo conto (al centro e agli spigoli usciva 61,304).
  const borgo = tegole.find(t => t.id === 'wierer-coppo-del-borgo');
  const falda = { lunghezza: 8570.9, larghezza: 8477.8, larghezzaColmo: 0, rientroSinistra: 6014.4, ...senzaSporti };
  const r = calcolaTetto({ pendenzaPerc: 58, frontoni: false, colmo: 0, primaFila: 350, falde: [falda] }, borgo, regoleFile, { riferimentoColmo: 'listone' });
  assert.equal(r.quantita.controlistoni.metri.toFixed(3), '61.324');
});

test('legno dei displuvi: tre scelte, righe separate, mai sommato', () => {
  const trapezio = { lunghezzaInPianta: 4000, larghezza: 12000, larghezzaColmo: 4000, ...senzaSporti };
  const triangolo = { lunghezzaInPianta: 4000, larghezza: 8000, larghezzaColmo: 0, ...senzaSporti };
  const r = scelta => tetto({ colmo: 4000, falde: [trapezio, trapezio, triangolo, triangolo] }, scelta ? { legnoDispluvi: scelta } : {});
  const righe = x => x.ufficio.filter(v => /displuvi/i.test(v[0])).map(v => v[0]);
  const C = 'Controlistoni dei displuvi', L = 'Listone 6×6 dei displuvi', T = '⚠ Tegole di colmo dei displuvi';
  const tre = nome => [nome, `Riserva di ${nome.toLowerCase()} 3 %`, `${nome} da ordinare`];
  assert.deepEqual(righe(r()), [...tre(C), ...tre(L), T]); // base: tutti e due
  assert.deepEqual(righe(r('controlistone')), [...tre(C), T]);
  assert.deepEqual(righe(r('listone')), [...tre(L), T]);
  for (const v of r().ufficio.filter(x => [C, L].includes(x[0]))) assert.match(v[3], /DA CONFERMARE/);
  // Le altre quantità non cambiano con la scelta.
  const senza = x => x.ufficio.filter(v => !/displuvi/i.test(v[0]));
  assert.deepEqual(senza(r('controlistone')), senza(r('listone')));
  assert.equal(r().quantita.controlistoni.barre, r('listone').quantita.controlistoni.barre);
  // Tetto senza displuvi: nessuna riga.
  assert.deepEqual(righe(tetto({ falde: [{ lunghezza: 6000, larghezza: 8560, ...senzaSporti }] })), []);
});

test('displuvio con una falda sola: conta intero, non metà', () => {
  // Triangolo solo: due lati √(3210² + 4000²) = 5128,8 → due displuvi, 10,26 m.
  const d = tetto({ falde: [TRIANGOLO] }).quantita.displuvi;
  assert.equal(d.numero, 2);
  assert.equal(d.metri.toFixed(2), '10.26');
});

test('due displuvi uguali della stessa falda non sono lo stesso displuvio', () => {
  // Un trapezio e un triangolo di padiglione: 4 lati, ma il triangolo confina col trapezio da una parte sola.
  // Tetto con tre falde (padiglione da una parte): trapezi con un lato dritto + triangolo = 2 displuvi.
  const t = s => ({ lunghezza: 4000, larghezza: 8000, larghezzaColmo: 4790, rientroSinistra: s, ...senzaSporti });
  assert.equal(tetto({ colmo: 4790, falde: [t(0), t(3210), TRIANGOLO] }).quantita.displuvi.numero, 2);
});

test('displuvi: padiglione storto misurato al centimetro, in qualsiasi ordine', () => {
  // Lati (√ rientro² + lunghezza²): 4,648 e 4,641 | 4,920 e 4,914 | 4,930 e 4,928 | 5,187 e 5,186.
  // I quattro in mezzo stanno entro 2 cm: due displuvi, contati col lato più lungo. 4,648 + 2 × 4,930 + 5,187 = 19,7 m.
  const f = (lunghezza, larghezza, larghezzaColmo, rientroSinistra) => ({ lunghezza, larghezza, larghezzaColmo, rientroSinistra, ...senzaSporti });
  const falde = [f(3000, 11450, 4000, 3550), f(3420, 11450, 4000, 3900), f(3910, 5500, 0, 3000), f(4230, 5500, 0, 2500)];
  for (const ordine of [[0, 1, 2, 3], [3, 2, 1, 0], [2, 0, 3, 1]]) {
    const d = tetto({ colmo: 4000, falde: ordine.map(i => falde[i]) }).quantita.displuvi;
    assert.equal(d.numero, 4);
    assert.equal(d.metri.toFixed(1), '19.7');
  }
});

test('displuvi: due falde hanno in comune un displuvio solo', () => {
  // Trapezio + triangolo: 4 lati, 1 in comune → 3 displuvi, 18,3 m.
  const d = tetto({ colmo: 4000, falde: [
    { lunghezza: 4624, larghezza: 12000, larghezzaColmo: 4000, ...senzaSporti },
    { lunghezza: 4624, larghezza: 8000, larghezzaColmo: 0, ...senzaSporti }] }).quantita.displuvi;
  assert.equal(d.numero, 3);
  assert.equal(d.metri.toFixed(1), '18.3');
});

test('displuvi: tagli obliqui e barre cambiate nelle regole', () => {
  // Un displuvio per lato, √(3000² + 4000²) = 5000. Con 10 cm in più non basta una barra da 5 m: 2 × 5,1 = 10,2 m → 3 barre.
  const falda = { lunghezza: 4000, larghezza: 6000, larghezzaColmo: 0, ...senzaSporti };
  const d = m => tetto({ falde: [falda] }, m).quantita.displuvi;
  assert.equal(d().listone.barre, 3);
  assert.equal(d({ tagliObliqui: 0 }).listone.barre, 2);
  assert.equal(d({ barraColmo: 6000 }).listone.barre, 2);
  assert.equal(d({ barraControlistoni: 6000 }).controlistoni.barre, 2);
  assert.equal(d({ barraControlistoni: 6000 }).listone.barre, 3);
});

test('in cantiere si legge che la prima fila è proposta', () => {
  const campa = tegole.find(t => t.id === 'zz-campa');
  const r = calcolaTetto({ pendenzaPerc: 58, frontoni: false, colmo: 0, falde: [TRIANGOLO] }, campa, regoleFile);
  assert.match(JSON.stringify(r.cantiere), /36,7 cm dal filo dell'asse conica \(proposta, da misurare\)/);
});

test('prima fila solo per questo tetto: vale per tutte le falde e non cambia i dati', () => {
  const prima = JSON.stringify([tegole, regoleFile]);
  const f = { lunghezza: 6000, larghezza: 8560, ...senzaSporti };
  const r = tetto({ primaFila: 345, falde: [f, f] });
  assert.deepEqual(r.falde.map(x => x.posizioniListoni[0]), [345, 345]);
  assert.match(JSON.stringify(r.cantiere), /34,5 cm dal filo dell'asse conica \(di questo tetto\)/);
  assert.match(JSON.stringify(tetto({ falde: [f] }).cantiere), /35 cm dal filo dell'asse conica \(della tegola\)/);
  assert.equal(JSON.stringify([tegole, regoleFile]), prima);
  // Una misura per falda, o un nome scritto male, non passa in silenzio.
  assert.throws(() => tetto({ falde: [{ ...f, primaFila: 345 }] }), /primaFila/);
  assert.throws(() => tetto({ primafila: 345, falde: [f] }), /primafila/);
});

test('un calcolo salvato resta con la sua misura quando la tegola cambia per sempre', () => {
  const { cambiaPrimaFila, leggiRegole } = require('../motore/tegole.js');
  const campa = file => file.tegole.find(t => t.id === 'zz-campa');
  const dati = require('../dati/tegole.json');
  const t = { pendenzaPerc: 58, frontoni: false, colmo: 0, falde: [{ lunghezza: 6000, larghezza: 5000, ...senzaSporti }] };
  const salvato = JSON.parse(JSON.stringify(calcolaTetto(t, campa(dati), regoleFile)));
  const nuovi = cambiaPrimaFila(dati, 'zz-campa', 360, leggiRegole(regoleFile));
  const primo = r => [r.falde[0].posizioniListoni[0], r.falde[0].originePrimaFila];
  assert.deepEqual(primo(calcolaTetto(t, campa(nuovi), regoleFile)), [360, 'della tegola']);
  assert.deepEqual(primo(salvato), [367, 'proposta, da misurare']);
  // Riaperto con la tegola che si porta dietro, dà gli stessi numeri.
  assert.deepEqual(JSON.parse(JSON.stringify(calcolaTetto(t, salvato.tegola, regoleFile))), salvato);
});

test('Finkenberger su due pendenze: ogni falda ha il suo passo massimo, e si legge', () => {
  const fink = tegole.find(t => t.id === 'nelskamp-finkenberger');
  const f = { lunghezza: 4820, larghezza: 6000, ...senzaSporti };
  const r = calcolaTetto({ pendenzaPerc: 50, frontoni: false, colmo: 6000, falde: [f, { ...f, pendenzaPerc: 60 }] }, fink, regoleFile);
  assert.deepEqual(r.falde.map(x => [x.passoMax, x.file]), [[335, 15], [345, 14]]);
  assert.match(JSON.stringify(r.cantiere[0]), /Passo massimo a questa pendenza","33,5 cm/);
  assert.doesNotMatch(JSON.stringify(tetto({ falde: [f] }).cantiere), /Passo massimo/);
});

test('colmo del fabbricante: in cantiere si legge da dove si misura', () => {
  const f14 = tegole.find(t => t.id === 'nelskamp-f14');
  const f = { lunghezza: 5850, larghezza: 6000, ...senzaSporti };
  const riga = r => r.cantiere[0].righe.find(x => /ultimo listone/i.test(x[0]));
  const conto = (t, falda = f) => calcolaTetto({ pendenzaPerc: 50, frontoni: false, colmo: 6000, falde: [falda] }, t, regoleFile);
  assert.deepEqual(riga(conto(f14)), ['Centro del colmo – bordo alto dell\'ultimo listone', '4 cm (del fabbricante)']);
  assert.equal(riga(conto({ ...f14, testaSopraListone: 30, primaFila: 360 }))[1].replace(/6,[45]/, 'X'), 'X cm (del fabbricante 4 cm, abbassato di 2,4 cm)');
  assert.match(JSON.stringify(tetto({ falde: [f] }).cantiere), /Stacco fra listone di colmo/);
});

test('colmo: solo per questo tetto, e il calcolo salvato non cambia', () => {
  const { cambiaMisuraColmo, leggiRegole } = require('../motore/tegole.js');
  const f = { lunghezza: 6000, larghezza: 8560, ...senzaSporti };
  const t = { pendenzaPerc: 58, frontoni: false, colmo: 8560, falde: [f, f] };
  const riga = r => r.cantiere[1].righe.find(x => /Stacco/.test(x[0]))[1];
  assert.equal(riga(calcolaTetto(t, pada, regoleFile)), '3,1 cm (tua, di base)');
  assert.equal(riga(calcolaTetto({ ...t, misuraColmo: 40 }, pada, regoleFile)), '4 cm (di questo tetto)');
  const salvato = JSON.parse(JSON.stringify(calcolaTetto(t, pada, regoleFile)));
  const nuova = cambiaMisuraColmo(require('../dati/tegole.json'), 'zz-pada', 40, leggiRegole(regoleFile)).tegole.find(x => x.id === 'zz-pada');
  assert.equal(riga(calcolaTetto(t, nuova, regoleFile)), '4 cm (tua)');
  assert.deepEqual(JSON.parse(JSON.stringify(calcolaTetto(t, salvato.tegola, regoleFile))), salvato);
  assert.throws(() => calcolaTetto({ ...t, falde: [{ ...f, misuraColmo: 40 }] }, pada, regoleFile), /misuraColmo/);
});

// ---- Displuvi e frontoni insieme ----
// Trapezio lungo 4,00, gronda 6,42, colmo 3,21, un lato dritto: il displuvio rientra 0,8025 mm per mm. 12 file.
// Punte delle file: 0, 320, 665, 1010, 1355, 1700, 2045, 2390, 2735, 3080, 3425, 3770.
const trapezio = rientroSinistra => ({ lunghezza: 4000, larghezza: 6420, larghezzaColmo: 3210, rientroSinistra, ...senzaSporti });

test('displuvio a destra, frontone a sinistra', () => {
  // Le tegole partono dal frontone (252): (6420 − 252 − 0,8025 × punta) / 214, in su.
  const f = tetto({ frontoni: true, falde: [trapezio(0)] }).falde[0];
  assert.deepEqual(f.tegoleFile, [29, 28, 27, 26, 24, 23, 22, 20, 19, 18, 16, 15]); // 267
  assert.deepEqual([f.tegole, f.frontoniSinistra, f.frontoniDestra, f.doppiBordi], [267, 12, 0, 0]);
  assert.ok(f.avvisi.some(a => a.codice === 'displuvio'));
  assert.ok(!f.avvisi.some(a => a.codice === 'larghezzaNonTorna')); // dal lato del displuvio si taglia comunque
});

test('displuvio a sinistra, frontone a destra', () => {
  // (6420 − 194 − 0,8025 × punta) / 214, in su.
  const f = tetto({ frontoni: true, falde: [trapezio(3210)] }).falde[0];
  assert.deepEqual(f.tegoleFile, [30, 28, 27, 26, 25, 23, 22, 21, 19, 18, 17, 15]); // 271
  assert.deepEqual([f.tegole, f.frontoniSinistra, f.frontoniDestra], [271, 0, 12]);
});

test('padiglione da una parte sola: frontoni solo sui lati dritti', () => {
  const r = tetto({ frontoni: true, colmo: 3210, falde: [trapezio(0), trapezio(3210), TRIANGOLO] });
  // 267 + 271 + 202 = 740 → 123,3 → 124 pacchi. Frontoni 12 e 12 → 6 + 6 pacchi. Displuvi 2.
  assert.deepEqual([r.conto.tegole.pezzi, r.conto.tegole.pacchi], [740, 124]);
  assert.deepEqual(r.conto.frontoneSinistra, { pezzi: 12, pacchi: 6 });
  assert.deepEqual(r.conto.frontoneDestra, { pezzi: 12, pacchi: 6 });
  assert.equal(r.quantita.displuvi.numero, 2);
  assert.match(JSON.stringify(r.cantiere[0]), /30 \(29 tegole \+ 1 frontone sinistro\)/);
  assert.match(JSON.stringify(r.cantiere[1]), /31 \(30 tegole \+ 1 frontone destro\)/);
  assert.doesNotMatch(JSON.stringify(r.cantiere[2]), /frontone/);
});

test('falda a punta con un lato dritto: in alto resta solo il frontone', () => {
  // Triangolo 4,00 × 2,14 dritto a sinistra: larghezza in alto 2140 × (1 − punta/4000).
  // Ultima punta 3770: larga 123, meno del frontone (252): zero tegole, un frontone. Alla 3425: 308 − 252 = 56 → 1.
  const f = tetto({ frontoni: true, falde: [{ lunghezza: 4000, larghezza: 2140, larghezzaColmo: 0, rientroSinistra: 0, ...senzaSporti }] }).falde[0];
  assert.deepEqual(f.tegoleFile.slice(-2), [1, 0]);
  assert.equal(f.frontoniSinistra, 12);
  // Già in gronda più stretta del frontone: errore.
  assert.throws(() => tetto({ frontoni: true, falde: [{ lunghezza: 4000, larghezza: 200, larghezzaColmo: 100, rientroSinistra: 0, ...senzaSporti }] }), /troppo stretta/);
});

test('displuvi e frontoni: manca solo il dato che serve davvero', () => {
  const senzaDestro = { ...pada, largFrontoneDestra: null };
  const conto = falda => calcolaTetto({ pendenzaPerc: 58, frontoni: true, colmo: 0, falde: [falda] }, senzaDestro, regoleFile);
  assert.ok(conto(trapezio(0)).conto.tegole.pezzi > 0); // il lato destro è un displuvio
  assert.throws(() => conto(trapezio(3210)), /frontone destro/);
});

// ---- Casa che finisce prima del colmo ----
test('casa che finisce prima del colmo: sotto un lato dritto con lo sporto', () => {
  // Falda 4,00 × 3,00, colmo 0,40, dritta a sinistra con 50 cm di sporto, 40 cm di gronda. Rientro 0,65 mm per mm.
  // La casa finisce dove la falda è larga 50 cm: (3000 − 500)/0,65 = 3846 mm. In basso è larga 3000 − 260 − 500 = 2240.
  // Triangolo 2,24 × 3,446 / 2 = 3,86 m².
  const q = tetto({ falde: [{ lunghezza: 4000, larghezza: 3000, larghezzaColmo: 400, rientroSinistra: 0, sportoGronda: 400, sportoSinistra: 500, sportoDestra: 0 }] }).quantita;
  assert.equal(q.isolante[0].superficieMq.toFixed(3), '3.860');
  // Specchiata: uguale.
  const m = tetto({ falde: [{ lunghezza: 4000, larghezza: 3000, larghezzaColmo: 400, rientroSinistra: 2600, sportoGronda: 400, sportoSinistra: 0, sportoDestra: 500 }] }).quantita;
  assert.equal(m.isolante[0].superficieMq.toFixed(3), '3.860');
});

test('casa che finisce prima del colmo: sporto anche in alto', () => {
  // Falda 6,00 × 8,56: meno 1,00 in gronda e 0,80 al colmo = 4,20 × 8,56 = 35,952 m². Il secondo strato resta intero: 51,36.
  const f = { lunghezza: 6000, larghezza: 8560, sportoGronda: 1000, sportoSinistra: 0, sportoDestra: 0 };
  const q = sportoColmo => tetto({ falde: [{ ...f, sportoColmo }] }).quantita.isolante.map(s => +s.superficieMq.toFixed(3));
  assert.deepEqual(q(800), [35.952, 51.36]);
  assert.deepEqual(q(0), q(undefined));
  assert.throws(() => q(5000), /sporti/);
  assert.throws(() => q(-1), /sporto/);
  // Trapezio: in alto si toglie la parte stretta. 4,00 × 6,42 → 3,21; via 1,00 in alto: larga 4012,5 a quota 3000.
  const t = tetto({ falde: [{ ...trapezio(0), sportoColmo: 1000 }] }).quantita.isolante[0].superficieMq;
  assert.ok(Math.abs(t - 15.64875) < 1e-9); // (6,42 + 4,0125) / 2 × 3
});

test('ufficio: un frontone solo si vede, a destra o a sinistra', () => {
  const voci = rientro => tetto({ frontoni: true, falde: [trapezio(rientro)] }).ufficio.map(x => x[0]).filter(x => /Frontone/.test(x));
  assert.deepEqual(voci(3210), ['Frontone destra']);
  assert.deepEqual(voci(0), ['Frontone sinistra']);
});

test('«Come è calcolato»: ogni riga dell\'ufficio ha la sua spiegazione, coi numeri del motore', () => {
  const { spiega } = require('../motore/spiega.js');
  const { leggiRegole } = require('../motore/tegole.js');
  const { TETTI } = require('../crea_prova.js');
  const regole = leggiRegole(regoleFile);
  for (const { titolo, ...t } of [...TETTI, { titolo: 'mezzo padiglione', pendenzaPerc: 58, frontoni: true, colmo: 3210, falde: [trapezio(0), trapezio(3210), TRIANGOLO] }]) {
    const r = calcolaTetto(t, pada, regoleFile);
    for (const riga of r.ufficio) {
      const testo = spiega(riga[0], r, regole);
      assert.ok(testo.length > 15, `${titolo}: ${riga[0]}`);
      assert.doesNotMatch(testo, /°|undefined|NaN|null|\[object/, `${titolo}: ${riga[0]}`);
    }
  }
  const r = calcolaTetto((({ titolo, ...t }) => t)(TETTI[0]), pada, regoleFile);
  assert.match(spiega('Tegole da posare', r, regole), /Falda nord: 17 file × 48 tegole = 816/);
  assert.match(spiega('Tegole da ordinare', r, regole), /1632 \+ 49 = 1681.*pacchi da 6.*281/i);
  const pad = calcolaTetto((({ titolo, ...t }) => t)(TETTI[3]), pada, regoleFile);
  assert.match(spiega('Riserva di controlistoni dei displuvi 3 %', pad, regole), /3 % di 10 barre.*: 1\./);
  assert.match(spiega('Listone 6×6 dei displuvi da ordinare', pad, regole), /5 \+ 1 = 6/);
  assert.match(spiega('Listone di colmo da ordinare', r, regole), /3 \+ 1 = 4/);
  assert.throws(() => spiega('Riga inventata', r, regole), /Riga inventata/);
});

test('la bozza è aggiornata, usa il motore com\'è e non va in rete', () => {
  const fs = require('node:fs'), path = require('node:path');
  const { pagina } = require('../crea_bozza.js');
  const salvata = fs.readFileSync(path.join(__dirname, '..', 'bozza.html'), 'utf8');
  assert.ok(salvata === pagina(), 'rilanciare: node nuova/crea_bozza.js');
  for (const m of ['forma', 'tegole', 'quantita', 'tetto', 'spiega']) {
    assert.ok(salvata.includes(fs.readFileSync(path.join(__dirname, '..', 'motore', `${m}.js`), 'utf8')), m);
  }
  assert.doesNotMatch(salvata, /https?:\/\/(?!www\.w3\.org)|°|localStorage|fetch\(/);
  assert.match(salvata, /BOZZA — non usare in cantiere/);
});
