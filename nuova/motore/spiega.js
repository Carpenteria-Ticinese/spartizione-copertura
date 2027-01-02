// «Come è calcolato»: una frase per ogni riga dell'ufficio. Qui non si calcola niente:
// si mettono in parole i numeri già usciti dal motore.
'use strict';

const { cm, perc } = require('./tegole.js');

const n = (x, decimali = 0) => x.toFixed(decimali).replace('.', ',');
const metri = mm => `${String(mm / 1000).replace('.', ',')} m`;

const pacchi = (conto, pezzi) => (conto.manca ? `Manca il dato: ${conto.manca}.` : `Pacchi da ${pezzi}, arrotondati in su: ${conto.pacchi}.`);
const perFalda = (falde, testo) => falde.map(f => `${f.nome}: ${testo(f)}`).join('. ');

// Di quale legno parla la riga.
function legno(r, voce) {
  const contro = /controlistoni/i.test(voce);
  if (/displuvi/.test(voce)) return contro ? r.quantita.displuvi.controlistoni : r.quantita.displuvi.listone;
  if (/colmo/.test(voce)) return r.quantita.listoneColmo;
  return contro ? r.quantita.controlistoni : r.quantita.listoni;
}

const SPIEGAZIONI = [
  [/^Superficie del tetto/, r => `Superficie di ogni falda, misurata sul tetto. ${perFalda(r.falde, f => `${n(f.superficieMq, 2)} m²`)}.`],
  [/^Tegole da posare/, r => `${perFalda(r.falde, f => (f.displuvi
    ? `fila per fila ${f.tegoleFile.join(' + ')} = ${f.tegole}`
    : `${f.file} file × ${f.tegolePerFila} tegole = ${f.tegole}`))}.`],
  [/^Riserva di tegole/, (r, g) => `${perc(g.riservaTegole)} di ${r.conto.tegole.pezzi} tegole, arrotondato in su: ${r.conto.tegole.riserva}.`],
  [/^Tegole da ordinare/, r => `Da posare + riserva: ${r.conto.tegole.pezzi} + ${r.conto.tegole.riserva} = ${r.conto.tegole.totale}. ${pacchi(r.conto.tegole, r.tegola.pzPacco)}`],
  [/^Frontone sinistra/, r => `Un frontone per ogni fila, sui lati dritti. ${perFalda(r.falde, f => f.frontoniSinistra)}. ${pacchi(r.conto.frontoneSinistra, r.tegola.pzPaccoFrontone)}`],
  [/^Frontone destra/, r => `Un frontone per ogni fila, sui lati dritti. ${perFalda(r.falde, f => f.frontoniDestra)}. ${pacchi(r.conto.frontoneDestra, r.tegola.pzPaccoFrontone)}`],
  [/^Doppio bordo/, r => `Uno per fila, accanto al frontone sinistro, dove la larghezza non torna senza. ${perFalda(r.falde, f => f.doppiBordi)}. ${pacchi(r.conto.doppioBordo, r.tegola.pzPaccoDoppioBordo)}`],
  [/^Listoni$/, (r, g) => `Un listone per ogni fila di tegole. Le giunte cadono sempre su un controlistone: per questo servono più barre che metri diviso ${n(g.barraListoni / 1000, Number.isInteger(g.barraListoni / 1000) ? 0 : 1)}.`],
  [/^Controlistoni$/, (r, g) => `Uno ogni ${cm(g.interasseControlistoni)} e uno sul bordo: ${r.quantita.controlistoni.file} in tutto. Un avanzo più corto di ${cm(g.pezzoMinimo)} non si riusa.`],
  [/^Riserva di (listoni|controlistoni|listone)/, (r, g, voce) => {
    const x = legno(r, voce);
    return `${perc(g.riservaLegno)} di ${x.barre} barre, arrotondato in su: ${x.riserva}.`;
  }],
  [/^(Listoni|Controlistoni|Listone).* da ordinare/, (r, g, voce) => {
    const x = legno(r, voce);
    const perPacco = x === r.quantita.listoni ? g.listoniPerPacco : g.controlistoniPerPacco;
    return `Barre + riserva: ${x.barre} + ${x.riserva} = ${x.daOrdinare}.${x.pacchi === undefined ? '' : ` Pacchi da ${perPacco}, arrotondati in su: ${x.pacchi}.`}`;
  }],
  [/^Listone di colmo/, (r, g) => `Lunghezza del colmo in barre da ${metri(g.barraColmo)}, arrotondata in su.`],
  [/^Viti dei controlistoni/, (r, g) => `Su ogni pezzo: una ogni ${cm(g.passoViti)} al massimo, la prima e l'ultima a ${cm(g.vitiDallaTesta)} dalla testa.`],
  [/^Gommini/, (r, g) => (g.gomminiNumero !== null ? 'Numero deciso a mano.'
    : g.gomminiPasso ? `Su ogni pezzo: uno ogni ${cm(g.gomminiPasso)} al massimo.` : 'Un gommino per ogni vite dei controlistoni.')],
  [/^Chiodi dei listoni/, (r, g) => `${g.chiodiPerIncrocio} per ogni incrocio fra listone e controlistone, ${g.chiodiPerGiunta} dove si giuntano due listoni (${r.quantita.listoni.giunte} giunte).`],
  [/^Isolante strato/, (r, g, voce) => {
    const s = r.quantita.isolante.find(x => voce.endsWith(` ${x.strato}`));
    return `Pannelli da ${cm(g.pannelloLungo)} × ${cm(g.pannelloCorto)} ${s.dove === 'casa' ? 'solo sopra la casa, senza sporti' : 'su tutta la falda'}. Gli avanzi si riusano se sono almeno ${cm(g.pannelloMinimo)}.`;
  }],
  [/^(Telo sottotetto|Freno vapore)/, (r, g) => `Strisce con ${cm(g.teloSormonto)} di sormonto e ${cm(g.teloInPiu)} in più per lato. Rotolo ${metri(g.rotoloLarghezza)} × ${metri(g.rotoloLunghezza)}. Un avanzo che non basta per una striscia intera non si usa.`],
  [/^Ganci paraneve/, (r, g) => `${n(r.quantita.superficieMq, 2)} m² × ${n(g.ganciPerMq)}, arrotondato in su.`],
  [/^Controllo listoni/, (r, g) => `Regola di controllo: m² × ${n(g.listoniMetriPerMq)} + ${perc(g.listoniPiu)}. Il conto vero, dal passo, è ${n(r.quantita.listoni.metri, 1)} m.`],
  [/larghezza$/, () => 'Con i frontoni la larghezza non torna con tegole intere. Il conto usa la soluzione che copre tutto.'],
  [/^Controlistoni dei displuvi/, (r, g) => `Un controlistone per falda lungo ogni displuvio, ${cm(g.tagliObliqui)} in più a pezzo per i tagli obliqui.`],
  [/dei displuvi$/, (r, g, voce) => (/^Listone/.test(voce)
    ? `Un listone per ogni displuvio (${r.quantita.displuvi.numero}), ${cm(g.tagliObliqui)} in più a pezzo per i tagli obliqui.`
    : 'Metri veri dei displuvi. Il numero delle tegole di colmo non è ancora calcolato.')],
];

function spiega(voce, risultato, regole) {
  const trovata = SPIEGAZIONI.find(([quale]) => quale.test(voce));
  if (!trovata) throw new Error(`Manca la spiegazione di «${voce}»`);
  return trovata[1](risultato, regole, voce);
}

module.exports = { spiega };
