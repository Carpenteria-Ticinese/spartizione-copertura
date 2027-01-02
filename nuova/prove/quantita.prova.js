// Prove del motore quantità:  node --test nuova/prove/*.prova.js
// I conti sono fatti a mano e scritti qui.
const test = require('node:test');
const assert = require('node:assert/strict');
const { spartisciFalda, leggiRegole } = require('../motore/tegole.js');
const { calcolaQuantita, tagliaBarre, contaPannelli, contaRotoli } = require('../motore/quantita.js');
const pada = require('../dati/tegole.json').tegole.find(t => t.id === 'zz-pada');
const regoleFile = require('../dati/regole.json');

const quantita = (falde, modifiche = {}, colmo = falde[0].larghezza) => {
  // Conti fatti con lo stacco misurato al listone: la scelta non cambia il modo di contare il legno.
  const R = leggiRegole(regoleFile, { riferimentoColmo: 'listone', ...modifiche });
  return calcolaQuantita({
    colmo,
    falde: falde.map(f => ({
      ...spartisciFalda({ pendenzaPerc: 58, frontoni: false, ...f }, pada, R),
      sportoGronda: 0, sportoSinistra: 0, sportoDestra: 0, ...f,
    })),
  }, R);
};
// Falda A: 6,00 × 10,00 m = 60 m², 17 file. Casa sotto: 5,00 × 8,40 m.
const A = { lunghezza: 6000, larghezza: 10000, sportoGronda: 1000, sportoSinistra: 800, sportoDestra: 800 };

test('controlistoni, viti e gommini della falda A', () => {
  // 10000/600 = 16,7 → 17 spazi → 18 controlistoni da 6 m = 108 m.
  // Barre da 5 m con riuso: 5+1, 4+2, 3+3, 2+4, 1+5 → 5 file con 6 barre. 18 file: 6+6+6 + (2+1+1) = 22 barre.
  // Viti: (pezzo − 250)/800 in su + 1 → 5 m: 7, 4 m: 6, 3 m: 5, 2 m: 4, 1 m: 2.
  // 5 file: 9+10+10+10+9 = 48. In tutto 3×48 + 9+10+10 = 173. Un gommino per vite.
  const q = quantita([A]);
  assert.deepEqual(q.controlistoni, { file: 18, metri: 108, barre: 22, lunghezzaBarra: 5000, riserva: 1, daOrdinare: 23, pacchi: 4 });
  assert.equal(q.viti, 173);
  assert.equal(q.gommini, 173);
});

test('gommini: passo 85 cm o numero deciso da Umberto', () => {
  // Con 850: 5 m: 5,6→6+1 = 7; 4 m: 4,4→5+1 = 6; 3 m: 3,2→4+1 = 5; 2 m: 2,06→3+1 = 4; 1 m: 2. Uguale: 173.
  assert.equal(quantita([A], { gomminiPasso: 850 }).gommini, 173);
  // Con 1200: 5 m: 4+1 = 5; 1 m: 1+1 = 2; 4 m: 3,1→4+1 = 5; 2 m: 1,5→2+1 = 3; 3 m: 2,3→3+1 = 4.
  // 5 file: 7+8+8+8+7 = 38; in tutto 114 + 7+8+8 = 137. Le viti non cambiano.
  const q = quantita([A], { gomminiPasso: 1200 });
  assert.equal(q.gommini, 137);
  assert.equal(q.viti, 173);
  assert.equal(quantita([A], { gomminiNumero: 150 }).gommini, 150);
});

test('listoni della falda A: le giunte cadono sui controlistoni', () => {
  // 17 file × 10 m = 170 m. Una barra da 5 m arriva all'8° controlistone (4,80 m).
  // Fila 1: 4,8 + 4,8 + 0,4 → 3 barre, avanzo 4,6. File 2–8: avanzo + 2 barre. 8 file = 17 barre.
  // 17 file = 17 + 17 + 3 = 37 barre (dividere i metri per 5 darebbe 34: scarso).
  // Chiodi: 17 × 18 = 306 incroci. Ogni fila è fatta di 3 pezzi, cioè 2 giunte, e alla giunta i chiodi sono 2: 306 + 17 × 2 = 340. Regola: 60 × 3 + 10 % = 198 m, cioè 28 più del vero.
  const q = quantita([A]);
  assert.equal(q.listoni.metri, 170);
  assert.equal(q.listoni.barre, 37);
  assert.equal(q.listoni.metriRegola, 198);
  assert.equal(q.listoni.differenzaRegola, 28);
  assert.equal(q.chiodi, 340);
  assert.equal(q.listoni.giunte, 34);
});

test('listoni con barre da 4 m', () => {
  // 6 m di larghezza, controlistoni ogni 60. Barra 4 m arriva a 3,60; seconda: 2,40, avanzo 1,60.
  // Fila 2: 1,60 → 1,20; poi 4 m → 4,80; poi 1,20, avanzo 2,80. Fila 3: 2,40; poi 3,60 giusti, avanzo 0,40 perso.
  // 3 file: 2 + 2 + 1 = 5 barre.
  // Falda 1,12 m: spazio 735,3 → 2 passi (690 ≤ 705,3) → 3 file.
  const q = quantita([{ lunghezza: 1120, larghezza: 6000 }], { barraListoni: 4000 });
  assert.equal(q.listoni.metri, 18);
  assert.equal(q.listoni.barre, 5);
});

test('listone di colmo: una volta sola, anche con due falde', () => {
  const q = quantita([A, A], {}, 10000);
  assert.deepEqual(q.listoneColmo, { metri: 10, barre: 2, lunghezzaBarra: 5000, riserva: 1, daOrdinare: 3 });
});

test('barre: mai un pezzo sotto il minimo', () => {
  // 5,10 m con barre da 5: non 5,00 + 0,10 ma 4,50 + 0,60.
  assert.deepEqual(tagliaBarre([5100], 5000, 600), { barre: 2, pezzi: [4500, 600] });
  assert.deepEqual(tagliaBarre([300, 300], 5000, 600), { barre: 1, pezzi: [300, 300] });
});

test('barre: bastano sempre e i pezzi rifanno la lunghezza', () => {
  for (let L = 700; L < 16000; L += 137) for (const barra of [4000, 5000]) {
    const { barre, pezzi } = tagliaBarre(Array(9).fill(L), barra, 600);
    const somma = pezzi.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(somma - 9 * L) < 1e-6);
    assert.ok(barre * barra >= somma && pezzi.every(p => p >= 600 - 1e-6 && p <= barra), `${L}`);
  }
});

test('isolante a due strati della falda A', () => {
  // Strato 2, tutta: 10 file da 60 cm × 10 m. 3 file = 25 pannelli (9 + 8 + 8). 10 file = 75 + 9 = 84. (60/0,72 = 83,3)
  // Strato 1, casa 5,00 × 8,40: 8 file × 7 = 56; resta una striscia da 20 cm: da 1 pannello ne escono 3 → 7/3 → 3. In tutto 59.
  const q = quantita([A]);
  assert.deepEqual(q.isolante.map(s => [s.dove, s.superficieMq, s.pannelli]), [['casa', 42, 59], ['tutta', 60, 84]]);
});

test('isolante: i pannelli coprono sempre la superficie', () => {
  for (let l = 900; l < 9000; l += 211) for (let w = 1300; w < 15000; w += 397) {
    assert.ok(contaPannelli({ lunghezza: l, larghezza: w }, leggiRegole(regoleFile)) * 0.72 >= (l * w) / 1e6 - 1e-9, `${l}×${w}`);
  }
});

test('teli della falda A', () => {
  // Striscia 10 + 0,25 + 0,25 = 10,50 m. Altezza 6,50: (6,50 − 0,10)/1,40 = 4,6 → 5 strisce.
  // In un rotolo da 50 m ne stanno 4 (avanzo 8 m: non si usa). 5 strisce → 2 rotoli.
  const q = quantita([A]);
  assert.deepEqual(q.teloSottotetto, { strisce: 5, rotoli: 2 });
  assert.deepEqual(q.frenoVapore, { strisce: 5, rotoli: 2 });
  // Solo casa: striscia 8,90; (5,50 − 0,10)/1,40 = 3,9 → 4 strisce, 5 per rotolo → 1.
  assert.deepEqual(quantita([A], { frenoVaporeDove: 'casa' }).frenoVapore, { strisce: 4, rotoli: 1 });
});

test('teli: due falde insieme usano il rotolo già aperto solo per strisce intere', () => {
  // 10 strisce da 10,50 → 4 per rotolo → 3 rotoli (non 2 + 2).
  assert.deepEqual(quantita([A, A]).teloSottotetto, { strisce: 10, rotoli: 3 });
});

test('telo più lungo del rotolo: si giunta con il sormonto', () => {
  // Falda larga 59,50 → striscia 60 m = 50 + 10,10 (10 + 0,10 di sormonto). Altezza 2,90: 2 strisce.
  // 2 rotoli interi + 2 pezzi da 10,10 in un altro → 3.
  assert.deepEqual(contaRotoli([{ lunghezza: 2400, larghezza: 59500 }], leggiRegole(regoleFile)), { strisce: 2, rotoli: 3 });
});

test('ganci paraneve: m² del tetto × 2, sul totale', () => {
  assert.equal(quantita([A]).ganciParaneve, 120);
  // 4,00 × 6,42 = 25,68 m²; due falde 51,36 → 102,7 → 103.
  const B = { lunghezza: 4000, larghezza: 6420 };
  assert.equal(quantita([B, B]).ganciParaneve, 103);
});

test('ingressi sbagliati: messaggio chiaro', () => {
  assert.throws(() => quantita([{ ...A, sportoGronda: 6000 }]), /sporti/);
  assert.throws(() => quantita([{ ...A, sportoGronda: undefined }]), /sporto/);
  assert.throws(() => quantita([{ ...A, sportoSinistra: -1 }]), /sporto/);
  assert.throws(() => quantita([A], {}, NaN), /colmo/);
  assert.throws(() => calcolaQuantita({ colmo: 0, falde: [{ ...A, larghezza: '10000', file: 17 }] }, leggiRegole(regoleFile)), /larghezza/);
  assert.throws(() => calcolaQuantita({ colmo: 0, falde: [A] }, leggiRegole(regoleFile)), /file/);
  assert.throws(() => tagliaBarre([3400], 3000, 2000), /metà/);
  assert.throws(() => tagliaBarre([3400], 0, 0), /barra/);
  assert.throws(() => quantita([A], { strati: ['tetto'] }), /strati/);
  assert.throws(() => quantita([A], { frenoVaporeDove: '' }), /frenoVaporeDove/);
});

test('ultimo controlistone: mai attaccato a quello prima', () => {
  // 6,02 m: uno a 6,00 e uno a 6,02 si accavallano. Ne bastano 11, l'ultimo sul bordo.
  assert.equal(quantita([{ lunghezza: 3850, larghezza: 6020 }]).controlistoni.file, 11);
  assert.equal(quantita([{ lunghezza: 3850, larghezza: 6060 }]).controlistoni.file, 12); // 6 cm: ci sta
  assert.equal(quantita([{ lunghezza: 6000, larghezza: 9620 }]).controlistoni.file, 17);
  // Con la distanza minima a 0 ne aggiunge sempre uno.
  assert.equal(quantita([{ lunghezza: 6000, larghezza: 9620 }], { distanzaMinimaControlistoni: 0 }).controlistoni.file, 18);
});

test('ogni regola cambiata cambia il conto (falda A)', () => {
  // Barre da 4 m: 4+2 e 2+4 → 2 file con 3 barre → 27. Viti 6+4+4+6 = 20 ogni 2 file → 180.
  let q = quantita([A], { barraControlistoni: 4000 });
  assert.equal(q.controlistoni.barre, 27);
  assert.equal(q.viti, 180);
  // Pezzo minimo 1,20: 4,8+1,2 | 3,8+2,2 | 2,8+3,2 | 1,8+4,2 → 4 file con 5 barre. 18 file: 20 + 2 + 1 = 23.
  assert.equal(quantita([A], { pezzoMinimo: 1200 }).controlistoni.barre, 23);
  // Interasse 50: 10/0,5 = 20 → 21 file; incroci 17 × 21 = 357. La barra da 5 m arriva giusta a metà: 1 giunta per fila → 357 + 17 = 374.
  q = quantita([A], { interasseControlistoni: 500 });
  assert.equal(q.controlistoni.file, 21);
  assert.equal(q.chiodi, 374);
  // Viti ogni 40: 5 m 13, 4 m 11, 3 m 8, 2 m 6, 1 m 3 → file 16, 17, 16, 17, 16 = 82; 3 × 82 + 16 + 17 + 16 = 295.
  assert.equal(quantita([A], { passoViti: 400 }).viti, 295);
  // Barra 5 m, passo 95: con 12,5 dalla testa 4,75/0,95 = 5 → 6 viti; con 10 dalla testa 5,05 → 7. Due file.
  const B = { lunghezza: 5000, larghezza: 600 };
  assert.equal(quantita([B], { passoViti: 950 }).viti, 12);
  assert.equal(quantita([B], { passoViti: 950, vitiDallaTesta: 100 }).viti, 14);
  assert.equal(quantita([A], { chiodiPerIncrocio: 2 }).chiodi, 612);
  // 1 anche alla giunta: 306. 3 alla giunta: 272 + 34 × 3 = 374.
  assert.equal(quantita([A], { chiodiPerGiunta: 1 }).chiodi, 306);
  assert.equal(quantita([A], { chiodiPerGiunta: 3 }).chiodi, 374);
  assert.equal(quantita([A], { ganciPerMq: 3 }).ganciParaneve, 180);
  assert.equal(quantita([A], { gomminiNumero: 0 }).gommini, 0);
  // Un solo strato, pannelli 50×100: 12 file × 10 = 120.
  q = quantita([A], { strati: ['tutta'], pannelloLungo: 1000, pannelloCorto: 500 });
  assert.deepEqual(q.isolante.map(s => s.pannelli), [120]);
  // Pezzo minimo di pannello 50: fila 1 = 7 + uno da 110 + uno da 50 → 9 (avanzo 70); fila 2 → 8. 5 × 17 = 85.
  assert.equal(quantita([A], { pannelloMinimo: 500 }).isolante[1].pannelli, 85);
  // Listone di colmo in barre da 4 m: 10/4 → 3. Tetto senza listone di colmo: 0.
  assert.equal(quantita([A], { barraColmo: 4000 }).listoneColmo.barre, 3);
  assert.equal(quantita([A], {}, 0).listoneColmo.barre, 0);
});

test('teli: casi al limite', () => {
  const R = leggiRegole(regoleFile);
  // Altezza 1,20 + 0,50 = 1,70 → (1,70 − 0,10)/1,40 = 1,14 → 2 strisce.
  assert.equal(contaRotoli([{ lunghezza: 1200, larghezza: 1000 }], R).strisce, 2);
  // Striscia 100 m = 50 + 50 + 0,20 (due sormonti). 2 strisce: 4 rotoli interi + 1 per i pezzetti.
  assert.equal(contaRotoli([{ lunghezza: 2400, larghezza: 99500 }], R).rotoli, 5);
  // Strisce 20, 20, 30, 30: messe bene fanno 30+20 e 30+20 → 2 rotoli.
  assert.equal(contaRotoli([{ lunghezza: 2400, larghezza: 19500 }, { lunghezza: 2400, larghezza: 29500 }], R).rotoli, 2);
});

test('pezzo minimo di pannello a 0: si riusa ogni avanzo, senza bloccarsi', () => {
  // Strato 2 della falda A: 10 file × 10 m = 100 m / 1,20 = 83,3 → 84.
  assert.equal(quantita([A], { pannelloMinimo: 0 }).isolante[1].pannelli, 84);
});

test('riserva di legno 3 %, pacchi da 8 listoni e da 6 controlistoni', () => {
  // Listoni: 37 barre; 3 % = 1,11 → 2; 39 → 5 pacchi da 8. Controlistoni: 22; 0,66 → 1; 23 → 4 pacchi da 6.
  const q = quantita([A]);
  assert.deepEqual([q.listoni.barre, q.listoni.riserva, q.listoni.daOrdinare, q.listoni.pacchi], [37, 2, 39, 5]);
  assert.deepEqual([q.controlistoni.barre, q.controlistoni.riserva, q.controlistoni.daOrdinare, q.controlistoni.pacchi], [22, 1, 23, 4]);
  const z = quantita([A], { riservaLegno: 0, listoniPerPacco: 10, controlistoniPerPacco: 5 });
  assert.deepEqual([z.listoni.riserva, z.listoni.daOrdinare, z.listoni.pacchi, z.controlistoni.pacchi], [0, 37, 4, 5]);
  // Listone di colmo: 10 m = 2 barre; 0,06 → 1; 3. Senza pacchi. Se il colmo non c'è, niente riserva.
  assert.deepEqual([q.listoneColmo.barre, q.listoneColmo.riserva, q.listoneColmo.daOrdinare, q.listoneColmo.pacchi], [2, 1, 3, undefined]);
  assert.equal(quantita([A], {}, 0).listoneColmo.daOrdinare, 0);
});
