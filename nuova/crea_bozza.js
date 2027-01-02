// Crea nuova/bozza.html: la bozza delle schermate, tutta in un file. Si lancia con:  node nuova/crea_bozza.js
// Dentro ci sono il motore e i dati così come sono: la pagina non rifà nessun conto.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { TETTI } = require('./crea_prova.js');

const leggi = (...p) => fs.readFileSync(path.join(__dirname, ...p), 'utf8');
const MODULI = ['forma', 'tegole', 'quantita', 'tetto', 'spiega'];
const dati = x => JSON.stringify(x).replace(/</g, '\\u003c');

function pagina() {
  const motore = MODULI.map(m => `MODULI['./${m}.js'] = function (module, require) {\n${leggi('motore', `${m}.js`)}\n};`).join('\n');
  const script = `const MODULI = {}, PRONTI = {};
function prendi(nome) {
  if (!PRONTI[nome]) { const m = { exports: {} }; MODULI[nome](m, prendi); PRONTI[nome] = m.exports; }
  return PRONTI[nome];
}
${motore}
const DATI = { tegole: ${dati(JSON.parse(leggi('dati', 'tegole.json')))}, regole: ${dati(JSON.parse(leggi('dati', 'regole.json')))}, esempi: ${dati(TETTI)} };
${leggi('bozza', 'bozza.js')}`;
  // Funzioni, non testi: così i segni «$» del codice restano come sono.
  return leggi('bozza', 'modello.html')
    .replace('/*STILE*/', () => leggi('bozza', 'bozza.css'))
    .replace('/*PROGRAMMA*/', () => script);
}

module.exports = { pagina };
if (require.main === module) fs.writeFileSync(path.join(__dirname, 'bozza.html'), pagina());
