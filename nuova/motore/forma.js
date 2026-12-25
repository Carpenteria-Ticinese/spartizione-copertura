// Forma di una falda: rettangolo, trapezio o triangolo.
// «larghezza» è in gronda, «larghezzaColmo» in alto (0 = triangolo; se manca = rettangolo).
// «rientroSinistra» = di quanto il lato sinistro rientra in alto (se manca, metà per parte).
// y si misura dalla gronda verso il colmo, x da sinistra guardando la falda dalla gronda.
'use strict';

const EPS = 1e-6;

function rientri(falda) {
  const totale = falda.larghezza - (falda.larghezzaColmo ?? falda.larghezza);
  const sinistra = falda.rientroSinistra ?? totale / 2;
  return { sinistra, destra: totale - sinistra };
}

const eRettangolo = falda => {
  const { sinistra, destra } = rientri(falda);
  return sinistra === 0 && destra === 0;
};

function controllaForma(falda) {
  const { larghezza, larghezzaColmo, rientroSinistra } = falda;
  const dentro = x => typeof x === 'number' && x >= 0 && x <= larghezza;
  if (larghezzaColmo !== undefined && !dentro(larghezzaColmo)) throw new Error('Sbagliata: larghezza al colmo (da 0 alla larghezza in gronda)');
  const { sinistra, destra } = rientri(falda);
  if ((rientroSinistra !== undefined && !dentro(rientroSinistra)) || sinistra < 0 || destra < -EPS) {
    throw new Error('Sbagliato: rientro a sinistra');
  }
}

// Bordo sinistro e destro all'altezza y.
function bordiA(falda, y) {
  const { sinistra, destra } = rientri(falda);
  const quota = Math.min(1, Math.max(0, y / falda.lunghezza));
  return { da: sinistra * quota, a: falda.larghezza - destra * quota };
}

const larghezzaA = (falda, y) => {
  const { da, a } = bordiA(falda, y);
  return Math.max(0, a - da); // in punta i decimali possono dare un filo sotto zero
};

// Quanto è lunga la falda, dalla gronda in su, alla posizione x.
function lunghezzaA(falda, x) {
  const { sinistra, destra } = rientri(falda);
  const lato = (distanza, rientro) => (distanza < rientro ? distanza / rientro : 1);
  return falda.lunghezza * Math.min(lato(x, sinistra), lato(falda.larghezza - x, destra));
}

// Metri dei lati obliqui (displuvi) visti da questa falda.
function latiDispluvio(falda) {
  const { sinistra, destra } = rientri(falda);
  return [sinistra, destra].filter(x => x > EPS).reduce((tot, x) => tot + Math.hypot(x, falda.lunghezza), 0) / 1000;
}

const superficieMq = falda => (falda.lunghezza * (falda.larghezza + larghezzaA(falda, falda.lunghezza))) / 2 / 1e6;

module.exports = { rientri, eRettangolo, controllaForma, bordiA, larghezzaA, lunghezzaA, latiDispluvio, superficieMq };
