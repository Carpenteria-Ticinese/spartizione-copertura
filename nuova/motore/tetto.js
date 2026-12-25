// Il tetto intero: spartisce ogni falda, somma tutto e prepara le due uscite.
'use strict';

const { leggiRegole, lunghezzaDaPianta, spartisciFalda, contaTegole, cm, perc } = require('./tegole.js');
const { calcolaQuantita } = require('./quantita.js');

const numero = (x, decimali = 0) => x.toFixed(decimali).replace('.', ',');

// tetto = { pendenzaPerc, frontoni, colmo, falde: [{ nome, lunghezza | lunghezzaInPianta, larghezza,
//           larghezzaColmo, rientroSinistra, sportoGronda, sportoSinistra, sportoDestra, pendenzaPerc }] }
function calcolaTetto(tetto, tegola, regoleFile, modifiche = {}) {
  if (!Array.isArray(tetto.falde) || !tetto.falde.length) throw new Error('Manca almeno una falda');
  const regole = leggiRegole(regoleFile, modifiche);
  const falde = tetto.falde.map((f, i) => {
    const nome = f.nome ?? `Falda ${i + 1}`;
    if (f.lunghezza !== undefined && f.lunghezzaInPianta !== undefined) {
      throw new Error(`${nome}: scrivere la lunghezza sul tetto oppure in pianta, non tutte e due`);
    }
    const pendenzaPerc = f.pendenzaPerc ?? tetto.pendenzaPerc;
    const lunghezza = f.lunghezzaInPianta === undefined ? f.lunghezza : lunghezzaDaPianta(f.lunghezzaInPianta, pendenzaPerc);
    const misure = { ...f, nome, lunghezza, pendenzaPerc, frontoni: tetto.frontoni };
    return { ...misure, ...spartisciFalda(misure, tegola, regole) };
  });
  const conto = contaTegole(falde, tegola, regole);
  const quantita = calcolaQuantita({ falde, colmo: tetto.colmo }, regole);
  return { falde, conto, quantita, cantiere: falde.map(uscitaCantiere), ufficio: uscitaUfficio(conto, quantita) };
}

// Uscita per il cantiere: una falda, righe [voce, valore].
function uscitaCantiere(f) {
  const passi = f.gruppiPassi.map(g => `${g.quanti} × ${cm(g.passo)}`).join(' + ') || 'una fila sola';
  const righe = [
    ['Falda', `${cm(f.lunghezza)} sul tetto × ${cm(f.larghezza)} in gronda, pendenza ${perc(f.pendenzaPerc)}`],
    ['File', numero(f.file)],
    ['Passo dei listoni, dalla gronda', passi],
    ['Primo listone', `${cm(f.posizioniListoni[0])} dal filo dell'asse conica`],
    ['Stacco dal listone di colmo', cm(f.staccoColmo)],
    ['Colonne in gronda', f.frontoni ? `${f.colonne} (${f.tegolePerFila} tegole + 2 frontoni)` : numero(f.colonne)],
    ['Taglio ultima fila', f.taglioUltimaFila ? `${cm(f.taglioUltimaFila)} in alto` : 'nessuno'],
    ['Taglio ultima colonna', f.displuvi ? 'lungo i displuvi' : f.taglioColonna ? cm(f.taglioColonna) : 'nessuno'],
    ['Segni dei listoni dal filo dell\'asse conica', f.posizioniListoni.map(p => cm(p).replace(' cm', '')).join(' · ') + ' cm'],
  ];
  return { nome: f.nome, righe, avvisi: f.avvisi.map(a => a.testo) };
}

// Uscita per l'ufficio: righe [voce, quantità, unità, nota].
function uscitaUfficio(conto, q) {
  const pacchi = c => (c.manca ? `manca: ${c.manca}` : `${c.pacchi} pacchi`);
  const righe = [
    ['Superficie del tetto', numero(q.superficieMq, 2), 'm²', ''],
    ['Tegole', numero(conto.tegole.pezzi), 'pezzi', pacchi(conto.tegole)],
  ];
  if (conto.frontoneSinistra.pezzi) {
    righe.push(['Frontone sinistra', numero(conto.frontoneSinistra.pezzi), 'pezzi', pacchi(conto.frontoneSinistra)]);
    righe.push(['Frontone destra', numero(conto.frontoneDestra.pezzi), 'pezzi', pacchi(conto.frontoneDestra)]);
  }
  const barre = (nome, x) => [nome, numero(x.barre), `barre da ${numero(x.lunghezzaBarra / 1000)} m`, `${numero(x.metri, 1)} m`];
  righe.push(
    barre('Listoni', q.listoni),
    barre('Controlistoni', q.controlistoni),
    barre('Listone di colmo', q.listoneColmo),
    ['Viti dei controlistoni', numero(q.viti), 'pezzi', ''],
    ['Gommini', numero(q.gommini), 'pezzi', ''],
    ['Chiodi dei listoni', numero(q.chiodi), 'pezzi', ''],
    ...q.isolante.map(s => [`Isolante strato ${s.strato}`, numero(s.pannelli), 'pannelli',
      `${numero(s.superficieMq, 2)} m², ${s.dove === 'casa' ? 'solo sopra la casa' : 'tutta la superficie'}`]),
    ['Telo sottotetto', numero(q.teloSottotetto.rotoli), 'rotoli', `${q.teloSottotetto.strisce} strisce`],
    ['Freno vapore', numero(q.frenoVapore.rotoli), 'rotoli', `${q.frenoVapore.strisce} strisce`],
    ['Ganci paraneve', numero(q.ganciParaneve), 'pezzi', ''],
    ['Controllo listoni (m² × 3 + 10 %)', numero(q.listoni.metriRegola, 1), 'm', `differenza ${numero(q.listoni.differenzaRegola, 1)} m`],
  );
  return righe;
}

module.exports = { calcolaTetto };
