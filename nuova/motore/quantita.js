// Motore delle quantità: legno, viti, gommini, isolante, teli, ganci paraneve.
// Parte dalle falde già spartite da tegole.js. Misure in millimetri.
// Anche gli sporti si misurano sul tetto, non in pianta.
// Le regole arrivano da leggiRegole, che le ha già controllate.
'use strict';

const EPS = 1e-6;
const inSu = x => Math.max(0, Math.ceil(x - EPS));
const somma = numeri => numeri.reduce((a, b) => a + b, 0);

function esigi(condizione, messaggio) {
  if (!condizione) throw new Error(messaggio);
}

// Taglia una fila dopo l'altra. L'avanzo di una barra comincia il pezzo dopo, se non è troppo corto.
function tagliaBarre(lunghezze, barra, minimo) {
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
  for (const appoggi of file) {
    let i = 0;
    while (i < appoggi.length - 1) {
      let arrivo = i;
      while (arrivo + 1 < appoggi.length && appoggi[arrivo + 1] - appoggi[i] <= avanzo + EPS) arrivo++;
      if (arrivo === i) { barre++; avanzo = barra; continue; }
      const allaFine = arrivo === appoggi.length - 1;
      avanzo = allaFine ? avanzo - (appoggi[arrivo] - appoggi[i]) : 0;
      i = arrivo;
    }
  }
  return barre;
}

// Viti (o gommini) su un pezzo: prima e ultima vicino alle teste, le altre al passo.
const pezziAlPasso = (pezzo, passo, testa) => Math.max(2, inSu((pezzo - 2 * testa) / passo) + 1);

// Pannelli a file, lato lungo lungo la gronda. L'ultima fila si ricava tagliando i pannelli a strisce.
function contaPannelli(lunghezza, larghezza, regole) {
  const { pannelloLungo, pannelloCorto, pannelloMinimo } = regole;
  const fileIntere = Math.floor(lunghezza / pannelloCorto + EPS);
  const striscia = lunghezza - fileIntere * pannelloCorto;
  const interi = tagliaBarre(Array(fileIntere).fill(larghezza), pannelloLungo, pannelloMinimo).barre;
  if (striscia < EPS) return interi;
  const strisce = tagliaBarre([larghezza], pannelloLungo, pannelloMinimo).barre;
  return interi + inSu(strisce / Math.floor(pannelloCorto / striscia + EPS));
}

// Rotoli: una striscia sta tutta in un rotolo. Un avanzo che non basta per una striscia intera si scarta.
function contaRotoli(superfici, regole) {
  const { teloSormonto, teloInPiu, rotoloLarghezza, rotoloLunghezza } = regole;
  let strisce = 0;
  const pezzi = [];
  for (const { lunghezza, larghezza } of superfici) {
    const altezza = lunghezza + 2 * teloInPiu;
    const n = Math.max(1, inSu((altezza - teloSormonto) / (rotoloLarghezza - teloSormonto)));
    strisce += n;
    for (let i = 0; i < n; i++) {
      let resta = larghezza + 2 * teloInPiu;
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

// La parte di falda sopra la casa, senza sporti.
function soloCasa(falda) {
  for (const sporto of ['sportoGronda', 'sportoSinistra', 'sportoDestra']) {
    esigi(Number.isFinite(falda[sporto]) && falda[sporto] >= 0, `Manca o è sbagliato lo sporto: ${sporto} (0 se non c'è)`);
  }
  const casa = {
    lunghezza: falda.lunghezza - falda.sportoGronda,
    larghezza: falda.larghezza - falda.sportoSinistra - falda.sportoDestra,
  };
  esigi(casa.lunghezza > 0 && casa.larghezza > 0, 'Gli sporti sono più grandi della falda');
  return casa;
}

function calcolaQuantita({ falde, colmo }, regole) {
  esigi(Array.isArray(falde) && falde.length > 0, 'Manca almeno una falda');
  esigi(Number.isFinite(colmo) && colmo >= 0, 'Manca o è sbagliata: lunghezza del listone di colmo (0 se non c\'è)');
  for (const f of falde) {
    for (const dato of ['lunghezza', 'larghezza', 'file']) {
      esigi(Number.isFinite(f[dato]) && f[dato] > 0, `Falda: manca o è sbagliato «${dato}»`);
    }
  }

  const case_ = falde.map(soloCasa);
  const superfici = dove => (dove === 'casa' ? case_ : falde);
  const mq = lista => somma(lista.map(f => (f.lunghezza * f.larghezza) / 1e6));
  const superficieMq = mq(falde);

  const appoggi = falde.map(f => posizioniControlistoni(f.larghezza, regole.interasseControlistoni, regole.distanzaMinimaControlistoni));
  const fileControlistoni = falde.flatMap((f, i) => appoggi[i].map(() => f.lunghezza));
  const taglio = tagliaBarre(fileControlistoni, regole.barraControlistoni, regole.pezzoMinimo);
  const contaAlPasso = passo => somma(taglio.pezzi.map(p => pezziAlPasso(p, passo, regole.vitiDallaTesta)));
  const viti = contaAlPasso(regole.passoViti);

  const metriListoni = somma(falde.map(f => f.file * f.larghezza)) / 1000;
  const metriRegola = superficieMq * regole.listoniMetriPerMq * (1 + regole.listoniPiu / 100);
  const decimo = x => Math.round(x * 10) / 10;

  return {
    superficieMq,
    controlistoni: {
      file: fileControlistoni.length,
      metri: somma(fileControlistoni) / 1000,
      barre: taglio.barre,
      lunghezzaBarra: regole.barraControlistoni,
    },
    viti,
    gommini: regole.gomminiNumero ?? (regole.gomminiPasso ? contaAlPasso(regole.gomminiPasso) : viti),
    listoni: {
      metri: metriListoni,
      barre: barreListoni(falde.flatMap((f, i) => Array(f.file).fill(appoggi[i])), regole.barraListoni),
      lunghezzaBarra: regole.barraListoni,
      metriRegola: decimo(metriRegola),
      differenzaRegola: decimo(metriRegola - metriListoni),
    },
    chiodi: somma(falde.map((f, i) => f.file * appoggi[i].length)) * regole.chiodiPerIncrocio,
    listoneColmo: { metri: colmo / 1000, barre: inSu(colmo / regole.barraColmo) },
    isolante: regole.strati.map((dove, i) => ({
      strato: i + 1,
      dove,
      superficieMq: mq(superfici(dove)),
      pannelli: somma(superfici(dove).map(s => contaPannelli(s.lunghezza, s.larghezza, regole))),
    })),
    teloSottotetto: contaRotoli(falde, regole),
    frenoVapore: contaRotoli(superfici(regole.frenoVaporeDove), regole),
    ganciParaneve: inSu(superficieMq * regole.ganciPerMq),
  };
}

module.exports = { calcolaQuantita, tagliaBarre, contaPannelli, contaRotoli };
