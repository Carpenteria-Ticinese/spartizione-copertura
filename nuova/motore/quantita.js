// Motore delle quantità: legno, viti, gommini, isolante, teli, ganci paraneve.
// Parte dalle falde già spartite da tegole.js. Misure in millimetri.
// Anche gli sporti si misurano sul tetto, non in pianta.
// Le regole arrivano da leggiRegole, che le ha già controllate.
'use strict';

const { rientri, controllaForma, bordiA, larghezzaA, lunghezzaA, latiDispluvio, superficieMq: mqFalda } = require('./forma.js');

const EPS = 1e-6;
const inSu = x => Math.max(0, Math.ceil(x - EPS));
const somma = numeri => numeri.reduce((a, b) => a + b, 0);

function esigi(condizione, messaggio) {
  if (!condizione) throw new Error(messaggio);
}

// Taglia una fila dopo l'altra. L'avanzo di una barra comincia il pezzo dopo, se non è troppo corto.
function tagliaBarre(lunghezze, barra, minimo) {
  esigi(barra > 0, 'Manca la lunghezza della barra');
  esigi(minimo <= barra / 2, 'Il pezzo minimo non può superare la metà della barra');
  let barre = 0;
  let avanzo = 0;
  const pezzi = [];
  for (const lunghezza of lunghezze) {
    let resta = lunghezza;
    while (resta > EPS) {
      if (avanzo < EPS || avanzo < Math.min(minimo, resta) - EPS) { barre++; avanzo = barra; }
      let pezzo = Math.min(avanzo, resta);
      const dopo = resta - pezzo;
      if (dopo > EPS && dopo < minimo) pezzo = resta - minimo; // non lasciare un pezzetto in fondo
      if (pezzo < Math.min(minimo, resta) - EPS) { avanzo = 0; continue; }
      pezzi.push(pezzo);
      avanzo -= pezzo;
      resta -= pezzo;
    }
  }
  return { barre, pezzi };
}

// Posizione dei controlistoni: uno ogni interasse e uno sul bordo.
// Se l'ultimo spazio è troppo stretto non se ne aggiunge uno: l'ultimo si sposta sul bordo.
function posizioniControlistoni(larghezza, interasse, distanzaMinima) {
  let spazi = inSu(larghezza / interasse);
  if (spazi > 1 && larghezza - (spazi - 1) * interasse < distanzaMinima - EPS) spazi--;
  return Array.from({ length: spazi + 1 }, (_, i) => (i === spazi ? larghezza : i * interasse));
}

// Listoni: ogni giunta deve cadere su un controlistone.
function barreListoni(file, barra) {
  let barre = 0;
  let avanzo = 0;
  let giunte = 0;
  for (const appoggi of file) {
    let i = 0;
    while (i < appoggi.length - 1) {
      let arrivo = i;
      while (arrivo + 1 < appoggi.length && appoggi[arrivo + 1] - appoggi[i] <= avanzo + EPS) arrivo++;
      if (arrivo === i) { barre++; avanzo = barra; continue; }
      const allaFine = arrivo === appoggi.length - 1;
      if (!allaFine) giunte++;
      avanzo = allaFine ? avanzo - (appoggi[arrivo] - appoggi[i]) : 0;
      i = arrivo;
    }
  }
  return { barre, giunte };
}

// Riserva in barre, arrotondata in su, su tutto il legno. I pacchi, dove ci sono, si contano sul totale da ordinare.
function daOrdinare(barre, perPacco, regole) {
  const riserva = inSu((barre * regole.riservaLegno) / 100);
  const totale = barre + riserva;
  return { riserva, daOrdinare: totale, ...(perPacco && { pacchi: inSu(totale / perPacco) }) };
}

// Il punto più lungo della falda fra due x: agli spigoli, oppure dove finisce un displuvio.
function lunghezzaMassima(falda, da, a) {
  const { sinistra, destra } = rientri(falda);
  const [inizio, fine] = [Math.max(0, da), Math.min(falda.larghezza, a)];
  const cime = [sinistra, falda.larghezza - destra].filter(x => x > inizio && x < fine);
  return Math.max(...[inizio, fine, ...cime].map(x => lunghezzaA(falda, x)));
}

// Viti (o gommini) su un pezzo: prima e ultima vicino alle teste, le altre al passo.
const pezziAlPasso = (pezzo, passo, testa) => Math.max(2, inSu((pezzo - 2 * testa) / passo) + 1);

// Pannelli a file, lato lungo lungo la gronda. L'ultima fila si ricava tagliando i pannelli a strisce.
function contaPannelli(falda, regole) {
  const { lunghezza } = falda;
  const { pannelloLungo, pannelloCorto, pannelloMinimo } = regole;
  const fileIntere = Math.floor(lunghezza / pannelloCorto + EPS);
  const striscia = lunghezza - fileIntere * pannelloCorto;
  const interi = tagliaBarre(Array.from({ length: fileIntere }, (_, i) => larghezzaA(falda, i * pannelloCorto)), pannelloLungo, pannelloMinimo).barre;
  if (striscia < EPS) return interi;
  const strisce = tagliaBarre([larghezzaA(falda, fileIntere * pannelloCorto)], pannelloLungo, pannelloMinimo).barre;
  return interi + inSu(strisce / Math.floor(pannelloCorto / striscia + EPS));
}

// Rotoli: una striscia sta tutta in un rotolo. Un avanzo che non basta per una striscia intera si scarta.
function contaRotoli(superfici, regole) {
  const { teloSormonto, teloInPiu, rotoloLarghezza, rotoloLunghezza } = regole;
  let strisce = 0;
  const pezzi = [];
  for (const falda of superfici) {
    const altezza = falda.lunghezza + 2 * teloInPiu;
    const n = Math.max(1, inSu((altezza - teloSormonto) / (rotoloLarghezza - teloSormonto)));
    strisce += n;
    for (let i = 0; i < n; i++) {
      const sotto = i * (rotoloLarghezza - teloSormonto) - teloInPiu; // bordo basso della striscia
      let resta = larghezzaA(falda, sotto) + 2 * teloInPiu;
      while (resta > rotoloLunghezza + EPS) {
        pezzi.push(rotoloLunghezza);
        resta += teloSormonto - rotoloLunghezza;
      }
      pezzi.push(resta);
    }
  }
  const rotoli = []; // quanto resta in ogni rotolo aperto
  for (const pezzo of pezzi.sort((a, b) => b - a)) {
    const i = rotoli.findIndex(resto => resto >= pezzo - EPS);
    if (i >= 0) rotoli[i] -= pezzo;
    else rotoli.push(rotoloLunghezza - pezzo);
  }
  return { strisce, rotoli: rotoli.length };
}

// La parte di falda sopra la casa, senza sporti. Può finire prima del colmo: per lo sporto in alto (sportoColmo),
// o perché verso la punta la falda diventa più stretta dello sporto laterale.
function soloCasa(falda) {
  const chi = falda.nome ? `${falda.nome}: ` : '';
  const { sportoColmo = 0 } = falda;
  for (const [sporto, valore] of Object.entries({
    sportoGronda: falda.sportoGronda, sportoSinistra: falda.sportoSinistra, sportoDestra: falda.sportoDestra, sportoColmo,
  })) {
    esigi(Number.isFinite(valore) && valore >= 0, `${chi}manca o è sbagliato lo sporto: ${sporto} (0 se non c'è)`);
  }
  const { sinistra, destra } = rientri(falda);
  esigi(!(sinistra && falda.sportoSinistra) && !(destra && falda.sportoDestra),
    `${chi}dal lato di un displuvio lo sporto laterale è 0: basta lo sporto di gronda`);
  const laterali = falda.sportoSinistra + falda.sportoDestra;
  const larga = y => larghezzaA(falda, y) - laterali;
  const basso = falda.sportoGronda;
  let alto = falda.lunghezza - sportoColmo;
  esigi(alto > basso && larga(basso) > 0, `${chi}gli sporti sono più grandi della falda`);
  if (larga(alto) < 0) alto = (falda.lunghezza * (falda.larghezza - laterali)) / (sinistra + destra); // qui la casa è larga zero
  return {
    lunghezza: alto - basso,
    larghezza: larga(basso),
    larghezzaColmo: Math.max(0, larga(alto)),
    rientroSinistra: bordiA(falda, alto).da - bordiA(falda, basso).da,
  };
}

// Ogni displuvio è il lato di due falde vicine. Si mettono insieme i lati lunghi uguali
// (entro 2 cm: le misure sono al centimetro) e si conta il minimo possibile di displuvi:
// un displuvio ha al massimo due lati, i lati di una falda sono displuvi diversi,
// due falde ne hanno in comune uno solo. È giusto se ci sono tutte le falde del tetto.
const STESSO_LATO = 20;
function trovaDispluvi(falde) {
  const lati = falde.flatMap((f, falda) => latiDispluvio(f).map(lato => ({ lato, falda }))).sort((a, b) => a.lato - b.lato);
  const gruppi = [];
  for (const x of lati) {
    const ultimo = gruppi.at(-1);
    if (ultimo && x.lato - ultimo.at(-1).lato <= STESSO_LATO) ultimo.push(x);
    else gruppi.push([x]);
  }
  return gruppi.flatMap(gruppo => {
    const n = gruppo.length;
    const diverse = [...new Set(gruppo.map(x => x.falda))];
    const perFalda = Math.max(...diverse.map(f => gruppo.filter(x => x.falda === f).length));
    const coppie = (diverse.length * (diverse.length - 1)) / 2;
    return Array(Math.max(Math.ceil(n / 2), perFalda, n - coppie)).fill(gruppo.at(-1).lato);
  });
}

// Legno lungo i displuvi, secondo la regola legnoDispluvi. Sta sempre a parte.
function contaDispluvi(falde, regole, contaViti) {
  const displuvi = trovaDispluvi(falde);
  if (!displuvi.length) return null;
  const serve = quale => regole.legnoDispluvi === quale || regole.legnoDispluvi === 'tutti e due';
  const metri = pezzi => somma(pezzi) / 1000;
  const conTagli = pezzi => pezzi.map(p => p + regole.tagliObliqui); // le teste sono tagliate storte
  const conto = { numero: displuvi.length, metri: metri(displuvi), controlistoni: null, listone: null };
  if (serve('controlistone')) {
    const lati = conTagli(falde.flatMap(latiDispluvio));
    const taglio = tagliaBarre(lati, regole.barraControlistoni, regole.pezzoMinimo);
    conto.controlistoni = { metri: metri(lati), barre: taglio.barre, lunghezzaBarra: regole.barraControlistoni, viti: contaViti(taglio.pezzi), ...daOrdinare(taglio.barre, null, regole) };
  }
  if (serve('listone')) {
    const pezzi = conTagli(displuvi);
    const taglio = tagliaBarre(pezzi, regole.barraColmo, regole.pezzoMinimo);
    conto.listone = { metri: metri(pezzi), barre: taglio.barre, lunghezzaBarra: regole.barraColmo, ...daOrdinare(taglio.barre, null, regole) };
  }
  return conto;
}

function calcolaQuantita({ falde, colmo }, regole) {
  esigi(Array.isArray(falde) && falde.length > 0, 'Manca almeno una falda');
  esigi(Number.isFinite(colmo) && colmo >= 0, 'Manca o è sbagliata: lunghezza del listone di colmo (0 se non c\'è)');
  for (const f of falde) {
    for (const dato of ['lunghezza', 'larghezza']) {
      esigi(Number.isFinite(f[dato]) && f[dato] > 0, `Falda: manca o è sbagliato «${dato}»`);
    }
    esigi(Array.isArray(f.posizioniListoni), 'Falda: mancano le file di tegole');
  }

  falde.forEach(controllaForma);

  const case_ = falde.map(soloCasa);
  const superfici = dove => (dove === 'casa' ? case_ : falde);
  const mq = lista => somma(lista.map(mqFalda));
  const superficieMq = mq(falde);

  const controlistoni = falde.map(f => posizioniControlistoni(f.larghezza, regole.interasseControlistoni, regole.distanzaMinimaControlistoni));
  // Lungo i displuvi il taglio è obliquo: conta il lato più lungo del pezzo.
  const mezzo = regole.controlistoneLarghezza / 2;
  const fileControlistoni = falde.flatMap((f, i) => controlistoni[i]
    .filter(x => lunghezzaA(f, x) > EPS)
    .map(x => lunghezzaMassima(f, x - mezzo, x + mezzo)));
  // Per ogni fila di tegole: dove il listone appoggia, bordi compresi. Il bordo basso del listone è il più lungo.
  const appoggi = falde.flatMap((f, i) => f.posizioniListoni.map(y => {
    const { da, a } = bordiA(f, y - regole.listoneLarghezza);
    return [da, ...controlistoni[i].filter(x => x > da + EPS && x < a - EPS), a];
  }));
  const taglio = tagliaBarre(fileControlistoni, regole.barraControlistoni, regole.pezzoMinimo);
  const contaAlPasso = (passo, pezzi = taglio.pezzi) => somma(pezzi.map(p => pezziAlPasso(p, passo, regole.vitiDallaTesta)));
  const viti = contaAlPasso(regole.passoViti);

  const listoni = barreListoni(appoggi, regole.barraListoni);
  const incroci = somma(appoggi.map(fila => fila.length));
  const barreColmo = inSu(colmo / regole.barraColmo);
  const metriListoni = somma(appoggi.map(fila => fila.at(-1) - fila[0])) / 1000;
  const metriRegola = superficieMq * regole.listoniMetriPerMq * (1 + regole.listoniPiu / 100);
  const decimo = x => Math.round(x * 10) / 10;

  return {
    superficieMq,
    controlistoni: {
      file: fileControlistoni.length,
      metri: somma(fileControlistoni) / 1000,
      barre: taglio.barre,
      lunghezzaBarra: regole.barraControlistoni,
      ...daOrdinare(taglio.barre, regole.controlistoniPerPacco, regole),
    },
    viti,
    gommini: regole.gomminiNumero ?? (regole.gomminiPasso ? contaAlPasso(regole.gomminiPasso) : viti),
    listoni: {
      metri: metriListoni,
      ...listoni,
      ...daOrdinare(listoni.barre, regole.listoniPerPacco, regole),
      lunghezzaBarra: regole.barraListoni,
      metriRegola: decimo(metriRegola),
      differenzaRegola: decimo(metriRegola - metriListoni),
    },
    chiodi: (incroci - listoni.giunte) * regole.chiodiPerIncrocio + listoni.giunte * regole.chiodiPerGiunta,
    listoneColmo: {
      metri: colmo / 1000, barre: barreColmo, lunghezzaBarra: regole.barraColmo, ...daOrdinare(barreColmo, null, regole),
    },
    isolante: regole.strati.map((dove, i) => ({
      strato: i + 1,
      dove,
      superficieMq: mq(superfici(dove)),
      pannelli: somma(superfici(dove).map(s => contaPannelli(s, regole))),
    })),
    teloSottotetto: contaRotoli(falde, regole),
    frenoVapore: contaRotoli(superfici(regole.frenoVaporeDove), regole),
    displuvi: contaDispluvi(falde, regole, pezzi => contaAlPasso(regole.passoViti, pezzi)),
    ganciParaneve: inSu(superficieMq * regole.ganciPerMq),
  };
}

module.exports = { calcolaQuantita, tagliaBarre, contaPannelli, contaRotoli };
