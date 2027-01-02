// Crea nuova/prova.html con 5 tetti d'esempio (misure inventate). Si lancia con:  node nuova/crea_prova.js
// La pagina serve solo a guardare i numeri. Non è l'interfaccia vera.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { calcolaTetto } = require('./motore/tetto.js');
const regole = require('./dati/regole.json');
const pada = require('./dati/tegole.json').tegole.find(t => t.id === 'zz-pada');

const sporti = (gronda, sinistra, destra) => ({ sportoGronda: gronda, sportoSinistra: sinistra, sportoDestra: destra });
const TETTI = [
  { titolo: '1. Due falde uguali, con frontoni', pendenzaPerc: 58, frontoni: true, colmo: 10700, falde: [
    { nome: 'Falda nord', lunghezza: 6000, larghezza: 10700, ...sporti(1000, 800, 800) },
    { nome: 'Falda sud', lunghezza: 6000, larghezza: 10700, ...sporti(1000, 800, 800) }] },
  { titolo: '2. Una falda che non torna, né in alto né in larghezza', pendenzaPerc: 45, frontoni: true, colmo: 6560, falde: [
    { nome: 'Falda unica', lunghezza: 4200, larghezza: 6560, ...sporti(600, 500, 500) }] },
  { titolo: '3. Due falde diverse, con frontoni e doppio bordo', pendenzaPerc: 50, frontoni: true, colmo: 8430, falde: [
    { nome: 'Falda lunga', lunghezza: 7500, larghezza: 8430, ...sporti(900, 600, 600) },
    { nome: 'Falda corta', lunghezza: 3980, larghezza: 8430, ...sporti(900, 600, 600) }] },
  { titolo: '4. Padiglione 12 × 8 m', pendenzaPerc: 58, frontoni: false, colmo: 4000, falde: [
    { nome: 'Trapezio nord', lunghezzaInPianta: 4000, larghezza: 12000, larghezzaColmo: 4000, ...sporti(900, 0, 0) },
    { nome: 'Trapezio sud', lunghezzaInPianta: 4000, larghezza: 12000, larghezzaColmo: 4000, ...sporti(900, 0, 0) },
    { nome: 'Triangolo est', lunghezzaInPianta: 4000, larghezza: 8000, larghezzaColmo: 0, ...sporti(900, 0, 0) },
    { nome: 'Triangolo ovest', lunghezzaInPianta: 4000, larghezza: 8000, larghezzaColmo: 0, ...sporti(900, 0, 0) }] },
  { titolo: '5. Pendenza bassa e colonna quasi inesistente', pendenzaPerc: 30, frontoni: false, colmo: 10060, falde: [
    { nome: 'Falda unica', lunghezza: 5200, larghezza: 10060, ...sporti(800, 700, 700) }] },
];

const pulito = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const tabella = (testata, righe) => `<div class="scorri"><table>${testata ? `<tr>${testata.map(t => `<th>${pulito(t)}</th>`).join('')}</tr>` : ''}${
  righe.map(r => `<tr>${r.map((c, i) => (i ? `<td>${pulito(c)}</td>` : `<th scope="row">${pulito(c)}</th>`)).join('')}</tr>`).join('\n')}</table></div>`;

function pagina() {
  const tetti = TETTI.map(t => {
    const { titolo, ...tetto } = t;
    const r = calcolaTetto(tetto, pada, regole);
    const falde = r.cantiere.map(f => `<h4>${pulito(f.nome)}</h4>${tabella(null, f.righe)}${
      f.avvisi.map(a => `<p class="avviso"><b>⚠ Avviso:</b> ${pulito(a)}</p>`).join('')}`).join('\n');
    return `<section><h2>${pulito(titolo)}</h2>
<h3>Cantiere</h3>${falde}
<h3>Ufficio</h3>${tabella(['Materiale', 'Quantità', 'Unità', 'Nota'], r.ufficio)}</section>`;
  }).join('\n');
  return `<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Spartizione — prova dei numeri</title>
<style>
body{font:17px/1.6 Verdana,Arial,sans-serif;max-width:900px;margin:0 auto;padding:16px;color:#2b211a;background:#faf7f2}
section{background:#fff;border:1px solid #d9cbb8;border-radius:8px;padding:16px;margin:24px 0}
h1,h2,h3{color:#6b4423;line-height:1.3}h4{margin:20px 0 6px}
.scorri{overflow-x:auto}table{border-collapse:collapse;width:100%}
th,td{text-align:left;vertical-align:top;padding:8px;border-bottom:1px solid #e8dfd2}th[scope]{font-weight:normal;width:36%}
td:nth-child(2){font-weight:bold}
.avviso{background:#fff3c4;border-left:5px solid #c98a00;padding:10px;margin:10px 0}
</style></head><body>
<h1>Spartizione — prova dei numeri</h1>
<p>Tegola Pada. Misure inventate. Questa pagina serve solo a guardare i numeri: non è la nuova app.</p>
${tetti}
</body></html>
`;
}

module.exports = { pagina, TETTI };
if (require.main === module) fs.writeFileSync(path.join(__dirname, 'prova.html'), pagina());
