// Motore della spartizione: file, colonne e pacchi di tegole.
// Tutte le misure sono in millimetri. La pendenza è in %.
// La lunghezza della falda va dal filo dell'asse conica al centro del colmo, misurata sul tetto.
'use strict';

const { rientri, eRettangolo, controllaForma, bordiA, superficieMq } = require('./forma.js');

const EPS = 1e-6;
const FILO = 0.01; // mm: scarti così piccoli sono solo decimali del conto
const QUASI = 10; // mm: sotto questa differenza si dice che il taglio è «per poco»
const PRIMA_FILA = [200, 500]; // mm: fuori di qui è un errore di scrittura (per esempio 35 invece di 350)
const MISURA_COLMO = [10, 300]; // mm: sotto 10 sono quasi sempre centimetri scritti per sbaglio (3 invece di 30)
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
// 1) passo dentro min–max con lo stacco fra base e massimo; 2) solo se non esiste, si taglia l'ultima fila.
function spartisciAltezza(spazio, tegola, stacco, staccoMax) {
  const { passoMin, passoMax } = tegola;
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

// La pendenza si confronta con le fasce come si legge, al decimo di %.
// Sul confine fra due fasce vale il passo più corto.
const alDecimo = p => Math.round(p * 10) / 10;

function passoMaxA(tegola, pendenzaPerc) {
  const letta = alDecimo(pendenzaPerc);
  return tegola.passoMaxPendenza?.find(f => letta <= f.finoA)?.passoMax ?? tegola.passoMax;
}

// Misura del fabbricante per l'ultimo listone: pendenze in ordine, millimetri sopra zero.
function controllaColmo(tegola, chi) {
  const c = tegola.colmoFabbricante;
  if (c == null) return;
  const buona = (c.modo === 'retta' || (c.modo === 'fasce' && numero(c.oltre) && c.oltre > 0))
    && Array.isArray(c.punti) && c.punti.length > 0
    && c.punti.every((p, i) => p && numero(p.pendenza) && numero(p.mm) && p.mm > 0 && (i === 0 || p.pendenza > c.punti[i - 1].pendenza));
  if (!buona) throw new Error(`${chi}: colmoFabbricante sbagliato`);
}

function misuraFabbricante({ modo, punti, oltre }, pendenzaPerc) {
  if (modo === 'fasce') return punti.find(p => alDecimo(pendenzaPerc) <= p.pendenza)?.mm ?? oltre;
  const dopo = punti.findIndex(p => pendenzaPerc <= p.pendenza);
  if (dopo === 0) return punti[0].mm;
  if (dopo < 0) return punti.at(-1).mm;
  const [a, b] = [punti[dopo - 1], punti[dopo]];
  return a.mm + ((b.mm - a.mm) * (pendenzaPerc - a.pendenza)) / (b.pendenza - a.pendenza);
}

// Misura al colmo scritta a mano: millimetri, oppure 0.
function controllaMisuraColmo(mm) {
  if (!(numero(mm) && (mm === 0 || (mm >= MISURA_COLMO[0] && mm <= MISURA_COLMO[1])))) {
    throw new Error(`Misura al colmo sbagliata: deve essere 0 oppure fra ${cm(MISURA_COLMO[0])} e ${cm(MISURA_COLMO[1])}`);
  }
}

// Dove va l'ultimo listone. Vince la misura di questo tetto, poi quella scritta per la tegola, poi la base:
// - tegola con la regola del fabbricante: dal centro del colmo al bordo alto dell'ultimo listone, al millimetro.
//   Il listone di colmo di Umberto è più largo di quello del fabbricante: se la testa della tegola
//   (o il listone stesso) ci batte contro, l'ultimo listone scende del minimo che serve;
// - le altre: lo stacco di Umberto dal listone di colmo, fra base e massimo.
// La misura scritta a mano non si sposta mai: se qualcosa tocca esce solo un avviso.
// «zero» = distanza fra il centro del colmo e il punto da cui parte la misura, lungo la falda.
function pianoColmo(tegola, regole, testa, pendenzaPerc, mezzoColmo, diQuestoTetto) {
  const scritta = diQuestoTetto ?? tegola.misuraColmo ?? null;
  if (scritta !== null) controllaMisuraColmo(scritta);
  const aMano = scritta === null ? null : diQuestoTetto != null ? 'di questo tetto' : 'tua';

  if (tegola.colmoFabbricante) {
    const fabbricante = misuraFabbricante(tegola.colmoFabbricante, pendenzaPerc);
    const sale = tegola.testaSopraListone ?? null; // mai i 4,8 cm della Pada
    const minimo = mezzoColmo + (sale ?? 0);
    const base = scritta ?? Math.max(fabbricante, minimo);
    return {
      origine: aMano ?? 'del fabbricante', aMano, zero: 0, base, massimo: base + 1, minimo, fabbricante, sale,
      abbassato: aMano ? 0 : base - fabbricante, posto: base - mezzoColmo, stacco: base - minimo,
    };
  }
  const allaTegola = regole.riferimentoColmo === 'tegola';
  const base = scritta ?? regole.staccoColmo;
  return {
    origine: aMano ?? 'tua, di base', aMano, zero: mezzoColmo + (allaTegola ? testa : 0),
    base, massimo: aMano ? base + 1 : regole.staccoColmoMax, minimo: 0, fabbricante: null, sale: testa,
    abbassato: 0, posto: null, stacco: allaTegola ? base : base - testa,
  };
}

// Avvisi del colmo: prima quelli della misura scritta a mano, poi quelli del fabbricante.
function avvisiColmo(colmo, regole, avviso) {
  const dentro = colmo.fabbricante !== null && colmo.sale === null && colmo.posto < -EPS;
  if (colmo.aMano) {
    if (dentro) avviso('colmoMisura', 'Con questa misura l\'ultimo listone finisce dentro il listone di colmo.');
    else if (colmo.sale !== null && colmo.stacco < EPS) avviso('colmoMisura', 'Con questa misura la testa della tegola tocca il listone di colmo.');
    else if (colmo.sale !== null && colmo.stacco > regole.staccoColmoMax + EPS) {
      const [stacco, massimo] = [cm(colmo.stacco), cm(regole.staccoColmoMax)];
      avviso('colmoMisura', stacco === massimo ? `Stacco dal listone di colmo: appena più di ${massimo}.` : `Stacco dal listone di colmo ${stacco}: più di ${massimo}.`);
    }
  }
  if (colmo.abbassato > EPS) {
    const perche = colmo.sale === null ? 'finirebbe dentro il listone di colmo' : 'la testa della tegola batterebbe contro il listone di colmo';
    avviso('colmoAbbassato', `Ultimo listone abbassato di ${misura(colmo.abbassato)} rispetto al fabbricante: ${perche}.`);
  }
  if (colmo.fabbricante !== null && colmo.sale === null && !dentro) {
    const posto = colmo.posto < 1 ? 'non c\'è posto, l\'ultimo listone va abbassato di quanto sale' : `c'è posto per ${cm(colmo.posto)}`;
    avviso('colmoPosto', `Colmo: misura quanto la tegola sale sopra il listone: qui ${posto}.`);
  }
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
  controllaColmo(tegola, chi);
  if (tegola.misuraColmo != null) controllaMisuraColmo(tegola.misuraColmo);
  const testa = tegola.testaSopraListone;
  if (testa != null && !(numero(testa) && testa >= 0)) throw new Error(`${chi}: testaSopraListone sbagliato`);
  for (const dato of ['pzPacco', 'pzPaccoFrontone', 'pzPaccoDoppioBordo']) {
    if (tegola[dato] != null && !(Number.isInteger(tegola[dato]) && tegola[dato] > 0)) {
      throw new Error(`${chi}: ${dato} deve essere un numero intero`);
    }
  }
}

// Avvisi gialli: il calcolo si fa lo stesso, decide chi posa.
function trovaAvvisi({ pendenzaPerc, displuvi }, tegola, regole, gronda, colmo, alto, largo) {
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
  avvisiColmo(colmo, regole, avviso);
  if (alto.taglio) {
    let testo = `Ultima fila da tagliare in alto di ${misura(alto.taglio)} e da fissare.`;
    const { minimo, base } = colmo;
    const dalCentro = colmo.fabbricante !== null;
    const tetto = dalCentro || colmo.aMano ? base : colmo.massimo;
    const dove = dalCentro ? 'l\'ultimo listone dal centro del colmo' : 'lo stacco';
    if (alto.staccoStretto >= Math.max(minimo, base - QUASI)) {
      testo += ` Per poco: con ${dove} a ${cm(alto.staccoStretto)} non si taglia.`;
    } else if (alto.staccoLargo <= tetto + QUASI) {
      const massimo = cm(tetto);
      const largo = cm(alto.staccoLargo) === massimo ? `appena più di ${massimo}` : cm(alto.staccoLargo);
      testo += ` Per poco: con una fila in meno ${dove} è ${dalCentro ? 'a ' : ''}${largo}.`;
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
// Col frontone su un lato dritto le tegole partono dal frontone e si tagliano sul displuvio:
// la larghezza torna sempre, il doppio bordo non serve. In punta può restare solo il frontone.
function tegoleSuiDispluvi(falda, punte, tegola, bordi) {
  const { largCop } = tegola;
  return punte.map(y => {
    const { da, a } = bordiA(falda, y);
    if (bordi.sinistra) return Math.max(0, Math.ceil((a - tegola.largFrontoneSinistra) / largCop - EPS));
    if (bordi.destra) return Math.max(0, Math.ceil((falda.larghezza - tegola.largFrontoneDestra - da) / largCop - EPS));
    return Math.max(1, Math.ceil(a / largCop - EPS) - Math.floor(da / largCop + EPS));
  });
}

// I lati dove va il frontone: quelli dritti, se il tetto ha i frontoni.
function latiConFrontone(falda) {
  const { sinistra, destra } = rientri(falda);
  return { sinistra: falda.frontoni && Math.abs(sinistra) < EPS, destra: falda.frontoni && Math.abs(destra) < EPS };
}

// Prima fila: quella di questo tetto, poi quella della tegola, poi una proposta (mai 35 cm in silenzio).
// Sotto il listone la tegola è lunga «lunghezza − testa»: quello che passa il filo dell'asse conica è la sporgenza.
function misureGronda(tegola, regole, diQuestoTetto) {
  const chi = `${tegola.marca} ${tegola.modello}`;
  const testa = tegola.testaSopraListone ?? regole.testaSopraListone;
  const scritta = diQuestoTetto ?? tegola.primaFila ?? null;
  const origine = diQuestoTetto != null ? 'di questo tetto' : scritta !== null ? 'della tegola' : 'proposta, da misurare';
  if (scritta !== null && !(numero(scritta) && scritta >= PRIMA_FILA[0] && scritta <= PRIMA_FILA[1])) {
    throw new Error(`Prima fila sbagliata (${origine}): deve stare fra ${cm(PRIMA_FILA[0])} e ${cm(PRIMA_FILA[1])}`);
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

// Cambi «per sempre» su una tegola sola (null = torna alla misura di base).
// Danno una copia nuova dei dati: chi li chiama decide se salvarla. I calcoli già salvati non cambiano,
// perché ogni calcolo si porta dietro la sua tegola.
function cambiaTegola(fileTegole, id, cambio, controlla) {
  const tegola = fileTegole.tegole.find(t => t.id === id);
  if (!tegola) throw new Error(`Tegola sconosciuta: ${id}`);
  const nuova = { ...tegola, ...cambio };
  controlla(nuova);
  return { ...fileTegole, tegole: fileTegole.tegole.map(t => (t === tegola ? nuova : t)) };
}

function cambiaPrimaFila(fileTegole, id, primaFila, regole) {
  return cambiaTegola(fileTegole, id, { primaFila }, nuova => {
    if (primaFila === undefined) throw new Error('Manca la prima fila');
    if (primaFila !== null) misureGronda(nuova, regole); // stessi controlli del calcolo
  });
}

function cambiaMisuraColmo(fileTegole, id, misuraColmo) {
  return cambiaTegola(fileTegole, id, { misuraColmo }, () => {
    if (misuraColmo !== null) controllaMisuraColmo(misuraColmo);
  });
}

function spartisciFalda(falda, tegola, regole) {
  const { lunghezza, larghezza, pendenzaPerc, frontoni } = falda;
  esigiNumero(lunghezza, 'lunghezza della falda');
  esigiNumero(larghezza, 'larghezza della falda');
  esigiNumero(pendenzaPerc, 'pendenza in %');
  if (typeof frontoni !== 'boolean') throw new Error('Manca la scelta: frontoni Sì o No');
  controllaForma(falda);
  const displuvi = !eRettangolo(falda);
  const bordi = latiConFrontone(falda);
  controllaTegola(tegola);

  for (const [lato, nome, serve] of [['Sinistra', 'sinistro', bordi.sinistra], ['Destra', 'destro', bordi.destra]]) {
    if (serve) {
      esigiNumero(tegola[`largFrontone${lato}`], `larghezza del frontone ${nome} di ${tegola.marca} ${tegola.modello}`);
    }
  }

  const mezzoColmo = (regole.listoneColmoLarghezza / 2) * fattoreFalda(pendenzaPerc);
  const gronda = misureGronda(tegola, regole, falda.primaFila);
  if (regole.riferimentoColmo === 'tegola') esigiNumero(tegola.lunghezza, `lunghezza della tegola ${tegola.marca} ${tegola.modello}`);
  const colmo = pianoColmo(tegola, regole, gronda.testa, pendenzaPerc, mezzoColmo, falda.misuraColmo);

  const passoMax = passoMaxA(tegola, pendenzaPerc);
  const alto = spartisciAltezza(lunghezza - gronda.primaFila - colmo.zero, { ...tegola, passoMax }, colmo.base, colmo.massimo);
  const largo = spartisciLarghezza(larghezza, tegola, frontoni && !displuvi, regole.giocoLaterale);
  const file = alto.passi.length + 1;

  // Segni sul tetto, dal filo dell'asse conica al bordo alto di ogni listone.
  const posizioniListoni = [gronda.primaFila];
  for (const passo of alto.passi) posizioniListoni.push(posizioniListoni.at(-1) + passo);
  const arrotonda = x => Math.round(x);

  // Punta di ogni fila. La fila tagliata in alto ha la punta al passo normale.
  const punte = posizioniListoni.map((p, i) => p + (i === file - 1 ? alto.taglio : 0) - gronda.sottoIlListone);
  if (bordi.sinistra && larghezza <= tegola.largFrontoneSinistra || bordi.destra && larghezza <= tegola.largFrontoneDestra) {
    throw new Error('Falda troppo stretta: con i frontoni non resta posto per le tegole');
  }
  const tegoleFile = displuvi
    ? tegoleSuiDispluvi(falda, punte, tegola, bordi)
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
    staccoColmo: colmo.fabbricante === null ? alto.stacco : null,
    colmo: {
      origine: colmo.origine, fabbricante: colmo.fabbricante, distanza: alto.stacco + colmo.zero, // dal centro del colmo
      abbassato: colmo.abbassato, posto: colmo.posto,
    },
    taglioUltimaFila: alto.taglio,
    colonne: displuvi && frontoni ? tegoleFile[0] + bordi.sinistra + bordi.destra : largo.colonne,
    tegolePerFila: displuvi ? tegoleFile[0] : largo.tegole, // nella prima fila
    doppioBordo: largo.doppioBordo,
    larghezzaTorna: largo.torna,
    scartoLarghezza: largo.scarto,
    taglioColonna: largo.taglio,
    tegoleFile,
    tegole: tegoleFile.reduce((a, b) => a + b, 0),
    frontoniSinistra: bordi.sinistra ? file : 0,
    frontoniDestra: bordi.destra ? file : 0,
    doppiBordi: largo.doppioBordo ? file : 0,
    avvisi: trovaAvvisi({ pendenzaPerc, displuvi }, tegola, regole, gronda, colmo, alto, largo),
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

module.exports = { controllaTegola, cambiaPrimaFila, cambiaMisuraColmo, leggiRegole, lunghezzaDaPianta, spartisciFalda, contaTegole, cm, misura, perc };
