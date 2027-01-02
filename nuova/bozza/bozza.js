// Schermate della bozza. Ogni numero viene dal motore (prendi('./…')): qui si legge, si scrive e si disegna soltanto.
'use strict';

const { cambiaPrimaFila, cambiaMisuraColmo, controllaTegola, leggiRegole, cm, perc } = prendi('./tegole.js');
const { calcolaTetto } = prendi('./tetto.js');
const { bordiA } = prendi('./forma.js');
const { spiega } = prendi('./spiega.js');

const REGOLE = leggiRegole(DATI.regole);
const trova = id => document.getElementById(id);
const testo = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
  .replace(/DA CONFERMARE\.? ?/g, '<span class="confermare">DA CONFERMARE</span> ');

// Umberto scrive in cm con la virgola, il motore lavora in mm.
const inMm = scritto => {
  const pulito = String(scritto).trim().replace(',', '.');
  return pulito === '' ? undefined : Math.round(Number(pulito) * 1000) / 100;
};
const inCm = mm => (mm == null || Number.isNaN(mm) ? '' : String(Math.round(mm * 100) / 1000).replace('.', ','));
const inNumero = scritto => (String(scritto).trim() === '' ? undefined : Number(String(scritto).trim().replace(',', '.')));

// Misure che servono solo all'ufficio: finché non si scrivono sono quelle di partenza.
const DA_SCRIVERE = ['colmo', 'sportoGronda', 'sportoSinistra', 'sportoDestra'];

const stato = { vista: 'cantiere', file: DATI.tegole, tegola: 'zz-pada', tetto: null, falda: 0, esempio: 0, aperti: {}, cambiato: false, nonSuoi: [] };
const tegolaDi = file => file.tegole.find(t => t.id === stato.tegola);
const tegola = () => tegolaDi(stato.file);

function apriEsempio(i) {
  const { titolo, ...tetto } = structuredClone(DATI.esempi[i]);
  Object.assign(stato, { esempio: i, tetto, falda: 0, cambiato: false, nonSuoi: [...DA_SCRIVERE] });
}

// Tetto vuoto. Colmo e sporti partono da 0: l'ufficio avvisa finché non si scrivono.
function apriNuovo() {
  const falda = { nome: 'Falda 1', lunghezza: undefined, larghezza: undefined, sportoGronda: 0, sportoSinistra: 0, sportoDestra: 0 };
  Object.assign(stato, { esempio: -1, falda: 0, cambiato: true, nonSuoi: [...DA_SCRIVERE],
    tetto: { pendenzaPerc: undefined, frontoni: true, colmo: 0, falde: [falda] } });
}

// ---- Misure da scrivere ----
const campo = (nome, chiave, valore, piu = '') => `<label><span>${nome}</span><input inputmode="decimal" autocomplete="off" data-campo="${chiave}" value="${testo(valore)}" ${piu}></label>`;
const scelta = (nome, chiave, voci, adesso) => `<label><span>${nome}</span><select data-campo="${chiave}">${
  voci.map(([v, t]) => `<option value="${v}"${v === adesso ? ' selected' : ''}>${testo(t)}</option>`).join('')}</select></label>`;

const formaDi = f => (f.larghezzaColmo === undefined ? 'rettangolo' : f.larghezzaColmo === 0 ? 'triangolo' : 'trapezio');
const latoDritto = f => (f.rientroSinistra === undefined ? 'nessuno' : f.rientroSinistra === 0 ? 'sinistra' : 'destra');

function mostraMisure() {
  const t = stato.tetto;
  const f = t.falde[stato.falda];
  const forma = formaDi(f);
  const inPianta = 'lunghezzaInPianta' in f;
  const gruppi = Map.groupBy ? Map.groupBy(stato.file.tegole, x => x.marca) : new Map([['Tegole', stato.file.tegole]]);
  trova('misure').innerHTML = `
<div class="riquadro"><h2>1. Tegola</h2>
  <label><span>Scegli la tegola</span><select data-campo="tegola">${[...gruppi].map(([marca, lista]) => `<optgroup label="${testo(marca)}">${
    lista.map(x => `<option value="${x.id}"${x.id === stato.tegola ? ' selected' : ''}>${testo(x.modello)}</option>`).join('')}</optgroup>`).join('')}</select></label>
  <div class="pieno"><button type="button" data-azione="tegola">🧱 Dati di ${testo(tegola().modello)}</button></div>
</div>
<div class="riquadro"><h2>2. Tetto</h2>
  <div class="pieno"><button type="button" data-azione="nuovo">📄 Tetto nuovo, vuoto</button></div>
  ${scelta('Tetto d\'esempio', 'esempio', [...(stato.esempio < 0 ? [['-1', 'Nessuno: tetto nuovo']] : []), ...DATI.esempi.map((e, i) => [String(i), e.titolo.split(/,| e /)[0]])], String(stato.esempio))}
  <div class="coppia">${campo('Pendenza (%)', 'pendenzaPerc', inNumeroScritto(t.pendenzaPerc))}
  ${scelta('Frontoni', 'frontoni', [['si', 'Sì'], ['no', 'No']], t.frontoni ? 'si' : 'no')}</div>
</div>
<div class="riquadro"><h2>3. Falda</h2>
  <div class="tasti">${t.falde.map((x, i) => `<button type="button" data-falda="${i}" aria-pressed="${i === stato.falda}">${testo(x.nome)}</button>`).join('')}</div>
  <div class="coppia">${campo(`Lunghezza ${inPianta ? 'in pianta' : 'sul tetto'} (cm)`, 'lunghezza', inCm(inPianta ? f.lunghezzaInPianta : f.lunghezza))}
  ${campo('Larghezza in gronda (cm)', 'larghezza', inCm(f.larghezza))}</div>
  <p class="piccolo">Lunghezza: dal filo dell'asse conica al centro del colmo.</p>
  <details${stato.aperti.forma || forma !== 'rettangolo' ? ' open' : ''} data-aperto="forma"><summary>Forma, nome, misura in pianta</summary>
  ${campo('Nome della falda', 'nome', f.nome).replace('inputmode="decimal"', '')}
  ${scelta('La lunghezza è misurata', 'dove', [['tetto', 'Sul tetto'], ['pianta', 'In pianta']], inPianta ? 'pianta' : 'tetto')}
  ${scelta('Forma', 'forma', [['rettangolo', 'Rettangolo'], ['trapezio', 'Trapezio (con displuvio)'], ['triangolo', 'Triangolo (con displuvio)']], forma)}
  ${forma === 'rettangolo' ? '' : `<div class="coppia">${forma === 'trapezio' ? campo('Larghezza al colmo (cm)', 'larghezzaColmo', inCm(f.larghezzaColmo)) : ''}
  ${scelta('Lato dritto', 'dritto', [['nessuno', 'Nessuno'], ['sinistra', 'A sinistra'], ['destra', 'A destra']], latoDritto(f))}</div>`}</details>
  <details${stato.aperti.sporti || stato.vista === 'ufficio' ? ' open' : ''} data-aperto="sporti"><summary>Sporti e colmo (per l'ufficio)</summary>
    <div class="coppia">${campo('Sporto di gronda (cm)', 'sportoGronda', inCm(f.sportoGronda))}${campo('Sporto al colmo (cm)', 'sportoColmo', inCm(f.sportoColmo ?? 0))}
    ${campo('Sporto a sinistra (cm)', 'sportoSinistra', inCm(f.sportoSinistra))}${campo('Sporto a destra (cm)', 'sportoDestra', inCm(f.sportoDestra))}</div>
    <p class="piccolo">Gli sporti si misurano sul tetto.</p>
    ${campo('Listone di colmo di tutto il tetto (cm)', 'colmo', inCm(t.colmo))}
  </details>
  <div class="tasti"><button type="button" data-azione="aggiungi">➕ Aggiungi falda</button>${t.falde.length > 1 ? '<button type="button" data-azione="togli">🗑 Togli questa falda</button>' : ''}</div>
</div>`;
}
function inNumeroScritto(x) { return x == null || Number.isNaN(x) ? '' : String(x).replace('.', ','); }

// Mette nello stato quello che si scrive. Dice se bisogna ridisegnare anche le misure.
function scrivi(chiave, valore) {
  const t = stato.tetto;
  const f = t.falde[stato.falda];
  const lato = () => {
    const dritto = trova('misure').querySelector('[data-campo="dritto"]')?.value ?? 'nessuno';
    if (dritto === 'nessuno' || f.larghezzaColmo === undefined) delete f.rientroSinistra;
    else f.rientroSinistra = dritto === 'sinistra' ? 0 : f.larghezza - f.larghezzaColmo;
    // Dal lato del displuvio lo sporto laterale non c'è: basta quello di gronda.
    if (f.larghezzaColmo !== undefined) {
      if (dritto !== 'sinistra') f.sportoSinistra = 0;
      if (dritto !== 'destra') f.sportoDestra = 0;
    }
  };
  stato.nonSuoi = stato.nonSuoi.filter(x => x !== chiave);
  if (/^(lunghezza|larghezza|forma|dritto|dove)/.test(chiave)) stato.cambiato = true;
  switch (chiave) {
    case 'esempio': if (Number(valore) < 0) apriNuovo(); else apriEsempio(Number(valore)); return true;
    case 'tegola': stato.tegola = valore; delete t.primaFila; delete t.misuraColmo; return true;
    case 'pendenzaPerc': t.pendenzaPerc = inNumero(valore); return false;
    case 'frontoni': t.frontoni = valore === 'si'; return false;
    case 'colmo': t.colmo = inMm(valore); return false;
    case 'nome': f.nome = valore; return false;
    case 'dove': {
      const misura = f.lunghezza ?? f.lunghezzaInPianta;
      delete f.lunghezza; delete f.lunghezzaInPianta;
      f[valore === 'pianta' ? 'lunghezzaInPianta' : 'lunghezza'] = misura;
      return true;
    }
    case 'lunghezza': f['lunghezzaInPianta' in f ? 'lunghezzaInPianta' : 'lunghezza'] = inMm(valore); return false;
    case 'forma':
      if (valore === 'rettangolo') delete f.larghezzaColmo;
      else f.larghezzaColmo = valore === 'triangolo' ? 0 : Math.round(f.larghezza / 2) || 1;
      delete f.rientroSinistra;
      if (valore !== 'rettangolo') { f.sportoSinistra = 0; f.sportoDestra = 0; }
      return true;
    case 'dritto': lato(); return true;
    default: f[chiave] = inMm(valore); lato(); return false;
  }
}

// ---- Risultato ----
function calcola() {
  try { return { r: calcolaTetto(stato.tetto, tegola(), DATI.regole) }; } catch (e) { return { errore: e.message }; }
}

function mostraRisultato() {
  const { r, errore } = calcola();
  for (const b of document.querySelectorAll('[data-vista]')) {
    if (b.dataset.vista === stato.vista) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  }
  trova('risultato').innerHTML = dubbi() + (errore
    ? `<div class="errore" role="alert"><b>✕ Non si può calcolare.</b><br>${testo(parole(errore))}</div>${tastiMisure()}`
    : stato.vista === 'cantiere' ? cantiere(r) : ufficio(r));
}

// Misure scritte probabilmente in metri, o con uno zero di troppo.
function dubbi() {
  const f = stato.tetto.falde[stato.falda];
  return [['Lunghezza', f.lunghezza ?? f.lunghezzaInPianta], ['Larghezza', f.larghezza]].map(([nome, mm]) => {
    if (mm > 0 && mm < 300) return `<p class="avviso"><b>⚠ ${nome}:</b> hai scritto ${cm(mm)}. Forse volevi ${cm(mm * 100)}?</p>`;
    if (mm > 30000) return `<p class="avviso"><b>⚠ ${nome}:</b> hai scritto ${cm(mm)}, sono più di 30 metri. Controlla.</p>`;
    return '';
  }).join('');
}

// I nomi dei dati come sono scritti nella pagina.
const parole = messaggio => [...CAMPI_TEGOLA.filter(([k]) => k !== 'lunghezza').map(([k, nome]) => [k, `«${nome}»`]),
  ['sportoGronda', 'gronda'], ['sportoSinistra', 'sinistra'], ['sportoDestra', 'destra'], ['sportoColmo', 'colmo'],
  ['millimetri interi', 'al massimo una cifra dopo la virgola']]
  .reduce((m, [da, a]) => m.replace(new RegExp(`(?<!\\w)${da}(?!\\w)`, 'g'), a), messaggio);
// Se il calcolo si ferma per una misura a mano, si deve poterla cambiare lo stesso.
const tastiMisure = () => `<div class="tasti" style="margin-top:12px"><button type="button" data-cambia="primaFila">✏️ Cambia prima fila</button><button type="button" data-cambia="misuraColmo">✏️ Cambia misura al colmo</button></div>`;

const numeroGrande = (nome, valore, origine, cambia, classe = '') => `<div class="numero" data-numero="${nome}"><span class="nome">${nome}</span>
<span class="valore ${classe}">${valore}</span>${origine ? `<span class="origine">${testo(origine)}</span>` : ''}${
  cambia ? `<button type="button" data-cambia="${cambia}">✏️ Cambia</button>` : ''}</div>`;

const misuraAlColmo = f => (f.colmo.fabbricante === null ? f.staccoColmo : f.colmo.distanza);

// A mano la misura viene al millimetro più vicino che i passi permettono: se cambia, si dice cosa era scritto.
function origineColmo(f) {
  const scritta = stato.tetto.misuraColmo ?? tegola().misuraColmo;
  return scritta == null || cm(scritta) === cm(misuraAlColmo(f)) ? f.colmo.origine : `${f.colmo.origine}: scritto ${cm(scritta)}`;
}

function cantiere(r) {
  const f = r.falde[stato.falda];
  const c = r.cantiere[stato.falda];
  const passi = f.gruppiPassi.map(g => `${g.quanti > 1 || f.gruppiPassi.length > 1 ? `${g.quanti} × ` : ''}${cm(g.passo)}`);
  const unico = f.gruppiPassi.length === 1;
  const gia = /^(File|Passo dei listoni|Primo listone|Segni dei listoni)/;
  return `<h2>${testo(f.nome)}</h2>
<div class="numeri" style="margin-bottom:12px">
${numeroGrande('Prima fila', cm(f.posizioniListoni[0]), f.originePrimaFila, 'primaFila')}
${numeroGrande(f.colmo.fabbricante === null ? 'Stacco dal colmo' : 'Dal centro del colmo', cm(misuraAlColmo(f)), origineColmo(f), 'misuraColmo')}
${numeroGrande('File', f.file)}
${numeroGrande('Passo', unico ? cm(f.gruppiPassi[0].passo) : passi.join('<br>') || 'una fila sola', unico ? `${f.gruppiPassi[0].quanti} volte` : passi.length ? 'dalla gronda in su' : '', '', unico ? '' : 'due')}
</div>
${c.avvisi.map(a => `<p class="avviso"><b>⚠ Avviso:</b> ${testo(a)}</p>`).join('')}
<div class="riquadro"><h3>Misure da tracciare</h3>
<p>Parti sempre dal filo dell'asse conica. Segna il bordo alto di ogni listone.</p>
<ol class="segni"><li class="testa"><span>Listone</span><span>Dal filo</span><span>Passo</span></li>${f.posizioniListoni.map((p, i) => `<li><span>${i + 1}</span><b>${cm(p)}</b><small>${i ? `+ ${cm(passoNumero(f, i - 1))}` : 'prima fila'}</small></li>`).join('')}</ol></div>
<div class="riquadro"><h3>Disegno della falda</h3>${disegno(f)}</div>
<div class="riquadro"><h3>Altri dati</h3><table>${c.righe.filter(x => !gia.test(x[0])).map(([a, b]) => `<tr><th scope="row">${testo(a)}</th><td>${testo(b)}</td></tr>`).join('')}</table></div>`;
}

// Il passo numero i, letto dai gruppi del motore.
function passoNumero(f, i) {
  for (const g of f.gruppiPassi) { if (i < g.quanti) return g.passo; i -= g.quanti; }
}

function disegno(f) {
  const L = 340, A = 250, x0 = 10, y0 = 34;
  const scala = Math.min(L / f.larghezza, A / f.lunghezza);
  const largo = f.larghezza * scala, alto = f.lunghezza * scala, sx = x0 + (L - largo) / 2;
  const X = x => (sx + x * scala).toFixed(1), Y = y => (y0 + alto - y * scala).toFixed(1);
  const cima = bordiA(f, f.lunghezza);
  const linee = f.posizioniListoni.map((p, i) => {
    const { da, a } = bordiA(f, p);
    const ultima = i === f.posizioniListoni.length - 1 && f.taglioUltimaFila > 0;
    return `<line x1="${X(da)}" x2="${X(a)}" y1="${Y(p)}" y2="${Y(p)}" stroke="#6b4423" stroke-width="${ultima ? 2.5 : 1.5}"${ultima ? ' stroke-dasharray="6 4"' : ''}/>`;
  }).join('');
  const frontone = (c, x) => (c ? `<text x="${x}" y="${Y(f.lunghezza / 2)}" text-anchor="middle" font-size="12" transform="rotate(-90 ${x} ${Y(f.lunghezza / 2)})" paint-order="stroke" stroke="#fff" stroke-width="4">frontone</text>` : '');
  return `<svg viewBox="0 0 360 ${(alto + 100).toFixed(0)}" role="img" aria-label="Falda ${testo(f.nome)}: ${f.file} listoni">
<text x="180" y="20" text-anchor="middle" font-size="15" font-weight="bold">COLMO</text>
<polygon points="${X(0)},${Y(0)} ${X(f.larghezza)},${Y(0)} ${X(cima.a)},${Y(f.lunghezza)} ${X(cima.da)},${Y(f.lunghezza)}" fill="#f3e7d6" stroke="#4a2e17" stroke-width="3"/>
${linee}${frontone(f.frontoniSinistra, Number(X(0)) + 12)}${frontone(f.frontoniDestra, Number(X(f.larghezza)) - 8)}
<text x="180" y="${(y0 + alto + 20).toFixed(0)}" text-anchor="middle" font-size="15" font-weight="bold">GRONDA — ${cm(f.larghezza)}</text>
<text x="180" y="${(y0 + alto + 42).toFixed(0)}" text-anchor="middle" font-size="14">Lunghezza sul tetto: ${cm(f.lunghezza)}</text>
${f.taglioUltimaFila ? `<text x="180" y="${(y0 + alto + 56).toFixed(0)}" text-anchor="middle" font-size="12">Linea tratteggiata: ultima fila tagliata</text>` : ''}</svg>`;
}

function ufficio(r) {
  // Lo stesso avviso su più falde si scrive una volta sola.
  const uguali = new Map();
  for (const c of r.cantiere) for (const a of c.avvisi) uguali.set(a, [...(uguali.get(a) ?? []), c.nome]);
  const avvisi = [...uguali].map(([a, nomi]) => `<p class="avviso"><b>⚠ ${testo(nomi.join(', '))}:</b> ${testo(a)}</p>`).join('');
  const valore = v => (v.valore === null ? 'vuoto' : Array.isArray(v.valore) ? v.valore.join(' + ') : v.unita === 'mm' ? cm(v.valore) : `${inNumeroScritto(v.valore)}${v.scelte || !v.unita ? '' : ` ${v.unita}`}`);
  const cose = [stato.nonSuoi.includes('colmo') && `il listone di colmo (${cm(stato.tetto.colmo)})`, stato.nonSuoi.some(x => x !== 'colmo') && 'gli sporti'].filter(Boolean);
  const daScrivere = stato.cambiato && cose.length
    ? `<p class="avviso" id="nonSuoi"><b>⚠ Prima di guardare le quantità:</b> ${cose.join(' e ')} non ${stato.nonSuoi.some(x => x !== 'colmo') ? 'li hai ancora scritti tu' : 'l\'hai ancora scritto tu'}. Apri «Sporti e colmo» e controlla: cambiano listone di colmo e isolante.<br><button type="button" data-azione="controllato" style="margin-top:8px">✓ Ho controllato, vanno bene</button></p>` : '';
  return `${daScrivere}<div class="riquadro"><h2>Quantità di tutto il tetto</h2>
<table class="ufficio"><thead><tr><th>Materiale</th><th>Quantità</th><th>Unità</th><th>Nota</th><th>Come è calcolato</th></tr></thead><tbody>${
  r.ufficio.map(([voce, quanto, unita, nota]) => `<tr><th scope="row">${testo(voce)}</th><td class="qta">${testo(quanto)}</td><td class="unita">${testo(unita)}</td><td class="nota">${testo(nota)}</td>
<td class="come"><details><summary>Come è calcolato</summary><p>${testo(spiega(voce, r, REGOLE))}</p></details></td></tr>`).join('')}</tbody></table></div>
${avvisi}
<div class="riquadro"><details><summary>Regole delle quantità</summary><p class="piccolo">Nella bozza si guardano soltanto.</p><table>${
  Object.values(DATI.regole.regole).map(v => `<tr><th scope="row"><b>${testo(v.nome)}</b><br>${testo(v.frase)}</th><td>${testo(valore(v))}${v.fonte === 'DA CONFERMARE' ? `<br>${testo('DA CONFERMARE')}` : ''}</td></tr>`).join('')}</table></details></div>`;
}

// ---- Finestre ----
const MISURE = {
  primaFila: { titolo: 'Prima fila', cambia: cambiaPrimaFila, frase: 'Dal filo dell\'asse conica al bordo alto del primo listone.' },
  misuraColmo: { titolo: 'Misura al colmo', cambia: cambiaMisuraColmo, frase: '' },
};

function apriCambio(quale) {
  const m = MISURE[quale];
  const { r } = calcola();
  const f = r?.falde[stato.falda];
  const frase = quale === 'primaFila' ? m.frase : `${tegola().colmoFabbricante
    ? 'Dal centro del colmo al bordo alto dell\'ultimo listone.' : 'Dal listone di colmo alla testa della tegola.'} La misura scritta a mano vale al millimetro: non è uguale alla misura di base.`;
  const adesso = f && (quale === 'primaFila' ? [f.posizioniListoni[0], f.originePrimaFila] : [misuraAlColmo(f), f.colmo.origine]);
  trova('finestra').innerHTML = `<h2 tabindex="-1" autofocus>${m.titolo}</h2><p>${testo(frase)}</p>
<p>Adesso: <b>${adesso ? `${cm(adesso[0])} — ${testo(adesso[1])}` : 'da correggere'}</b></p>
<label><span>Misura nuova (cm)</span><input id="nuova" inputmode="decimal" autocomplete="off"></label>
<div id="sbaglio"></div>
<div class="pieno"><button type="button" class="forte" data-salva="questo">📐 Solo per questo calcolo</button>
<button type="button" class="forte" data-salva="sempre">📌 Per sempre, per questa tegola</button>
<button type="button" data-salva="base">↩ Torna alla misura di base</button>
<button type="button" data-azione="chiudi">✕ Chiudi senza cambiare</button></div>
<p class="piccolo">È una bozza: «per sempre» vale finché non chiudi la pagina.</p>`;
  trova('finestra').dataset.quale = quale;
  trova('finestra').showModal();
}

function salvaCambio(come) {
  const quale = trova('finestra').dataset.quale;
  const { cambia } = MISURE[quale];
  try {
    if (come === 'base') {
      delete stato.tetto[quale];
      stato.file = { ...stato.file, tegole: stato.file.tegole.map(t => (t.id === stato.tegola ? { ...t, [quale]: tegolaDi(DATI.tegole)[quale] } : t)) };
    } else {
      const mm = inMm(trova('nuova').value);
      const nuovo = cambia(stato.file, stato.tegola, mm, REGOLE); // il motore controlla la misura
      if (come === 'questo') stato.tetto[quale] = mm;
      else { stato.file = nuovo; delete stato.tetto[quale]; }
    }
    trova('finestra').close();
    mostraRisultato();
  } catch (e) {
    trova('sbaglio').innerHTML = `<div class="errore" role="alert"><b>✕ Misura non accettata.</b><br>${testo(e.message.replace(/ \((di questo tetto|della tegola)\)/, ''))}</div><br>`;
  }
}

// [dato, nome, in cm?]
const CAMPI_TEGOLA = [
  ['passoMin', 'Passo minimo (cm)', true], ['passoMax', 'Passo massimo (cm)', true],
  ['largCop', 'Larghezza che copre (cm)', true], ['lunghezza', 'Lunghezza (cm)', true],
  ['testaSopraListone', 'Quanto sale sopra il listone (cm)', true], ['pzPacco', 'Tegole per pacco', false],
  ['largFrontoneSinistra', 'Frontone sinistro (cm)', true], ['largFrontoneDestra', 'Frontone destro (cm)', true],
  ['largDoppioBordo', 'Doppio bordo (cm)', true], ['pzPaccoFrontone', 'Frontoni per pacco', false],
  ['pzPaccoDoppioBordo', 'Doppi bordi per pacco', false],
];

function apriTegola() {
  const t = tegola();
  trova('finestra').innerHTML = `<h2 tabindex="-1" autofocus>${testo(`${t.marca} ${t.modello}`)}</h2>
<p>Pendenza minima: <b>${t.pendMinPerc ? perc(t.pendMinPerc) : 'manca'}</b></p>
${t.passoMaxPendenza ? `<p>Il passo massimo dipende dalla pendenza: ${t.passoMaxPendenza.map(x => `fino a ${perc(x.finoA)} ${cm(x.passoMax)}`).join(', ')}, poi ${cm(t.passoMax)}.</p>` : ''}
${t.daConfermare.length ? `<div class="avviso">${testo('DA CONFERMARE')}<ul>${t.daConfermare.map(x => `<li>${testo(x)}</li>`).join('')}</ul></div>` : ''}
<div class="coppia">${CAMPI_TEGOLA.map(([k, nome, misura]) => `<label><span>${nome}</span><input inputmode="decimal" autocomplete="off" data-dato="${k}" value="${misura ? inCm(t[k]) : inNumeroScritto(t[k])}" placeholder="manca"></label>`).join('')}</div>
<div id="sbaglio"></div>
<div class="pieno"><button type="button" class="forte" data-azione="usaTegola">✓ Usa questi dati</button>
<button type="button" data-azione="baseTegola">↩ Torna ai dati di base</button>
<button type="button" data-azione="chiudi">✕ Chiudi senza cambiare</button></div>
<p class="piccolo">È una bozza: i cambi restano solo in questa pagina.</p>`;
  trova('finestra').showModal();
}

function mettiTegola(nuova) {
  stato.file = { ...stato.file, tegole: stato.file.tegole.map(t => (t.id === stato.tegola ? nuova : t)) };
  trova('finestra').close();
  mostraMisure();
  mostraRisultato();
}

const AZIONI = {
  tegola: apriTegola,
  controllato: () => { stato.nonSuoi = []; mostraRisultato(); },
  nuovo: () => { apriNuovo(); mostraMisure(); mostraRisultato(); },
  chiudi: () => trova('finestra').close(),
  baseTegola: () => mettiTegola(tegolaDi(DATI.tegole)),
  usaTegola: () => {
    const nuova = { ...tegola() };
    for (const [k, , misura] of CAMPI_TEGOLA) {
      const scritto = trova('finestra').querySelector(`[data-dato="${k}"]`).value;
      nuova[k] = (misura ? inMm(scritto) : inNumero(scritto)) ?? null;
    }
    try { controllaTegola(nuova); mettiTegola(nuova); } catch (e) {
      trova('sbaglio').innerHTML = `<div class="errore" role="alert"><b>✕ Dati non accettati.</b><br>${testo(parole(e.message))}</div><br>`;
    }
  },
  aggiungi: () => {
    const { falde } = stato.tetto;
    falde.push({ ...falde[stato.falda], nome: `Falda ${falde.length + 1}` });
    stato.falda = falde.length - 1;
    mostraMisure(); mostraRisultato();
  },
  togli: () => {
    stato.tetto.falde.splice(stato.falda, 1);
    stato.falda = 0;
    mostraMisure(); mostraRisultato();
  },
};

document.addEventListener('click', evento => {
  const b = evento.target.closest('button');
  if (!b) return;
  if (b.dataset.vista) { stato.vista = b.dataset.vista; mostraMisure(); mostraRisultato(); window.scrollTo(0, 0); }
  if (b.dataset.falda) { stato.falda = Number(b.dataset.falda); mostraMisure(); mostraRisultato(); }
  if (b.dataset.cambia) apriCambio(b.dataset.cambia);
  if (b.dataset.salva) salvaCambio(b.dataset.salva);
  if (b.dataset.azione) AZIONI[b.dataset.azione]();
});
document.addEventListener('input', evento => {
  const { campo: chiave } = evento.target.dataset;
  if (!chiave) return;
  if (scrivi(chiave, evento.target.value)) mostraMisure();
  if (chiave === 'nome') trova('misure').querySelector(`[data-falda="${stato.falda}"]`).textContent = evento.target.value;
  mostraRisultato();
});

// Ricorda quali riquadri ha aperto chi usa la pagina (non quelli aperti da soli in ufficio).
trova('misure').addEventListener('click', evento => {
  const riquadro = evento.target.closest('summary')?.parentElement;
  if (riquadro) stato.aperti[riquadro.dataset.aperto] = !riquadro.open;
});

apriEsempio(0);
if (window.innerWidth >= 900) stato.vista = 'ufficio';
mostraMisure();
mostraRisultato();
