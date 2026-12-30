// Motore della spartizione: file, colonne e pacchi di tegole.
// Tutte le misure sono in millimetri. La pendenza è in %.
// La lunghezza della falda va dal filo dell'asse conica al centro del colmo, misurata sul tetto.
'use strict';

const { eRettangolo, controllaForma, bordiA, superficieMq } = require('./forma.js');

const EPS = 1e-6;
const FILO = 0.01; // mm: scarti così piccoli sono solo decimali del conto
const QUASI = 10; // mm: sotto questa differenza si dice che il taglio è «per poco»
const PRIMA_FILA = [200, 500]; // mm: fuori di qui è un errore di scrittura (per esempio 35 invece di 350)
const cm = mm => (Math.round(mm) / 10).toString().replace('.', ',') + ' cm';
const misura = mm => (mm < 1 ? 'meno di 1 mm' : cm(mm));
const perc = p => (Math.round(p * 10) / 10).toString().replace('.', ',') + ' %';

function esigiNumero(valore, nome) {
  if (typeof valore !== 'number' || !Number.isFinite(valore) || valore <= 0) {
    throw new Error(`Manca o è sbagliata: ${nome}`);
  }
}

const numero = x => typeof x === 'number' && Number.isFinite(x);

// Un valore sbagliato in regole.json deve fermare il calcolo, non dare un numero falso.
function controllaRegola(chiave, regola, valore) {
  const errore = perche => new Error(`Regola «${regola.nome}» (${chiave}): ${perche}`);
  if (regola.vuotoPermesso && valore === null) return;
  if (regola.limiti) {
    const [min, max] = regola.limiti;
    if (!numero(valore)) throw errore('serve un numero, senza virgolette');
    if (regola.intero && !Number.isInteger(valore)) throw errore('serve un numero intero');
    if (valore < min || valore > max) throw errore(`deve stare fra ${min} e ${max} ${regola.unita}`);
  }
  if (regola.scelte) {
    const scelti = Array.isArray(regola.valore) ? valore : [valore];
    if (!Array.isArray(scelti) || !scelti.every(s => regola.scelte.includes(s))) {
      throw errore(`si può scrivere solo ${regola.scelte.join(' o ')}`);
    }
  }
}

// Prende i valori da regole.json. «modifiche» cambia una regola solo per questo tetto.
function leggiRegole(file, modifiche = {}) {
  for (const chiave of Object.keys(modifiche)) {
    if (!Object.hasOwn(file.regole, chiave)) throw new Error(`Regola sconosciuta: ${chiave}`);
  }
  const valori = {};
  for (const [chiave, regola] of Object.entries(file.regole)) {
    valori[chiave] = chiave in modifiche ? modifiche[chiave] : regola.valore;
    controllaRegola(chiave, regola, valori[chiave]);
  }
  if (valori.staccoColmoMax < valori.staccoColmo + 1) {
    throw new Error('Lo stacco massimo dal colmo deve superare quello di base di almeno 1 mm');
  }
  if (valori.sporgenzaMin > valori.sporgenzaMax) throw new Error('La sporgenza minima supera quella massima');
  for (const [lungo, minimo] of [['barraControlistoni', 'pezzoMinimo'], ['pannelloLungo', 'pannelloMinimo'], ['barraColmo', 'pezzoMinimo']]) {
    if (valori[minimo] > valori[lungo] / 2) {
      throw new Error(`«${file.regole[minimo].nome}» non può superare la metà di «${file.regole[lungo].nome}»`);
    }
  }
  return valori;
}

// Quanto si allunga una misura in pianta quando si sale sulla falda.
const fattoreFalda = pendenzaPerc => Math.sqrt(1 + (pendenzaPerc / 100) ** 2);
function lunghezzaDaPianta(inPianta, pendenzaPerc) {
  esigiNumero(inPianta, 'lunghezza in pianta');
  esigiNumero(pendenzaPerc, 'pendenza in %');
  return inPianta * fattoreFalda(pendenzaPerc);
}

// Divide lo spazio fra il primo listone e il listone di colmo.
// 1) passo dentro min–max con lo stacco dentro 3–5 cm; 2) solo se non esiste, si taglia l'ultima fila.
function spartisciAltezza(spazio, tegola, regole) {
  const { passoMin, passoMax } = tegola;
  const { staccoColmo: stacco, staccoColmoMax: staccoMax } = regole;
  const utile = spazio - stacco; // dal primo listone all'ultimo, con lo stacco di base
  if (utile < -EPS) throw new Error('Falda troppo corta: non ci sta neanche la prima fila');

  // Meno passi possibili = meno file, senza uscire dal passo massimo.
  const n = Math.max(0, Math.ceil((spazio - staccoMax - EPS) / passoMax));
  if (n * passoMin <= utile + EPS) {
    if (n === 0) return { passo: null, passi: [], stacco: spazio, taglio: 0 };
    const passo = Math.floor(Math.min(passoMax, utile / n) + EPS);
    const resto = utile - n * passo;
    if (stacco + resto <= staccoMax + 2 * EPS) {
      return { passo, passi: Array(n).fill(passo), stacco: stacco + resto, taglio: 0 };
    }
    // Falda molto lunga: i millimetri persi si sommano. Alcuni passi prendono 1 mm in più.
    const lunghi = Math.min(n, Math.floor(resto + EPS));
    const passi = Array.from({ length: n }, (_, i) => (i < lunghi ? passo + 1 : passo));
    return { passo, passi, stacco: stacco + resto - lunghi, taglio: 0 };
  }

  // Non ci sta: ultima fila tagliata in alto. Col passo minimo il pezzo tagliato via è il più piccolo.
  const passi = Math.ceil(utile / passoMin - EPS);
  const ultimo = utile - (passi - 1) * passoMin;
  return {
    passo: passi > 1 ? passoMin : null,
    passi: [...Array(passi - 1).fill(passoMin), ultimo],
    stacco,
    taglio: passi * passoMin - utile,
    // Che stacco verrebbe senza tagliare: con una fila intera in più, o con una in meno.
    staccoStretto: spazio - passi * passoMin,
    staccoLargo: spazio - (passi - 1) * passoMax,
  };
}

// Divide la larghezza in colonne.
// Senza frontoni: colonne in su, l'ultima si taglia.
// Con i frontoni: 1) senza doppio bordo; 2) con un doppio bordo accanto al frontone sinistro;
// 3) se non torna, dice di quanto allargare o stringere lo sporto e conta la soluzione che copre tutto.
// «scarto» = larghezza della falda meno larghezza dei pezzi: sopra zero avanza spazio, sotto zero manca.
function spartisciLarghezza(larghezza, tegola, frontoni, gioco) {
  if (!frontoni) {
    const colonne = Math.ceil(larghezza / tegola.largCop - EPS);
    const taglio = colonne * tegola.largCop - larghezza;
    return { tegole: colonne, colonne, doppioBordo: false, torna: true, scarto: 0, taglio: taglio < EPS ? 0 : taglio };
  }
  const spazio = larghezza - tegola.largFrontoneSinistra - tegola.largFrontoneDestra;
  if (spazio <= EPS) throw new Error('Falda troppo stretta: con i frontoni non resta posto per le tegole');

  const prova = doppioBordo => {
    const resto = spazio - (doppioBordo ? tegola.largDoppioBordo : 0);
    const n = resto / tegola.largCop;
    return [Math.floor(n + EPS), Math.ceil(n - EPS)].filter(tegole => tegole >= 1)
      .map(tegole => ({ tegole, doppioBordo, colonne: tegole + 2 + (doppioBordo ? 1 : 0), scarto: resto - tegole * tegola.largCop }));
  };
  const piuVicina = prove => prove.reduce((a, b) => (Math.abs(b.scarto) < Math.abs(a.scarto) - EPS ? b : a));
  const senza = prova(false);
  if (!senza.length) throw new Error('Falda troppo stretta: con i frontoni non resta posto per le tegole');
  const con = tegola.largDoppioBordo ? prova(true) : [];
  for (const prove of [senza, con]) {
    if (prove.length && Math.abs(piuVicina(prove).scarto) <= gioco + FILO) return { ...piuVicina(prove), torna: true, taglio: 0 };
  }
  const tutte = [...senza, ...con];
  const allarga = piuVicina(tutte.filter(p => p.scarto <= 0));
  const piuStrette = tutte.filter(p => p.scarto > 0);
  return { ...allarga, torna: false, taglio: -allarga.scarto, stringi: piuStrette.length ? piuVicina(piuStrette) : null };
}

// Passo massimo che dipende dalla pendenza: fasce in ordine, dal passo più corto al più lungo.
function controllaFasce(tegola, chi) {
  const fasce = tegola.passoMaxPendenza;
  if (fasce == null) return;
  const buone = Array.isArray(fasce) && fasce.length > 0 && fasce.every((f, i) => f && numero(f.finoA) && f.finoA > 0
    && Number.isInteger(f.passoMax) && f.passoMax >= tegola.passoMin && f.passoMax <= tegola.passoMax
    && (i === 0 || (f.finoA > fasce[i - 1].finoA && f.passoMax >= fasce[i - 1].passoMax)));
  if (!buone) throw new Error(`${chi}: passoMaxPendenza sbagliato`);
}

// La pendenza si confronta come si legge, al decimo di %. Sul confine fra due fasce vale il passo più corto.
function passoMaxA(tegola, pendenzaPerc) {
  const letta = Math.round(pendenzaPerc * 10) / 10;
  return tegola.passoMaxPendenza?.find(f => letta <= f.finoA)?.passoMax ?? tegola.passoMax;
}

// Dati obbligatori: interi. Dati facoltativi: vuoti (null) oppure giusti.
function controllaTegola(tegola) {
  const chi = `${tegola.marca} ${tegola.modello}`;
  for (const dato of ['passoMin', 'passoMax', 'largCop']) {
    if (!(Number.isInteger(tegola[dato]) && tegola[dato] > 0)) throw new Error(`${chi}: manca ${dato} (millimetri interi)`);
  }
  if (tegola.passoMin > tegola.passoMax) throw new Error(`${chi}: passoMin più grande di passoMax`);
  for (const dato of ['lunghezza', 'pendMinPerc', 'largFrontoneSinistra', 'largFrontoneDestra', 'largDoppioBordo']) {
    if (tegola[dato] != null && !(numero(tegola[dato]) && tegola[dato] > 0)) throw new Error(`${chi}: ${dato} sbagliato`);
  }
  controllaFasce(tegola, chi);
  const testa = tegola.testaSopraListone;
  if (testa != null && !(numero(testa) && testa >= 0)) throw new Error(`${chi}: testaSopraListone sbagliato`);
  for (const dato of ['pzPacco', 'pzPaccoFrontone', 'pzPaccoDoppioBordo']) {
    if (tegola[dato] != null && !(Number.isInteger(tegola[dato]) && tegola[dato] > 0)) {
      throw new Error(`${chi}: ${dato} deve essere un numero intero`);
    }
  }
}

// Avvisi gialli: il calcolo si fa lo stesso, decide chi posa.
function trovaAvvisi({ pendenzaPerc, displuvi }, tegola, regole, gronda, alto, largo) {
  const avvisi = [];
  const avviso = (codice, testo) => avvisi.push({ livello: 'giallo', codice, testo });

  if (tegola.pendMinPerc && pendenzaPerc < tegola.pendMinPerc) {
    let [mia, minima] = [perc(pendenzaPerc), perc(tegola.pendMinPerc)];
    if (mia === minima) mia = `appena meno di ${minima}`;
    avviso('pendenza', `Pendenza ${mia}: sotto il minimo della tegola (${minima}).`);
  }
  if (gronda.proposta) {
    avviso('primaFila', `Prima fila proposta a ${cm(gronda.primaFila)}: misura sulla tegola vera prima di tracciare.`);
  }
  const { sporgenza } = gronda;
  if (sporgenza === null) {
    avviso('sporgenza', 'Lunghezza della tegola non nota: la sporgenza in gronda non è controllata.');
  } else if (sporgenza < regole.sporgenzaMin - EPS || sporgenza > regole.sporgenzaMax + EPS) {
    avviso('sporgenza', `La tegola sporge ${cm(sporgenza)} in gronda: deve stare fra ${cm(regole.sporgenzaMin)} e ${cm(regole.sporgenzaMax)}.`);
  }
  if (regole.ventilazione < regole.ventilazioneMin) {
    avviso('ventilazione', `Ventilazione ${cm(regole.ventilazione)}: sotto il minimo di ${cm(regole.ventilazioneMin)}.`);
  }
  if (alto.taglio) {
    let testo = `Ultima fila da tagliare in alto di ${misura(alto.taglio)} e da fissare.`;
    if (alto.staccoStretto >= Math.max(0, regole.staccoColmo - QUASI)) {
      testo += ` Per poco: con lo stacco a ${cm(alto.staccoStretto)} non si taglia.`;
    } else if (alto.staccoLargo <= regole.staccoColmoMax + QUASI) {
      const massimo = cm(regole.staccoColmoMax);
      const largo = cm(alto.staccoLargo) === massimo ? `appena più di ${massimo}` : cm(alto.staccoLargo);
      testo += ` Per poco: con una fila in meno lo stacco è ${largo}.`;
    }
    avviso('ultimaFilaTagliata', testo);
    if (alto.passi.at(-1) < regole.distanzaMinimaListoni) {
      avviso('ultimaFilaStretta', `Ultimo listone a ${cm(alto.passi.at(-1))} dal penultimo: troppo vicino. Decidere sul posto.`);
    }
  }
  if (displuvi) {
    avviso('displuvio', 'Lungo i displuvi le tegole vanno tagliate: sono contate intere. Le tegole di colmo dei displuvi NON sono contate.');
  } else if (!largo.torna) {
    const come = p => `${p.tegole} ${p.tegole === 1 ? 'tegola' : 'tegole'} per fila, ${p.doppioBordo ? 'con' : 'senza'} doppio bordo`;
    const stringi = largo.stringi ? `, oppure stringerlo di ${misura(largo.stringi.scarto)} (${come(largo.stringi)})` : '';
    avviso('larghezzaNonTorna', `Con i frontoni la larghezza non torna: allargare lo sporto laterale di ${misura(largo.taglio)} in tutto, i due lati insieme (${come(largo)})${stringi}. Tagliare una tegola è l'ultima scelta.`);
  } else if (largo.taglio) {
    const resta = tegola.largCop - largo.taglio;
    if (resta < regole.colonnaMinima) {
      avviso('colonnaStretta', `Dell'ultima colonna restano solo ${cm(resta)}: controllare se si può fare con una colonna in meno.`);
    }
  }
  return avvisi;
}

// Tegole di ogni fila in una falda con displuvi: tutte le colonne toccate alla punta della tegola, dove la fila è più larga.
function tegoleSuiDispluvi(falda, punte, largCop) {
  return punte.map(y => {
    const { da, a } = bordiA(falda, y);
    return Math.max(1, Math.ceil(a / largCop - EPS) - Math.floor(da / largCop + EPS));
  });
}

// Prima fila: quella di questo tetto, poi quella della tegola, poi una proposta (mai 35 cm in silenzio).
// Sotto il listone la tegola è lunga «lunghezza − testa»: quello che passa il filo dell'asse conica è la sporgenza.
function misureGronda(tegola, regole, diQuestoTetto) {
  const chi = `${tegola.marca} ${tegola.modello}`;
  const testa = tegola.testaSopraListone ?? regole.testaSopraListone;
  const scritta = diQuestoTetto ?? tegola.primaFila ?? null;
  const origine = diQuestoTetto != null ? 'di questo tetto' : scritta !== null ? 'della tegola' : 'proposta, da misurare';
  if (scritta !== null && !(numero(scritta) && scritta >= PRIMA_FILA[0] && scritta <= PRIMA_FILA[1])) {
    throw new Error(`Prima fila sbagliata (${origine}): serve un numero in millimetri, fra ${PRIMA_FILA[0]} e ${PRIMA_FILA[1]}`);
  }
  if (tegola.lunghezza == null) {
    if (scritta === null) throw new Error(`Manca o è sbagliata: lunghezza della tegola ${chi}`);
    return { primaFila: scritta, testa, origine, proposta: false, sporgenza: null, sottoIlListone: scritta + regole.sporgenzaGronda };
  }
  const sottoIlListone = tegola.lunghezza - testa;
  const primaFila = scritta ?? sottoIlListone - regole.sporgenzaGronda;
  const sporgenza = sottoIlListone - primaFila;
  if (primaFila <= 0) throw new Error(`${chi}: la tegola è troppo corta (${cm(tegola.lunghezza)})`);
  if (sporgenza < 0) {
    throw new Error(`${chi}: la tegola non arriva alla gronda. Con la prima fila a ${cm(primaFila)} mancano ${misura(-sporgenza)}`);
  }
  return { primaFila, testa, origine, proposta: scritta === null, sporgenza, sottoIlListone };
}

// Cambia per sempre la prima fila di una tegola sola (null = torna alla proposta).
// Dà una copia nuova dei dati: chi la chiama decide se salvarla. I calcoli già salvati non cambiano,
// perché ogni calcolo si porta dietro la sua tegola.
function cambiaPrimaFila(fileTegole, id, primaFila, regole) {
  const tegola = fileTegole.tegole.find(t => t.id === id);
  if (!tegola) throw new Error(`Tegola sconosciuta: ${id}`);
  const nuova = { ...tegola, primaFila };
  if (primaFila !== null) {
    if (primaFila === undefined) throw new Error('Manca la prima fila');
    misureGronda(nuova, regole); // stessi controlli del calcolo
  }
  return { ...fileTegole, tegole: fileTegole.tegole.map(t => (t === tegola ? nuova : t)) };
}

function spartisciFalda(falda, tegola, regole) {
  const { lunghezza, larghezza, pendenzaPerc, frontoni } = falda;
  esigiNumero(lunghezza, 'lunghezza della falda');
  esigiNumero(larghezza, 'larghezza della falda');
  esigiNumero(pendenzaPerc, 'pendenza in %');
  if (typeof frontoni !== 'boolean') throw new Error('Manca la scelta: frontoni Sì o No');
  controllaForma(falda);
  const displuvi = !eRettangolo(falda);
  if (displuvi && frontoni) throw new Error('Tetto con displuvi e frontoni insieme: non ancora calcolato');
  controllaTegola(tegola);

  if (frontoni) {
    for (const [lato, nome] of [['Sinistra', 'sinistro'], ['Destra', 'destro']]) {
      esigiNumero(tegola[`largFrontone${lato}`], `larghezza del frontone ${nome} di ${tegola.marca} ${tegola.modello}`);
    }
  }

  const mezzoColmo = (regole.listoneColmoLarghezza / 2) * fattoreFalda(pendenzaPerc);
  const gronda = misureGronda(tegola, regole, falda.primaFila);
  let testa = 0; // con «listone» lo stacco si misura al bordo alto dell'ultimo listone
  if (regole.riferimentoColmo === 'tegola') {
    esigiNumero(tegola.lunghezza, `lunghezza della tegola ${tegola.marca} ${tegola.modello}`);
    testa = gronda.testa;
  }

  const passoMax = passoMaxA(tegola, pendenzaPerc);
  const alto = spartisciAltezza(lunghezza - gronda.primaFila - mezzoColmo - testa, { ...tegola, passoMax }, regole);
  const largo = spartisciLarghezza(larghezza, tegola, frontoni, regole.giocoLaterale);
  const file = alto.passi.length + 1;

  // Segni sul tetto, dal filo dell'asse conica al bordo alto di ogni listone.
  const posizioniListoni = [gronda.primaFila];
  for (const passo of alto.passi) posizioniListoni.push(posizioniListoni.at(-1) + passo);
  const arrotonda = x => Math.round(x);

  // Punta di ogni fila. La fila tagliata in alto ha la punta al passo normale.
  const punte = posizioniListoni.map((p, i) => p + (i === file - 1 ? alto.taglio : 0) - gronda.sottoIlListone);
  const tegoleFile = displuvi
    ? tegoleSuiDispluvi(falda, punte, tegola.largCop)
    : Array(file).fill(largo.tegole);

  // Quanti passi di ogni misura, in ordine dalla gronda.
  const gruppiPassi = [];
  for (const passo of alto.passi.map(arrotonda)) {
    const ultimo = gruppiPassi.at(-1);
    if (ultimo?.passo === passo) ultimo.quanti++;
    else gruppiPassi.push({ passo, quanti: 1 });
  }

  return {
    lunghezza, larghezza, pendenzaPerc, frontoni,
    displuvi,
    superficieMq: superficieMq(falda),
    originePrimaFila: gronda.origine,
    passoMax,
    sporgenza: gronda.sporgenza,
    file,
    passo: alto.passo,
    gruppiPassi, // da usare per i segni: nelle falde lunghe i passi possono essere due
    posizioniListoni: posizioniListoni.map(arrotonda),
    staccoColmo: alto.stacco,
    taglioUltimaFila: alto.taglio,
    colonne: largo.colonne,
    tegolePerFila: largo.tegole,
    doppioBordo: largo.doppioBordo,
    larghezzaTorna: largo.torna,
    scartoLarghezza: largo.scarto,
    taglioColonna: largo.taglio,
    tegoleFile,
    tegole: tegoleFile.reduce((a, b) => a + b, 0),
    frontoniSinistra: frontoni ? file : 0,
    frontoniDestra: frontoni ? file : 0,
    doppiBordi: largo.doppioBordo ? file : 0,
    avvisi: trovaAvvisi({ pendenzaPerc, displuvi }, tegola, regole, gronda, alto, largo),
  };
}

// Somma le falde e arrotonda i pacchi in su, sul totale del tetto.
function contaTegole(falde, tegola, regole) {
  if (!falde.length) throw new Error('Manca almeno una falda');
  if (falde.some(f => f.frontoni !== falde[0].frontoni)) throw new Error('I frontoni valgono per tutto il tetto: o tutte le falde o nessuna');
  const somma = campo => falde.reduce((tot, f) => tot + f[campo], 0);
  const conto = (pezzi, pzPacco, nome) => {
    if (pezzi === 0) return { pezzi: 0, pacchi: 0 };
    // I pezzi si sanno anche se manca il dato del pacco: si dice cosa manca.
    if (pzPacco == null) return { pezzi, pacchi: null, manca: `pezzi per pacco (${nome}) di ${tegola.marca} ${tegola.modello}` };
    return { pezzi, pacchi: Math.ceil(pezzi / pzPacco) };
  };
  // La riserva resta a parte: i pacchi si contano sul totale da ordinare.
  const pezzi = somma('tegole');
  const riserva = Math.max(0, Math.ceil((pezzi * regole.riservaTegole) / 100 - EPS));
  const { pezzi: totale, ...pacchi } = conto(pezzi + riserva, tegola.pzPacco, 'tegole');
  return {
    tegole: { pezzi, riserva, totale, ...pacchi },
    frontoneSinistra: conto(somma('frontoniSinistra'), tegola.pzPaccoFrontone, 'frontone'),
    frontoneDestra: conto(somma('frontoniDestra'), tegola.pzPaccoFrontone, 'frontone'),
    doppioBordo: conto(somma('doppiBordi'), tegola.pzPaccoDoppioBordo, 'doppio bordo'),
  };
}

module.exports = { cambiaPrimaFila, leggiRegole, lunghezzaDaPianta, spartisciFalda, contaTegole, cm, perc };
