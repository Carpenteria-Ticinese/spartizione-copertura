// Prova della bozza nel browser, a 375 e 1366 px. Serve Playwright:  node nuova/prove/bozza.schermo.js
// Confronta i numeri a schermo con il motore nei 5 esempi, cerca testo tagliato e tasti piccoli, e fa le foto.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { calcolaTetto } = require('../motore/tetto.js');
const { cm } = require('../motore/tegole.js');
const { TETTI } = require('../crea_prova.js');
const regole = require('../dati/regole.json');
const { tegole } = require('../dati/tegole.json');
const pada = tegole.find(t => t.id === 'zz-pada');

const FOTO = path.join(__dirname, '..', 'foto_bozza');
const PAGINA = `file://${path.join(__dirname, '..', 'bozza.html')}`;

// Testo più largo della sua casella, pagina che scorre di lato, tasti sotto i 44 px.
const difetti = () => {
  const trovati = [];
  const larga = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > larga) trovati.push(`pagina larga ${document.documentElement.scrollWidth}`);
  const finestra = document.querySelector('dialog[open]');
  for (const e of (finestra ?? document).querySelectorAll('*')) {
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height || e.closest('svg') && e.tagName !== 'text') continue;
    const nome = `${e.tagName} «${(e.textContent || e.value || '').trim().slice(0, 40)}»`;
    if (r.right > larga + 1 || r.left < -1) trovati.push(`fuori: ${nome}`);
    if (!['OPTION', 'SELECT', 'INPUT', 'text'].includes(e.tagName) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') trovati.push(`tagliato: ${nome}`);
    if (['BUTTON', 'SUMMARY', 'INPUT', 'SELECT'].includes(e.tagName) && r.height < 44) trovati.push(`basso ${r.height}: ${nome}`);
    if (e.tagName === 'SELECT') {
      const penna = document.createElement('canvas').getContext('2d');
      penna.font = getComputedStyle(e).font;
      if (penna.measureText(e.selectedOptions[0].text).width > e.clientWidth - 44) trovati.push(`menu tagliato: ${e.selectedOptions[0].text}`);
    }
    if (e.tagName === 'INPUT' && e.scrollWidth > e.clientWidth + 1) trovati.push(`tagliato: ${nome} ${e.value}`);
  }
  if (/°|NaN|undefined|null/.test(document.body.innerText)) trovati.push('testo sbagliato');
  const avviso = document.querySelector('.bozza').getBoundingClientRect();
  if (!finestra && (avviso.top < 0 || avviso.bottom > innerHeight)) trovati.push('scritta BOZZA non visibile');
  return trovati;
};

(async () => {
  fs.mkdirSync(FOTO, { recursive: true });
  const browser = await chromium.launch();
  let conti = 0;
  // Le due misure non dipendono una dall'altra: girano insieme.
  await Promise.all([['telefono', 375, 740], ['pc', 1366, 768]].map(async ([nome, width, height]) => {
    const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: nome === 'telefono' ? 2 : 1 });
    p.setDefaultTimeout(5000);
    const errori = [];
    p.on('pageerror', e => errori.push(e.message));
    p.on('request', r => { if (!r.url().startsWith('file:')) errori.push(`va in rete: ${r.url()}`); });
    await p.goto(PAGINA);
    const controlla = async dove => assert.deepEqual(await p.evaluate(difetti), [], `${nome}, ${dove}`);
    const foto = async file => {
      await p.evaluate(() => scrollTo(0, 0)); // se no la barra in alto viene a metà foto
      return p.screenshot({ path: path.join(FOTO, `${nome}_${file}.jpg`), fullPage: true, type: 'jpeg', quality: 50 });
    };
    const fotoFinestra = async file => p.screenshot({ path: path.join(FOTO, `${nome}_${file}.jpg`), type: 'jpeg', quality: 50 });
    const vista = v => p.click(`[data-vista="${v}"]`);
    const numero = n => p.locator(`[data-numero="${n}"] .valore`).innerText();
    const origine = n => p.locator(`[data-numero="${n}"] .origine`).innerText();

    for (const [i, { titolo, ...tetto }] of TETTI.entries()) {
      const r = calcolaTetto(tetto, pada, regole);
      await vista('cantiere');
      await p.selectOption('[data-campo="esempio"]', String(i));
      for (const [k, f] of r.falde.entries()) {
        await p.click(`[data-falda="${k}"]`);
        const qui = `${nome}, ${titolo}, ${f.nome}`;
        assert.equal(await numero('Prima fila'), cm(f.posizioniListoni[0]), qui);
        assert.equal(await numero('Stacco dal colmo'), cm(f.staccoColmo), qui);
        assert.equal(await numero('File'), String(f.file), qui);
        const passo = await numero('Passo');
        for (const g of f.gruppiPassi) assert.ok(passo.includes(cm(g.passo)), `${qui}: passo ${passo}`);
        assert.deepEqual(await p.locator('.segni b').allInnerTexts(), f.posizioniListoni.map(cm), qui);
        for (const a of f.avvisi) assert.ok((await p.locator('#risultato').innerText()).includes(a.testo), `${qui}: ${a.testo}`);
        conti += 4 + f.posizioniListoni.length;
        await controlla(`${titolo}, cantiere`);
      }
      await foto(`cantiere_esempio${i + 1}`);
      await vista('ufficio');
      const righe = await p.locator('.ufficio tbody tr').evaluateAll(rr => rr.map(x => [...x.children].slice(0, 4).map(c => c.textContent.trim())));
      assert.deepEqual(righe, r.ufficio.map(x => x.map(y => String(y).replace('DA CONFERMARE. ', 'DA CONFERMARE '))), `${nome}, ${titolo}, ufficio`);
      conti += righe.length;
      if (i === 0) await p.locator('.ufficio details').evaluateAll(d => d.forEach(x => { x.open = true; }));
      await controlla(`${titolo}, ufficio`);
      await foto(`ufficio_esempio${i + 1}`);
    }

    // In ufficio gli sporti si aprono da soli; tornando in cantiere devono essere chiusi.
    await vista('cantiere');
    assert.equal(await p.locator('[data-aperto="sporti"]').evaluate(d => d.open), false);

    // Prima fila: solo per questo calcolo, per sempre, ritorno alla base.
    await vista('cantiere');
    await p.selectOption('[data-campo="esempio"]', '0');
    const cambia = async (quale, misura, come) => {
      await p.click(`[data-cambia="${quale}"]`);
      if (misura !== null) await p.fill('#nuova', misura);
      await p.click(`[data-salva="${come}"]`);
    };
    await p.click('[data-cambia="primaFila"]');
    await controlla('finestra prima fila');
    await fotoFinestra('cambia_prima_fila');
    await p.fill('#nuova', '3');
    await p.click('[data-salva="questo"]');
    assert.match(await p.locator('#sbaglio').innerText(), /fra 20 cm e 50 cm/);
    await controlla('misura sbagliata');
    await fotoFinestra('misura_sbagliata');
    await p.click('[data-azione="chiudi"]');
    const vede = async (n, misura, da) => assert.deepEqual([await numero(n), await origine(n)], [misura, da], nome);
    await cambia('primaFila', '34,5', 'questo'); await vede('Prima fila', '34,5 cm', 'di questo tetto');
    await cambia('primaFila', null, 'base'); await vede('Prima fila', '35 cm', 'della tegola');
    await cambia('primaFila', '34', 'sempre'); await vede('Prima fila', '34 cm', 'della tegola');
    await p.selectOption('[data-campo="esempio"]', '1'); await vede('Prima fila', '34 cm', 'della tegola'); // vale anche per un altro tetto
    await cambia('primaFila', null, 'base'); await vede('Prima fila', '35 cm', 'della tegola');
    await p.selectOption('[data-campo="esempio"]', '0');
    await cambia('misuraColmo', '4', 'questo'); assert.equal(await origine('Stacco dal colmo'), 'di questo tetto');
    await cambia('misuraColmo', '4', 'sempre'); assert.equal(await origine('Stacco dal colmo'), 'tua');
    await cambia('misuraColmo', null, 'base'); await vede('Stacco dal colmo', '3,1 cm', 'tua, di base');

    // Dati della tegola.
    await p.click('[data-azione="tegola"]');
    assert.equal(await p.locator('#finestra').evaluate(d => d.scrollTop), 0);
    await controlla('finestra tegola');
    await fotoFinestra('dati_tegola');
    await p.fill('[data-dato="pzPacco"]', '8');
    await p.click('[data-azione="usaTegola"]');
    await vista('ufficio');
    assert.match(await p.locator('.ufficio').innerText(), /211 pacchi/); // 1681 / 8 = 210,1
    await p.click('[data-azione="tegola"]'); await p.click('[data-azione="baseTegola"]');
    assert.match(await p.locator('.ufficio').innerText(), /281 pacchi/);
    await p.locator('#risultato summary', { hasText: 'Regole delle quantità' }).click();
    await controlla('regole');
    await foto('regole');

    // Misure mie: colmo e sporti dell'esempio non devono passare in silenzio.
    const avvisa = () => p.locator('#nonSuoi').count();
    assert.equal(await avvisa(), 0);
    await p.fill('[data-campo="larghezza"]', '920');
    assert.match(await p.locator('#nonSuoi').innerText(), /listone di colmo \(1070 cm\) e gli sporti/);
    await controlla('avviso colmo e sporti');
    await foto('avviso_colmo_e_sporti');
    await p.fill('[data-campo="colmo"]', '920');
    assert.match(await p.locator('#nonSuoi').innerText(), /gli sporti/);
    await p.fill('[data-campo="sportoGronda"]', '60');
    assert.equal(await avvisa(), 1); // mancano ancora i laterali
    await p.fill('[data-campo="sportoSinistra"]', '50');
    await p.fill('[data-campo="sportoDestra"]', '50');
    assert.equal(await avvisa(), 0);
    await p.selectOption('[data-campo="esempio"]', '0');

    // Tetto nuovo: vuoto, poi le misure del controllore (5,40 × 9,20 m, 52 %).
    await vista('cantiere');
    await p.click('[data-azione="nuovo"]');
    assert.match(await p.locator('.errore').innerText(), /lunghezza/);
    await controlla('tetto nuovo');
    await foto('tetto_nuovo');
    await p.fill('[data-campo="pendenzaPerc"]', '52');
    await p.fill('[data-campo="lunghezza"]', '5,40');
    await p.fill('[data-campo="larghezza"]', '920');
    assert.match(await p.locator('#risultato').innerText(), /hai scritto 5,4 cm. Forse volevi 540 cm/);
    await p.fill('[data-campo="lunghezza"]', '540');
    assert.deepEqual([await numero('File'), await numero('Passo'), await numero('Stacco dal colmo')], ['15', '35,2 cm', '4 cm']);
    await vista('ufficio');
    assert.equal(await avvisa(), 1);
    await p.click('[data-azione="controllato"]');
    assert.equal(await avvisa(), 0);
    await vista('cantiere');
    await p.fill('[data-campo="lunghezza"]', '54000');
    assert.match(await p.locator('#risultato').innerText(), /più di 30 metri/);

    // I messaggi usano i nomi della pagina, non quelli del programma.
    await p.selectOption('[data-campo="esempio"]', '0');
    await p.click('[data-azione="tegola"]');
    await p.fill('[data-dato="passoMax"]', '');
    await p.click('[data-azione="usaTegola"]');
    assert.match(await p.locator('#sbaglio').innerText(), /manca «Passo massimo \(cm\)»/);
    assert.doesNotMatch(await p.locator('#sbaglio').innerText(), /passoMax|millimetri/);
    await p.click('[data-azione="chiudi"]');

    // Altra tegola: proposta e colmo del fabbricante. Poi forma con displuvio e frontone, e un errore.
    await vista('cantiere');
    await p.selectOption('[data-campo="tegola"]', 'nelskamp-h10');
    assert.equal(await origine('Prima fila'), 'proposta, da misurare');
    assert.equal(await origine('Dal centro del colmo'), 'del fabbricante');
    await cambia('misuraColmo', '7', 'questo');
    assert.match(await origine('Dal centro del colmo'), /^di questo tetto/);
    await cambia('misuraColmo', null, 'base');
    await controlla('Nelskamp');
    await foto('nelskamp');
    await p.click('[data-azione="tegola"]'); await controlla('finestra Nelskamp'); await fotoFinestra('dati_nelskamp');
    await p.click('[data-azione="chiudi"]');
    await p.selectOption('[data-campo="tegola"]', 'zz-pada');
    await p.locator('[data-aperto="forma"]').evaluate(d => { d.open = true; });
    await p.selectOption('[data-campo="forma"]', 'trapezio');
    await p.selectOption('[data-campo="dritto"]', 'sinistra');
    assert.match(await p.locator('#risultato').innerText(), /1 frontone sinistro/);
    await controlla('trapezio');
    await foto('displuvio_e_frontone');
    await p.fill('[data-campo="larghezza"]', '');
    assert.match(await p.locator('.errore').innerText(), /Non si può calcolare/);
    await controlla('errore');
    await foto('errore');
    assert.deepEqual(errori, [], nome);
    await p.close();
  }));
  await browser.close();
  console.log(`Tutto verde: ${conti} numeri uguali al motore, 375 e 1366 px. Foto in nuova/foto_bozza/`);
})().catch(e => { console.error(e); process.exit(1); });
