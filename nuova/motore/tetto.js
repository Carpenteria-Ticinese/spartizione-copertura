// Il tetto intero: spartisce ogni falda, somma tutto e prepara le due uscite.
'use strict';

const { leggiRegole, lunghezzaDaPianta, spartisciFalda, contaTegole, cm, misura, perc } = require('./tegole.js');
const { calcolaQuantita } = require('./quantita.js');

const numero = (x, decimali = 0) => x.toFixed(decimali).replace('.', ',');

// tetto = { pendenzaPerc, frontoni, colmo, primaFila e misuraColmo (facoltative, valgono solo per questo tetto), falde: [{ nome, lunghezza | lunghezzaInPianta, larghezza,
//           larghezzaColmo, rientroSinistra, sportoGronda, sportoSinistra, sportoDestra, sportoColmo, pendenzaPerc }] }
// sportoColmo (facoltativo): quanto la falda sporge oltre la casa dalla parte del colmo.
const CAMPI_TETTO = ['pendenzaPerc', 'frontoni', 'colmo', 'primaFila', 'misuraColmo', 'falde'];
const CAMPI_FALDA = ['nome', 'lunghezza', 'lunghezzaInPianta', 'larghezza', 'larghezzaColmo', 'rientroSinistra',
  'sportoGronda', 'sportoSinistra', 'sportoDestra', 'sportoColmo', 'pendenzaPerc'];

function calcolaTetto(tetto, tegola, regoleFile, modifiche = {}) {
  if (!Array.isArray(tetto.falde) || !tetto.falde.length) throw new Error('Manca almeno una falda');
  const estraneo = Object.keys(tetto).find(k => !CAMPI_TETTO.includes(k));
  if (estraneo) throw new Error(`Tetto: dato sconosciuto «${estraneo}»`);
  const regole = leggiRegole(regoleFile, modifiche);
  const falde = tetto.falde.map((f, i) => {
    const nome = f?.nome ?? `Falda ${i + 1}`;
    if (!f || typeof f !== 'object') throw new Error(`${nome}: mancano le misure`);
    const ignoto = Object.keys(f).find(k => !CAMPI_FALDA.includes(k));
    if (ignoto) throw new Error(`${nome}: dato sconosciuto «${ignoto}»`);
    if (f.lunghezza !== undefined && f.lunghezzaInPianta !== undefined) {
      throw new Error(`${nome}: scrivere la lunghezza sul tetto oppure in pianta, non tutte e due`);
    }
    const pendenzaPerc = f.pendenzaPerc ?? tetto.pendenzaPerc;
    try {
      const lunghezza = f.lunghezzaInPianta === undefined ? f.lunghezza : lunghezzaDaPianta(f.lunghezzaInPianta, pendenzaPerc);
      const misure = { ...f, nome, lunghezza, pendenzaPerc, frontoni: tetto.frontoni, primaFila: tetto.primaFila, misuraColmo: tetto.misuraColmo };
      return { ...misure, ...spartisciFalda(misure, tegola, regole) };
    } catch (errore) {
      throw new Error(`${nome}: ${errore.message}`);
    }
  });
  if (tetto.frontoni && falde.every(f => !f.frontoniSinistra && !f.frontoniDestra)) {
    throw new Error('Frontoni Sì, ma nessun lato dritto: questo tetto ha solo displuvi');
  }
  const conto = contaTegole(falde, tegola, regole);
  const quantita = calcolaQuantita({ falde, colmo: tetto.colmo }, regole);
  const dipende = tegola.passoMaxPendenza != null;
  // «tegola»: copia dei dati usati, così un calcolo salvato resta com'era anche se poi la tegola cambia.
  return { tegola: structuredClone(tegola), falde, conto, quantita, cantiere: falde.map(f => uscitaCantiere(f, regole, dipende)), ufficio: uscitaUfficio(falde, conto, quantita, regole) };
}

// Da dove si misura l'ultimo listone: dal centro del colmo (fabbricante) o dal listone di colmo (Umberto).
function rigaColmo(f, staccoDa) {
  const punta = f.larghezzaColmo === 0;
  const { origine, fabbricante, distanza, abbassato } = f.colmo;
  if (fabbricante === null) return [punta ? 'Stacco in punta' : staccoDa, `${cm(f.staccoColmo)} (${origine})`];
  const chi = abbassato > 0 ? `${origine} ${cm(fabbricante)}, abbassato di ${misura(abbassato)}` : origine;
  return [`${punta ? 'Punta' : 'Centro del colmo'} – bordo alto dell'ultimo listone`, `${cm(distanza)} (${chi})`];
}

// Uscita per il cantiere: una falda, righe [voce, valore].
function uscitaCantiere(f, regole, passoDipende) {
  const staccoDa = `Stacco fra listone di colmo e ${regole.riferimentoColmo === 'tegola' ? 'testa della tegola' : 'ultimo listone'}`;
  const doppio = f.doppioBordo ? ' + 1 doppio bordo accanto al frontone sinistro' : '';
  const scarto = f.scartoLarghezza;
  let larghezza = ['Taglio ultima colonna', f.displuvi ? 'lungo i displuvi' : f.taglioColonna ? cm(f.taglioColonna) : 'nessuno'];
  if (f.frontoni && !f.displuvi) {
    const gioco = Math.abs(scarto) < 0.5 ? 'giusta' : `${scarto > 0 ? 'aprire' : 'stringere'} le tegole di ${cm(Math.abs(scarto))} in tutto`;
    larghezza = ['Larghezza', f.larghezzaTorna ? `torna: ${gioco}` : 'non torna: vedi avviso'];
  }
  const pezzi = f.displuvi
    ? [f.frontoniSinistra && ' + 1 frontone sinistro', f.frontoniDestra && ' + 1 frontone destro'].filter(Boolean).join('')
    : f.frontoni ? ` + 2 frontoni${doppio}` : '';
  const passi = f.gruppiPassi.map(g => `${g.quanti} × ${cm(g.passo)}`).join(' + ') || 'una fila sola';
  const righe = [
    ['Falda', `${cm(f.lunghezza)} sul tetto × ${cm(f.larghezza)} in gronda, pendenza ${perc(f.pendenzaPerc)}`],
    ['File', numero(f.file)],
    ['Passo dei listoni, dalla gronda', passi],
    ['Primo listone', `${cm(f.posizioniListoni[0])} dal filo dell'asse conica (${f.originePrimaFila})`],
    rigaColmo(f, staccoDa),
    ['Colonne in gronda', pezzi ? `${f.colonne} (${f.tegolePerFila} tegole${pezzi})` : numero(f.colonne)],
    ['Taglio ultima fila', f.taglioUltimaFila ? `${cm(f.taglioUltimaFila)} in alto` : 'nessuno'],
    larghezza,
    ['Segni dei listoni dal filo dell\'asse conica', f.posizioniListoni.map(p => cm(p).replace(' cm', '')).join(' · ') + ' cm'],
  ];
  if (passoDipende) righe.splice(3, 0, ['Passo massimo a questa pendenza', cm(f.passoMax)]);
  if (f.displuvi) righe.splice(righe.findIndex(r => r[0] === 'Colonne in gronda') + 1, 0, [`Tegole per fila${f.frontoni && pezzi ? ' senza il frontone' : ''}, dalla gronda`, f.tegoleFile.join(' · ')]);
  return { nome: f.nome, righe, avvisi: f.avvisi.map(a => a.testo) };
}

// Uscita per l'ufficio: righe [voce, quantità, unità, nota].
function uscitaUfficio(falde, conto, q, regole) {
  const pacchi = c => (c.manca ? `manca: ${c.manca}` : `${c.pacchi} pacchi`);
  const righe = [
    ['Superficie del tetto', numero(q.superficieMq, 2), 'm²', ''],
    ['Tegole da posare', numero(conto.tegole.pezzi), 'pezzi', ''],
    [`Riserva di tegole ${perc(regole.riservaTegole)}`, numero(conto.tegole.riserva), 'pezzi', ''],
    ['Tegole da ordinare', numero(conto.tegole.totale), 'pezzi', pacchi(conto.tegole)],
  ];
  if (conto.frontoneSinistra.pezzi) righe.push(['Frontone sinistra', numero(conto.frontoneSinistra.pezzi), 'pezzi', pacchi(conto.frontoneSinistra)]);
  if (conto.frontoneDestra.pezzi) righe.push(['Frontone destra', numero(conto.frontoneDestra.pezzi), 'pezzi', pacchi(conto.frontoneDestra)]);
  if (conto.doppioBordo.pezzi) righe.push(['Doppio bordo', numero(conto.doppioBordo.pezzi), 'pezzi', pacchi(conto.doppioBordo)]);
  const barre = (nome, x) => [nome, numero(x.barre), `barre da ${String(x.lunghezzaBarra / 1000).replace('.', ',')} m`, `${numero(x.metri, 1)} m`];
  // Riserva su una riga sua, poi il totale con i pacchi.
  const legno = (nome, x, perPacco, prima = barre(nome, x)) => [
    prima,
    [`Riserva di ${nome.toLowerCase()} ${perc(regole.riservaLegno)}`, numero(x.riserva), barre(nome, x)[2], ''],
    [`${nome} da ordinare`, numero(x.daOrdinare), barre(nome, x)[2], perPacco ? `${x.pacchi} pacchi da ${perPacco}` : ''],
  ];
  righe.push(
    ...legno('Listoni', q.listoni, regole.listoniPerPacco),
    ...legno('Controlistoni', q.controlistoni, regole.controlistoniPerPacco),
    ...legno('Listone di colmo', q.listoneColmo),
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
  // Tegole e doppi bordi dipendono da come si aggiusta lo sporto: l'ufficio deve saperlo prima di ordinare.
  for (const f of falde) {
    const a = f.avvisi.find(x => x.codice === 'larghezzaNonTorna');
    if (a) righe.push([`⚠ ${f.nome}: larghezza`, '', '', a.testo]);
  }
  const d = q.displuvi;
  if (d) {
    const riga = (nome, x, nota) => {
      const [, quanto, unita, metri] = barre(nome, x);
      righe.push(...legno(nome, x, null, [nome, quanto, unita, `${metri}. DA CONFERMARE. Non sommato sopra${nota}`]));
    };
    if (d.controlistoni) riga('Controlistoni dei displuvi', d.controlistoni, `, neanche ${d.controlistoni.viti} viti con gommino`);
    if (d.listone) riga('Listone 6×6 dei displuvi', d.listone, '');
    righe.push(['⚠ Tegole di colmo dei displuvi', numero(d.metri, 1), 'm', `NON contate. Displuvi: ${d.numero}, giusto se ci sono tutte le falde del tetto`]);
  }
  return righe;
}

module.exports = { calcolaTetto };
