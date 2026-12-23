/* Prototipi di design-app, pezzi comuni alle due app: i conti e le schermate.
   I dati (inventati) arrivano da dati-equity.js o dati-cryptus.js. Qui ogni totale è calcolato dalle righe:
   una posizione vale quantità × prezzo, una strategia vale contanti + posizioni, il conto è la somma delle sue strategie.
   Proto.app(D, cfg) prepara l'app per Proto.avvia. cfg.modello sceglie come ci si muove:
   «oggetti» = cinque schede in basso (Oggi, Portafoglio, Strategie...); «ambito» = in alto scegli la strategia e tutto parla di quella. */
(() => {
  const P = Proto, { S, esc, ar, num, eur, seur, pct, usd, susd, verso, fr, quote, seme, cammino, retta, sim, mini, g } = P;
  Object.assign(S, { idee: 'esame', elenco: 'mano', pa: 'm', quando: 'vivo', prova: 'a' });
  const QUANDO = [['vivo', 'Dal vivo'], ['anno', '1 anno'], ['dieci', '10 anni']];
  const N = 40, GIORNO = 864e5, due = n => String(n).padStart(2, '0');
  /* «adesso»: nei prototipi è un momento fisso; nell'app vera è quando il server ha fatto i conti (D.letto).
     finta è la linea inventata dei prototipi: nell'app vera (D.vero) non esiste. Dove manca la strada vera la linea non si disegna e resta il numero */
  let ORA = new Date(2026, 11, 22, 18, 3), finta = cammino;
  const ZERO = { oggi: 0, sett: 0, tutto: 0 }, SENZA = "La linea di questo periodo non è ancora arrivata: per ora c'è il numero.";
  const MESI = 'gen feb mar apr mag giu lug ago set ott nov dic'.split(' '), MESE = 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' ');
  const PC = [['oggi', 'Oggi'], ['sett', '7 giorni'], ['tutto', "Dall'inizio"]], PA = [['g', '1G'], ['s', '1S'], ['m', '1M'], ['t', '3M'], ['a', '1A']];
  const GIORNI = { s: 7, m: 30, t: 91, a: 365 }, NOMEPA = { g: 'da ieri', s: 'in 7 giorni', m: 'in un mese', t: 'in tre mesi', a: 'in un anno' };
  const somma = (v, f) => ar(v.reduce((t, x) => t + f(x), 0));
  /* una curva vera, se i dati la portano: righe [secondi, valore, ...] dalla più vecchia. La riporto a n punti, da un certo momento in poi;
     con meno di due righe torna null: nei prototipi allora si disegna la linea finta, nell'app vera nessuna */
  const vera = (righe, n, col = 1, da = 0) => { const v = (righe || []).filter(r => r[0] >= da); return v.length < 2 ? null : Array.from({ length: n }, (_, i) => v[Math.round(i * (v.length - 1) / (n - 1))][col]); };
  const dentro = (k, gg) => k === 'tutto' || (k === 'oggi' ? gg === 0 : gg < 7);   /* un fatto di gg giorni fa cade nel periodo k? */
  /* nell'app vera «oggi» è oggi davvero: se i dati sono rimasti a ieri, le loro righe di «oggi» diventano «ieri» */
  const giorno = gg => { const d = new Date(ORA - gg * GIORNO), n = finta === cammino ? gg : Math.round((new Date().setHours(12, 0, 0, 0) - new Date(d).setHours(12, 0, 0, 0)) / GIORNO);
    return n === 0 ? 'Oggi' : n === 1 ? 'Ieri' : d.getDate() + ' ' + MESE[d.getMonth()]; };
  const svg = d => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC = { no: svg('<circle cx="12" cy="12" r="9"/><path d="m5.5 5.5 13 13"/>'), guasto: svg('<path d="M12 3 2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.01"/>'), ora: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'), dietro: svg('<path d="m14 6-6 6 6 6"/>'), giro: svg('<path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5"/>'),
    ai: svg('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>'), regole: svg('<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>') };
  const ICONE = {
    oggi: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>', riepilogo: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>', portafoglio: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5V12h8.5"/>',
    strategie: '<path d="M12 4 3 9l9 5 9-5zM3 14.5l9 5 9-5"/>', mercato: '<path d="M5 20v-9M12 20V4M19 20v-6"/>', diario: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    idee: '<path d="M9.5 18h5M10.5 21h3M12 3a6 6 0 0 0-3.8 10.6c.6.6.9 1.3.9 2.1h5.8c0-.8.3-1.5.9-2.1A6 6 0 0 0 12 3z"/>', titoli: '<circle cx="9" cy="9" r="5.5"/><path d="M15.4 9.6a5.5 5.5 0 1 1-5.8 5.8"/>',
  }; ICONE.monete = ICONE.titoli;

  function conti(D) {
    const A = D.attivi, eu = x => ar(x / D.cambio), ora = s => due(D.ore[0] + s % (D.ore[1] - D.ore[0])) + ':' + due((s >>> 4) % 12 * 5);
    /* i soldi non investiti: contanti fermi, oppure (D.fondo) parcheggiati su un fondo che si muove come il metro.
       shortcut: il fondo rende la percentuale del metro sui soldi fermi di adesso, quando arrivano i dati veri si usa il loro guadagno */
    const resa = x => Object.fromEntries(PC.map(([k]) => [k, D.fondo ? ar(x * D.rif[k] / 100) : 0]));
    for (const [s, a] of Object.entries(A)) { const mem = {}; Object.assign(a, { s, id: s.toLowerCase().replace(/[^a-z0-9]+/g, '-') /* BRK.B: negli indirizzi passano solo lettere, cifre e trattini */, pos: [], mossa: k => a.c['gsmta'.indexOf(k)], inizio: k => a.p / (1 + (a.mossa(k) ?? 0) / 100),
      linea: k => mem[k] ||= a.serie && a.serie[k] && a.serie[k].length > 1 ? a.serie[k] : finta(seme(s + k), N, a.inizio(k), a.p, a.p * { g: .004, s: .008, m: .013, t: .02, a: .035 }[k]) }); }
    D.strategie.forEach((st, i) => {
      st.c = 'c' + (i % 5 + 1); st.giorni ??= D.giorni; st.dal ??= D.dal;   /* i colori sono cinque: oltre la quinta strategia si ricomincia (il nome è sempre scritto) */
      st.pos = st.posizioni.map(p => { const a = A[p.s]; console.assert(a, 'attivo sconosciuto: ' + p.s); const v = p.v || 1, costo = eu(p.q * p.pm);
        const da = k => dentro(k, p.gg) ? p.pm : a.inizio(k === 'oggi' ? 'g' : 's'), gu = k => eu(v * p.q * (a.p - da(k))), mem = {};   /* comprata dentro il periodo: si parte dal prezzo pagato */
        const x = { ...p, a, v, st, costo, linea: k => mem[k] ||= finta(seme(p.s + st.id + k), 24, da(k), a.p, a.p * .005), ora: p.ora || (D.vero ? '' : ora(seme(p.s + st.id))), g: { tutto: gu('tutto'), oggi: gu('oggi'), sett: gu('sett') },
          /* nell'app vera, se il server non manda quanto si è mosso il prezzo nel periodo, il guadagno di quel periodo non si sa: la riga lo dice, non scrive zero */
          no: D.vero ? { oggi: !dentro('oggi', p.gg) && a.mossa('g') == null, sett: !dentro('sett', p.gg) && a.mossa('s') == null } : {} }; x.vale = ar(costo + x.g.tutto); a.pos.push(x); return x; });
      st.chiuse.forEach(c => { c.ora ||= D.vero ? '' : ora(seme(c.s + st.id + 'c')); c.st = st; });
      const chiusi = k => somma(st.chiuse.filter(c => dentro(k, c.gg)), c => c.g);
      const fermi = ar(st.soldi + chiusi('tutto') - somma(st.pos, p => p.costo)); st.resa = st.resaVera || (D.vero ? ZERO : resa(fermi));   /* nell'app vera quello che ha reso il fondo lo dice il server */
      st.contanti = ar(fermi + st.resa.tutto); st.titoli = somma(st.pos, p => p.vale); st.vale = ar(st.contanti + st.titoli);
      st.g = { tutto: ar(st.vale - st.soldi), oggi: ar(somma(st.pos, p => p.g.oggi) + chiusi('oggi') + st.resa.oggi), sett: ar(somma(st.pos, p => p.g.sett) + chiusi('sett') + st.resa.sett) };
      console.assert(fermi >= 0, st.id + ': contanti sotto zero'); console.assert(Math.abs(st.g.tutto - somma(st.pos, p => p.g.tutto) - chiusi('tutto') - st.resa.tutto) < .011, st.id + ': il guadagno non è la somma delle righe');
      const mem = {}, daQuando = k => k === 'tutto' || !st.curva ? 0 : st.curva.at(-1)[0] - (k === 'oggi' ? D.oggiMs / 1e3 : 7 * 86400);
      /* se il server manda già le tre finestre (st.curve, come per il conto) si usano quelle, esatte; altrimenti si taglia la curva intera a tempo */
      const fin = k => st.curve && st.curve[k === 'sett' ? 'sette' : k], riga = (k, col) => fin(k) ? vera(fin(k), N, col) : vera(st.curva, N, col, daQuando(k));
      /* il metro di questa strategia, se la sua curva lo porta nella terza colonna: una strategia nata dopo il conto si confronta dal suo giorno, non da quello del conto */
      st.lineaRif = k => ((fin(k) || st.curva || [[]])[0] || []).length > 2 ? riga(k, 2) : null;
      st.linea = k => mem[k] ||= riga(k, 1) || finta(seme(st.id + k), N, st.vale - st.g[k], st.vale, Math.max(st.titoli * { oggi: .0012, sett: .0025, tutto: .004 }[k], Math.abs(st.g[k]) * .06));   /* senza posizioni la linea non è un righello: trema un poco attorno a quello che ha guadagnato */
    });
    /* le voci fuori dalle strategie (abbonamento, rendite, costi) toccano i soldi liberi: euro col segno, gg giorni fa.
       rf è quello che ha reso il fondo, rl lo stesso con le voci del periodo: è il guadagno dei soldi liberi */
    const voci = [...(D.voci || []), ...(D.prima ? [{ nome: D.prima.nome || 'Costi fuori dalle prove', euro: D.prima.g, gg: D.prima.gg, testo: D.prima.testo }] : [])], rf = D.resaLiberi || (D.vero ? ZERO : resa(D.liberi)), rl = Object.fromEntries(PC.map(([k]) => [k, ar(rf[k] + somma(voci.filter(x => dentro(k, x.gg)), x => x.euro))]));
    const nel = D.strategie.filter(s => s.gruppo === 'conto'), mem = {};
    const C = D.conto = { id: 'tutto', nome: D.parole.conto, breve: D.parole.tu, eConto: true, voci, fondoLiberi: rf, giorni: D.giorni, dal: D.dal, liberi: ar(D.liberi + rl.tutto), resaLiberi: rl, soldi: ar(somma(nel, s => s.soldi) + D.liberi),
      resa: Object.fromEntries(PC.map(([k]) => [k, ar(somma(nel, s => s.resa[k]) + rl[k])])), titoli: somma(nel, s => s.titoli), pos: nel.flatMap(s => s.pos), chiuse: nel.flatMap(s => s.chiuse), g: {} };
    C.resaNo = Object.fromEntries(PC.map(([k]) => [k, nel.some(s => s.resaNo && s.resaNo[k])]));
    C.contanti = ar(somma(nel, s => s.contanti) + C.liberi); C.vale = ar(C.contanti + C.titoli); for (const [k] of PC) C.g[k] = ar(somma(nel, s => s.g[k]) + rl[k]);
    C.linea = k => mem[k] ||= vera(D.curve && D.curve[k === 'sett' ? 'sette' : k], N) || (D.vero ? null : nel.map(s => s.linea(k)).reduce((t, l) => t.map((x, i) => x + l[i]), Array.from({ length: N }, (_, i) => C.liberi - rl[k] * (1 - i / (N - 1)))));
    console.assert(C.soldi === D.partenza, 'i soldi di partenza non tornano: ' + C.soldi); console.assert(Math.abs(C.vale - C.soldi - C.g.tutto) < .011, 'il conto non è la somma delle strategie');
    /* il totale del server, quando arriva: lo si confronta con la somma fatta qui, e se non coincidono lo si dice (avvisi) */
    if (D.server && D.server.vale != null) C.scarto = ar(C.vale - D.server.vale);
  }

  P.app = (D, cfg) => {
    ORA = D.letto ? new Date(D.letto * 1000) : new Date(2026, 11, 22, 18, 3); finta = D.vero ? () => null : cammino;
    conti(D); S.rif = cfg.confronto === false ? 'no' : 'si';
    const W = D.parole, A = D.attivi, C = D.conto, lista = D.strategie, ST = Object.fromEntries(lista.map(s => [s.id, s])), ambiti = cfg.modello === 'ambito', radice = ambiti ? 'riepilogo' : 'oggi';
    const usd = W.prezzo || P.usd, susd = W.sprezzo || P.susd;   /* un'app con i prezzi in un'altra moneta porta le sue due funzioni */
    const gruppi = [...new Set(lista.map(s => s.gruppo))], scopo = () => ST[S.ambito] || C;
    const vai = (h, cl, x, altro = '') => `<a class="${cl}" href="#${h}" data-vai="${h}"${altro}>${x}</a>`;
    /* aprire una strategia: nel modello «ambito» vuol dire sceglierla in alto, nell'altro aprire la sua pagina */
    const aStrat = (st, cl, x) => ambiti ? vai(radice, cl, x, ` data-set="ambito=${st.id}"`) : vai('strategia-' + st.id, cl, x);
    /* --n e --i dicono al pollice quante sono le scelte e su quale sta */
    const seg = (k, voci, nome, cl = '') => { const i = voci.findIndex(v => v[0] === S[k]); return `<div class="seg ${cl}${i < 0 ? ' nessuno' : ''}" style="--n:${voci.length};--i:${Math.max(i, 0)}" role="group" aria-label="${nome}">${voci.map(([v, t]) => `<button data-set="${k}=${v}">${t}</button>`).join('')}</div>`; };
    const sf = '<em class="sf">soldi finti</em>', fine = () => S.stato === 'ok' ? 'adesso' : W.fermiBreve;
    const dalG = d => (/^(1|8|11)\D/.test(d) ? "dall'" : 'dal ') + d;   /* «dall'11 dicembre», non «dal 11» */
    const per = (k, o) => k === 'oggi' ? (D.aperta === false ? "nell'ultima seduta" : 'oggi') : k === 'sett' ? 'in 7 giorni' : dalG(o.dal);
    const tempi = ms => { const q = f => { const d = new Date(ORA - ms * (1 - f)); return ms <= GIORNO ? due(d.getHours()) + ':' + due(d.getMinutes()) : ms <= 120 * GIORNO ? d.getDate() + ' ' + MESI[d.getMonth()] : MESI[d.getMonth()] + ' ' + d.getFullYear() % 100; }; return { x: [q(0), q(1 / 3), q(2 / 3), fine()], a: q, fine: fine() }; };
    const rifDi = (o, k) => (o.rif || D.rif)[k];   /* quanto ha fatto il metro nel periodo: quello della strategia se i dati lo portano, altrimenti quello del conto */
    const rifLinea = (o, k, v0) => { const r = o.eConto ? vera(D.curve && D.curve[k === 'sett' ? 'sette' : k], N, 2) : o.lineaRif(k); return r ? r.map(x => x / r[0] * v0) : finta(seme('rif' + k), N, v0, v0 * (1 + D.rif[k] / 100), v0 * { oggi: .0006, sett: .0015, tutto: .003 }[k]); };
    const ordina = v => [...v].sort((a, b) => S.ordina === 'g' ? b.g[S.periodo] - a.g[S.periodo] : b.vale - a.vale);
    const quanti = (n, uno, tanti) => n + ' ' + (n === 1 ? uno : tanti);
    /* ogni schermata ha due piani: il palco con la cosa che conta, e il telo con le liste che gli sale sopra */
    const piani = (su, giu, cl = '') => `<div class="palco ${cl}">${su}</div><div class="telo">${giu}</div>`;
    /* la linea di tendenza: la retta in mezzo ai punti, e una parola che dice da che parte va */
    const tendenza = p => { const t = retta(p), d = (t.at(-1) - t[0]) / Math.abs(t[0] || 1); return { punti: t, parola: d > .002 ? 'in salita' : d < -.002 ? 'in discesa' : 'piatta' }; };
    const cambioA = (da, conEuro, d = 2) => (v, q) => `${fr(v - da, (conEuro ? conEuro(v - da) + ' · ' : '') + pct((v / da - 1) * 100, d))} <span>${q}</span>`;

    /* ---- il numero grande con la sua frase ---- */
    /* la percentuale del periodo è guadagno su soldi messi: sta accanto agli euro e deve dire la stessa cosa. Quella «a tempo» del server (st.perc) può avere
       il segno opposto quando i soldi sono entrati in più volte, e il metro con cui la si confronta (st.rif) è già «gli stessi soldi negli stessi giorni» */
    const mio = (o, k) => o.g[k] / (o.vale - o.g[k]) * 100;
    const chiusa = D.aperta === false, PCv = chiusa ? [['oggi', 'Ultima seduta'], PC[1], PC[2]] : PC, nomePa = k => k === 'g' && chiusa ? "nell'ultima seduta" : NOMEPA[k];   /* a Borsa chiusa «oggi» non è oggi */
    const trova = o => { const k = S.periodo, r = rifDi(o, k), m = ar(mio(o, k), 1), conf = `${W.rifArt} ha fatto ${pct(r)} ${per(k, o)}: ${o.eConto ? 'sei' : 'è'} ${m > r ? 'sopra' : m < r ? 'sotto' : 'alla pari'}.`;
      return o.pos.length ? conf : o.stato ? esc(o.stato) : `Adesso non c'è niente di comprato: è tutto ${esc(K.in)}. ${conf}`; };
    /* la mossa di un prezzo in un periodo; null vuol dire che allora non c'era ancora */
    const ALLORA = { g: 'Ieri', s: 'Sette giorni fa', m: 'Un mese fa', t: 'Tre mesi fa', a: 'Un anno fa' };
    const MANCA = '<span class="manca">manca il dato</span>';
    /* un prezzo senza mossa in un periodo: o allora non c'era ancora, o il server quel periodo non lo manda (a.manca). Sono due cose diverse e si dicono diverse */
    /* la mossa in dollari di un periodo (a.cu, fatto come a.c): si legge dove quella in euro manca, con la parola «in dollari», e non entra in nessun conto in euro */
    const mUsd = (a, k) => a.mossa(k) == null && a.cu ? a.cu['gsmta'.indexOf(k)] ?? null : null, vista = (a, k) => a.mossa(k) ?? mUsd(a, k);
    const mossaT = (a, k) => { const m = vista(a, k); return m == null ? (a.manca ? MANCA : `<span class="manca">non c'era ancora</span>`) : fr(m, pct(m)); };
    /* o.sottoPerc spiega perché la percentuale del server (o.perc) è un'altra: si mostra solo nei periodi in cui i due numeri, scritti con due decimali, sono davvero diversi */
    const eroe = (o, cosa) => { const k = S.periodo, gk = o.g[k], m = mio(o, k), altra = o.sottoPerc && o.perc && o.perc[k] != null && ar(m, 2) !== ar(o.perc[k], 2);
      return `<section class="eroe ${o.c || ''}"><p class="cosa">${cosa} · ${sf}</p><p class="big num">${eur(o.vale)}</p><p class="cambio">${fr(gk, seur(gk) + ' · ' + pct(m, 2))} <span>${per(k, o)}</span></p>${altra ? `<p class="cosa perche">${esc(o.sottoPerc)}</p>` : ''}</section>`; };
    const grafico = o => { const k = S.periodo, mia = o.linea(k), nome = o.eConto ? W.tu : o.breve, rl = mia && rifLinea(o, k, mia[0]), con = S.rif === 'si' && !!rl, te = con || !mia ? null : tendenza(mia);
      return `<section class="grafico ${o.c || ''}">${W.giovane && o.giorni < 14 ? `<p class="vuoto">${W.giovane} <b>Siamo al giorno ${o.giorni}.</b></p>${seg('periodo', PCv, 'Periodo')}<p class="trova">${trova(o)}</p>` : !mia ? `<p class="vuoto">${SENZA}</p>${seg('periodo', PCv, 'Periodo')}<p class="trova">${trova(o)}</p>` :
        `<div class="legenda"><span class="quando"></span>${con ? `<span class="l rif"><i></i>${W.rif} <b class="num" data-l="1"></b></span>` : `<span class="l tend"><i></i>Tendenza <b>${te.parola}</b></span>`}</div>
        ${g({ serie: [{ punti: mia, classe: 'tu', nome }, con ? { punti: rl, classe: 'rif', nome: W.rif } : { punti: te.punti, classe: 'tend', nome: 'Tendenza' }], fmt: num, lungo: eur, alto: 200, area: true, vivo: { da: mia[0], fmt: eur, cambio: cambioA(mia[0], seur) }, tempo: tempi(k === 'oggi' ? D.oggiMs : Math.min(k === 'sett' ? 7 : 1e9, o.giorni) * GIORNO), alt: `Andamento di ${nome}${con ? ' e di ' + W.rif : ''}, ${per(k, o)}. Parte da ${eur(mia[0])} e arriva a ${eur(o.vale)}.` })}
        ${seg('periodo', PCv, 'Periodo')}<p class="trova">${trova(o)}${con ? ' <span class="faint">' + W.rifNota + '</span>' : ''}</p>${rl ? `<button class="interr" data-azione data-set="rif=${con ? 'no' : 'si'}">${con ? 'Togli il confronto' : 'Confronta con ' + W.rif}</button>` : ''}`}</section>`; };

    /* ---- righe ---- */
    const rigaPos = (p, sotto, k = S.periodo) => `<li>${vai(W.attivo + '-' + p.a.id, 'riga', `${sim(p.s)}<span class="chi"><b>${p.s}${p.v < 0 ? ' <i class="contro">contro</i>' : ''}</b><small>${sotto}</small></span>${mini(p.linea(k), verso(p.g[k]))}<span class="val"><b class="num">${eur(p.vale)}</b>${p.no[k] ? MANCA : fr(p.g[k], seur(p.g[k]))}</span>`)}</li>`;
    const comprata = p => `${W.qta(p)} a ${usd(p.pm)}`;
    /* i soldi non investiti: di solito contanti; un'app può dire dove stanno davvero (Equity Desk: sul fondo S&P 500, che si muove) */
    const K = W.cassa || { nome: 'Contanti', in: 'in contanti', breve: 'in contanti', libera: 'Contanti liberi', sim: '€', pronta: 'pronti per il prossimo acquisto', tutta: 'tutti i soldi di questa strategia', di: 'di questa strategia', tutte: 'di tutte le strategie, più quelli liberi' }, Kin = K.in[0].toUpperCase() + K.in.slice(1);
    const rigaSoldi = (quanto, nome, sotto, gk) => `<li><div class="riga ferma"><span class="sim cassa${K.sim.length > 1 ? ' parola' : ''}" aria-hidden="true"><b>${esc(K.sim)}</b></span><span class="chi"><b>${esc(nome)}</b><small>${sotto}</small></span><span></span><span class="val"><b class="num">${eur(quanto)}</b>${!D.fondo ? '' : gk == null ? MANCA : fr(gk, seur(gk))}</span></div></li>`;
    /* quanto ha reso la riga dei soldi fermi nel periodo; null quando il server non permette di leggerla da sola (resaNo) */
    const resaDi = (o, k = S.periodo) => o.resaNo && o.resaNo[k] ? null : o.resa[k];
    const statoBreve = st => st.pos.length ? `${quanti(st.pos.length, W.attivo, W.attivi)}${st.posti ? ' su ' + st.posti : ''} · ${eur(st.contanti, 0)} ${K.breve}` : 'tutta ' + K.breve;
    /* tante righe (più di TANTE): prima le due somme, comprate e contro, poi le prime sei, e il resto dentro «Tutte le N posizioni».
       Va usata dentro un <ul class="righe">: lo chiude e lo riapre attorno al pezzo che si apre. */
    const TANTE = 12, tante = st => st.pos.length > TANTE;
    const somme = (st, k) => [[1, 'Comprate'], [-1, 'Scommesse contro']].map(([v, nome]) => { const x = st.pos.filter(p => p.v === v), gk = somma(x, p => p.g[k]);
      return x.length ? `<li><div class="riga ferma"><span class="sim cassa parola" aria-hidden="true"><b>${x.length}</b></span><span class="chi"><b>${nome}</b><small>${quanti(x.length, W.attivo, W.attivi)}</small></span><span></span><span class="val"><b class="num">${eur(somma(x, p => p.vale))}</b>${fr(gk, seur(gk))}</span></div></li>` : ''; }).join('');
    const righePos = (st, v, riga, k = S.periodo) => !tante(st) ? v.map(riga).join('') : `${somme(st, k)}${v.slice(0, 6).map(riga).join('')}</ul><details class="tante"><summary class="tutti">Tutte le ${v.length} posizioni</summary><ul class="righe">${v.slice(6).map(riga).join('')}</ul></details><ul class="righe">`;
    const rigaStrat = (st, k = S.periodo) => `<li>${aStrat(st, 'riga ' + st.c, `<i class="pallino"></i><span class="chi"><b>${esc(st.breve)}</b></span>${mini(st.linea(k), verso(st.g[k]))}<span class="val"><b class="num">${eur(st.vale)}</b>${fr(st.g[k], seur(st.g[k]))}</span><small class="sotto">${statoBreve(st)}</small>`)}</li>`;
    const etichette = st => `<p class="tags"><span class="tag">${W.gruppi[st.gruppo]}</span><span class="tag">non dimostrata</span>${st.italia === false ? `<span class="tag no">${IC.no}Oggi dall'Italia non si può usare.</span>` : ''}</p>`;
    const fetta = parti => { const q = quote(parti.map(x => x[1])); return `<div class="quote" role="img" aria-label="${parti.map((x, i) => `${esc(x[0])} ${q[i]}%`).join(', ')}">${parti.map((x, i) => `<i class="${x[2]}" style="flex:${Math.max(q[i], 1)}"></i>`).join('')}</div>
      <table class="leg"><tbody>${parti.map((x, i) => `<tr><th scope="row">${x[3] ? aStrat(x[3], 'v', `<i class="pallino ${x[2]}"></i>${esc(x[0])}`) : `<span class="v"><i class="pallino ${x[2]}"></i>${esc(x[0])}</span>`}</th><td class="num">${eur(x[1])}</td><td class="num">${q[i]}%</td></tr>`).join('')}</tbody></table>`; };
    /* una barra di avanzamento: «fatto su tanti», oppure una percentuale data a mano */
    const passo = (nome, fatto, su, p = su ? fatto / su * 100 : null) => `<div class="passo"><span>${nome}</span><b class="num">${fatto}${su ? ' su ' + su : ''}</b>${p == null ? '' : `<i style="--p:${Math.max(0, Math.min(100, p))}%"></i>`}</div>`;
    const freno = () => { const f = D.freno, ora = f.ora(C); return `<h2>Quanto può perdere</h2><section class="foglio"><p>${f.testo}</p><div class="freno" role="img" aria-label="${f.adesso(ora)}"><i style="--p:${Math.min(100, ora / f.fermo * 100)}%"></i>${f.avviso ? `<u style="--p:${f.avviso / f.fermo * 100}%"></u>` : ''}</div><p class="nota">${f.adesso(ora)}</p></section>`; };
    const dietro = () => `<div class="dietro"><button data-indietro>${IC.dietro}Indietro</button></div>`;
    const vuoto = t => `<p class="vuoto">${t}</p>`;
    const avviso = s => s === 'guasto' ? `<div class="guasto">${IC.guasto}<div><b>${W.guasto[0]}</b>${W.guasto[1]}</div>${W.riprova ? `<div data-azioni><button data-subito data-esito="${W.riprova}">Riprova</button></div>` : ''}</div>` : s === 'vecchi' ? `<p class="vecchi">${IC.ora}<span><b>${W.vecchi[0]}</b> ${W.vecchi[1]}</span></p>` : '';

    /* ---- pezzi scritti nei dati: una schermata nuova è un elenco di [tipo, ...cose]. I testi arrivano dai dati di casa, quindi possono avere <b>.
       h titolo · p frasi · nota · vuoto · kv [[nome, valore, sotto]] · passi [[nome, fatto, su, percento]] · fatti [[quando, testo, esito]]
       gente [[id, nome, AI o Regole, sotto]] · vai indirizzo, testo · decidi {testo, bottone, conferma, esito} · graf {serie: [[nome, classe, da, a, scossa]], fmt, giorni, frase, alt} ---- */
    const B = {
      h: (t, s) => `<h2>${t}${s ? `<small>${s}</small>` : ''}</h2>`,
      p: (...t) => `<section class="foglio">${t.map(x => `<p>${x}</p>`).join('')}</section>`,
      nota: t => `<p class="nota pad">${t}</p>`, vuoto,
      kv: v => `<dl class="kv foglio">${v.map(([k, x, sotto]) => `<div><dt>${k}${sotto ? `<small>${sotto}</small>` : ''}</dt><dd class="num">${x}</dd></div>`).join('')}</dl>`,
      passi: v => `<section class="foglio">${v.map(x => passo(...x)).join('')}</section>`,
      fatti: v => `<ol class="diario">${v.map(([q, t, e]) => `<li><div class="fatto due"><time>${q}</time><span class="chi"><b>${t}</b></span>${e ? `<span class="tag">${e}</span>` : ''}</div></li>`).join('')}</ol>`,
      gente: v => `<ul class="righe">${v.map(([id, nome, tipo, sotto]) => `<li>${vai('chi-' + id, 'riga', `<span class="sim giro" aria-hidden="true">${tipo === 'AI' ? IC.ai : IC.regole}</span><span class="chi"><b>${nome}</b><small>${sotto}</small></span><span></span><span class="tag">${tipo}</span>`)}</li>`).join('')}</ul>`,
      vai: (h, t) => vai(h, 'tutti', t),
      /* una decisione: il primo tocco chiede conferma con parole sue, il secondo scrive l'esito. Senza bottone è solo un avviso */
      decidi: c => `<section class="foglio comando"${c.bottone ? ' data-azioni' : ''}><p>${c.testo}</p>${c.bottone ? `<button data-conferma="${esc(c.conferma)}" data-esito="${esc(c.esito)}"${c.azione ? ` data-cmd="${esc(c.azione)}" data-cosa="${esc(c.cosa || '')}"` : ''}>${c.bottone}</button>` : ''}</section>`,
      graf: c => { const coda = c.fmt === 'perc' ? '%' : '', serie = c.serie.map(([nome, classe, da, a, scossa, punti], i) => ({ nome, classe, punti: punti || finta(seme(nome + i), N, da, a, scossa) })).filter(s => s.punti);
        if (!serie.length) return c.frase ? `<section class="grafico"><p class="trova">${c.frase}</p></section>` : '';   /* app vera senza punti veri: resta la frase, la linea no */
        return `<section class="grafico"><div class="legenda"><span class="quando"></span>${serie.map((s, i) => `<span class="l ${s.classe}"><i></i>${s.nome} <b class="num" data-l="${i}"></b></span>`).join('')}</div>
        ${g({ serie, fmt: (v, d) => num(v, d) + coda, lungo: c.fmt === 'eur' ? eur : v => num(v, c.d ?? 0) + coda, alto: 170, tempo: tempi(c.giorni * GIORNO), alt: c.alt })}${c.frase ? `<p class="trova">${c.frase}</p>` : ''}</section>`; },
    }, blocchi = v => v.map(([t, ...a]) => B[t](...a)).join('');

    /* ---- da te: la riga in testa a Oggi. Dice se c'è qualcosa da decidere; il foglio della decisione (o della cosa da sapere) le sta subito sotto ---- */
    const caso = () => D.vero ? (D.daTe || []).find(c => c.strada) : (D.casi || {})[S.caso];
    /* nei prototipi la decisione è il caso di prova scelto in alto; nell'app vera sono tutte quelle che il server manda (D.daTe), una sotto l'altra */
    const tocca = () => { const v = D.vero ? D.daTe || [] : [caso()].filter(Boolean); return `<p class="da-te"><b>Da te</b>${!v.length ? W.niente.split('. ')[0] + '.' : (v.length > 1 ? v.length + ' decisioni' : 'Una decisione') + ', qui sotto.' + (v.some(c => c.bottone) ? '' : ' Da qui non si preme: si scrive in chat.')}</p>${v.map(B.decidi).join('')}`; };
    /* in tasca, dopo tasse e costi, accanto agli stessi soldi tenuti fermi. I due numeri arrivano dai dati (D.tasca): finché mancano il posto resta vuoto, qui non si stima */
    const tasca = () => { const T = D.tasca, c = v => v == null ? '<span class="manca">non ancora contato</span>' : eur(v); return T ? `<h2>In tasca<small>dopo tasse e costi</small></h2><dl class="dati"><div><dt>${W.tu}</dt><dd class="num">${c(T.tu)}</dd></div><div><dt>${T.fermo}</dt><dd class="num">${c(T.fermi)}</dd></div></dl><p class="nota pad">${T.nota}</p>` : ''; };
    /* il verdetto di una prova e il suo gemello stupido: la stessa idea senza la parte furba. Tutti e due arrivano dai dati; se mancano lo si dice */
    const esame = st => { const v = st.verdetto, x = st.gemello, m = ar(mio(st, 'tutto'), 1), d = x && x.g != null ? ar(m - x.g, 1) : 0;
      return `<h2>Il verdetto<small>${v ? esc(v.quando) : 'senza data'}</small></h2><section class="foglio"><p>${v ? esc(v.regola) : 'Questa prova non ha ancora una data di verdetto.'}</p></section>
      <h2>Il suo gemello stupido</h2>${!x ? B.p(W.senzaGemello || 'Non ha ancora un gemello: manca il termine di paragone.') : B.p(esc(x.cosa)) + (x.g == null ? B.nota('Il gemello non è ancora misurato.') :
        B.graf({ serie: [[esc(st.breve), 'tu', 0, m, Math.abs(m) * .5 + .3], ['Gemello', 'rif', 0, x.g, Math.abs(x.g) * .5 + .3]], fmt: 'perc', d: 1, giorni: st.giorni, frase: `${dalG(st.dal).replace(/^d/, 'D')} la strategia ha fatto ${pct(m)}, il gemello ${pct(x.g)}: ${d ? `è ${d > 0 ? 'avanti' : 'indietro'} di ${num(Math.abs(d), Math.abs(d) % 1 ? 1 : 0)} ${Math.abs(d) === 1 ? 'punto' : 'punti'}` : 'sono alla pari'}.`, alt: `La strategia e il suo gemello ${dalG(st.dal)}: ${pct(m)} contro ${pct(x.g)}.` }))}
      ${B.nota('Il gemello stupido è la stessa idea senza la parte furba. Se la strategia non lo batte, la parte furba non serve.')}`; };
    /* da dove arriva il guadagno del conto: una riga per strategia, i soldi liberi, le voci, e il totale che è la loro somma */
    const daDove = () => { const sto = D.vero && D.daDove && D.daDove.storia, pg = sto && sto.length > 1 ? sto.map(x => ar(x[1] + x[2] + x[4])) : undefined, pc = pg && sto.map(x => ar(-x[3])),   /* app vera: la storia vera di guadagni e costi, righe [secondi, rendite, mercato, costi, scommesse] */
      r = (n, v) => [n, fr(v, seur(v))], co = -somma(C.voci.filter(x => x.euro < 0), x => x.euro), lordo = ar(C.g.tutto + co), tutto = ar(C.soldi * (1 + D.rif.tutto / 100)), d = ar(C.vale - tutto);
      return `${B.h('Da dove arriva', dalG(C.dal))}${B.kv([...lista.filter(s => s.gruppo === 'conto').map(s => r(esc(s.breve), s.g.tutto)), ...(D.fondo ? [r(K.libera, C.fondoLiberi.tutto)] : []), ...C.voci.map(x => r(x.nome, x.euro)), ['<b>Totale</b>', fr(C.g.tutto, seur(C.g.tutto))]])}${C.voci.filter(x => x.testo).map(x => B.nota(esc(x.testo))).join('')}
        ${D.fondo ? B.nota(`Con tutto ${W.rifSu} sarebbero stati ${eur(tutto)}. Le scelte del desk hanno ${d < 0 ? 'tolto' : 'aggiunto'} ${eur(Math.abs(d))}.`) : ''}
        ${W.costi && co && (!D.vero || pg) ? B.h(W.costi[0], dalG(C.dal)) + B.graf({ serie: [['Guadagni', 'tu', 0, lordo, Math.abs(lordo) * .5 + 1, pg], ['Costi', 'rif', 0, co, 0, pc]], fmt: 'eur', giorni: C.giorni, frase: W.costi[1], alt: `Guadagni e costi ${dalG(C.dal)}: guadagni ${eur(lordo)}, costi ${eur(co)}.` }) : ''}`; };
    /* quanto può perdere, oltre al freno: la somma degli stop, e quanto pesa ogni settore sul limite. Tutto contato dalle righe */
    const rischio = () => { const L = D.limiti, p = C.pos.filter(x => x.stop), sett = {}; if (!L) return ''; for (const x of C.pos) sett[x.a.tipo] = (sett[x.a.tipo] || 0) + x.vale;
      return `${p.length ? B.nota(`Se tutti i titoli scendessero insieme fino alla vendita automatica, il conto perderebbe altri ${eur(somma(p, x => x.q * (x.a.p - x.stop) / D.cambio))}.`) : ''}
        ${B.h('Quanto pesa ogni settore', 'al massimo ' + L.settore + '%')}${B.passi(Object.entries(sett).sort((a, b) => b[1] - a[1]).map(([n, v]) => [esc(n), num(v / C.vale * 100, 0) + '%', 0, v / C.vale / L.settore * 1e4]))}${B.nota(`Nessun titolo può pesare più del ${L.titolo}% del conto. Lo controlla il Guardiano.`)}`; };
    /* il passato simulato di una strategia a regole; per un'AI il passato non si prova */
    /* gli anni della simulazione e la sua linea vera, se i dati li portano (x.anni, x.su, x.punti); nei prototipi sono dieci anni e una linea finta */
    const passatoB = st => { const x = st.passato, an = x && x.anni || 10, anP = an === 10 ? 'dieci' : an; return x ? `${B.h('Come è andata in passato', `simulazione, ${an} anni`)}${B.graf({ serie: [[esc(st.breve), 'tu', 100, x.fine, 16, x.punti && x.punti[0]], [W.rif, 'rif', 100, x.rif, 10, x.punti && x.punti[1]]], giorni: Math.round(an * 365.25), frase: `100 € messi ${anP} anni fa: ${num(x.fine)} € con la strategia, ${num(x.rif)} € con ${W.rif}.`, alt: `Simulazione su ${anP} anni: 100 euro diventano ${num(x.fine)} con la strategia e ${num(x.rif)} con ${W.rif}.` })}
      ${B.kv([["Voto dell'esame", st.voto + ' su 100'], ["In più del mercato, all'anno", fr(x.dieci, pct(x.dieci))], ['Anni buoni', x.buoni + ' su ' + (x.su || 10)], ['Calo peggiore', pct(x.calo, 0)]])}${B.nota('Simulazione con le stesse regole, costi compresi. Il passato non garantisce il futuro.')}` :
      st.ai ? `${B.h('Come è andata in passato')}${B.p("Non si prova sul passato: un'AI ricorda già com'è andata, e il suo voto non varrebbe. Per lei contano solo le giornate nuove.")}` : ''; };
    /* in cima al diario: chi sta di guardia adesso */
    const guardia = () => { const G = D.guardia; if (!G) return ''; const x = `<i class="vivo" aria-hidden="true"></i><span class="chi"><b>${G.testo.replace('{fra}', `<span data-fra="${G.fra}">${P.fra(G.fra)}</span>`)}</b><small>${G.sotto}</small></span>`; return G.vai ? vai(G.vai, 'ora-stato', x) : `<p class="ora-stato">${x}</p>`; };

    /* ---- una strategia: cosa ha dentro, come decide, a che punto è ---- */
    const corpo = st => { const q = st.titoli ? quote([st.titoli, st.contanti]) : [0, 100];
      return `${etichette(st)}<p class="cosa-fa">${esc(st.cosa)}</p>${st.segnale ? B.h(st.segnale.titolo, st.segnale.piccolo) + B.graf(st.segnale) : ''}
      <h2>Cosa ha dentro adesso<small>guadagno ${per(S.periodo, st)}</small></h2>
      <div class="quote due" role="img" aria-label="In ${W.attivi} ${q[0]}%, ${esc(K.in)} ${q[1]}%">${q[0] ? `<i class="${st.c}" style="flex:${q[0]}"></i>` : ''}<i class="cl" style="flex:${q[1]}"></i></div>
      <p class="quote-t"><span>In ${W.attivi} <b class="num">${eur(st.titoli)}</b></span><span>${esc(Kin)} <b class="num">${eur(st.contanti)}</b></span></p>
      <ul class="righe">${righePos(st, ordina(st.pos), p => rigaPos(p, comprata(p)))}${rigaSoldi(st.contanti, K.nome, st.pos.length ? K.pronta : K.tutta, resaDi(st))}</ul>${st.prima ? blocchi(st.prima) : ''}
      <h2>Come decide</h2><dl class="come foglio"><div><dt>Compra</dt><dd>${esc(st.come[0])}</dd></div><div><dt>Vende</dt><dd>${esc(st.come[1])}</dd></div><div><dt>Perché</dt><dd>${esc(st.come[2])}</dd></div></dl>
      <h2>A che punto è la prova</h2><section class="foglio"><p>${W.provaFrase(st)}</p>${W.passi(st).map(x => passo(...x)).join('')}${st.esito ? `<p class="nota">Sul passato: <b>${esc(st.esito)}</b>. ${W.esitoNota}</p>` : ''}</section>
      ${esame(st)}${passatoB(st)}${st.dopo ? blocchi(st.dopo) : ''}
      ${st.limite ? (() => { /* shortcut: «in una settimana» qui sono gli ultimi 7 giorni; l'app vera conta da lunedì, il numero giusto lo manda lei */
        const sett = st.limiteOgni === 'settimana', gk = sett ? st.g.sett : st.g.tutto, perso = Math.max(0, -gk);
        return `<h2>Quanto può perdere</h2><section class="foglio"><p>Si ferma se perde ${eur(st.limite, 0)}${sett ? ' in una settimana. Riparte il lunedì dopo' : ''}.</p><div class="freno" role="img" aria-label="Perdita usata: ${eur(perso)} su ${eur(st.limite, 0)}"><i style="--p:${Math.min(100, perso / st.limite * 100)}%"></i></div><p class="nota">Adesso è a ${seur(gk)} ${sett ? 'in 7 giorni' : "dall'inizio"}.</p></section>`; })() : ''}
      <h2>Operazioni chiuse<small>${st.chiuse.length} finora</small></h2>${st.chiuse.length ? `<ul class="righe">${st.chiuse.map(c => `<li>${vai(W.attivo + '-' + A[c.s].id, 'riga', `${sim(c.s)}<span class="chi"><b>${c.s}</b><small>${esc(A[c.s].n)} · chiusa ${c.gg < 2 ? giorno(c.gg).toLowerCase() : 'il ' + giorno(c.gg)}</small></span><span></span><span class="val">${fr(c.g, seur(c.g))}</span>`)}</li>`).join('')}</ul>` : vuoto('Nessuna, finora.')}
      ${(c => c ? B.decidi(c) : '')(W.spegni && st.gruppo === 'conto' && W.spegni(st))}`; };

    /* ---- elenco di titoli o monete: in mano, seguiti, tutti ---- */
    const elenco = (o, conPeriodo = true) => { const k = S.pa, mie = new Set(o.pos.map(p => p.s)), tutti = Object.values(A).filter(a => !a.indice), v = tutti.filter(a => S.elenco === 'tutti' || (S.elenco === 'mano') === mie.has(a.s)).sort((a, b) => (vista(b, k) ?? -1e9) - (vista(a, k) ?? -1e9));
      return `${seg('elenco', [['mano', 'In mano'], ['seguiti', 'Solo seguiti'], ['tutti', 'Tutti']], 'Quali ' + W.attivi)}${conPeriodo ? seg('pa', PA, 'Periodo', 'stretto') : ''}
      <h2>${v.length} ${W.attivi}<small>${v.some(a => mUsd(a, k) != null) ? 'prezzo · mossa ' + nomePa(k) + ', in dollari' : 'prezzo e mossa ' + nomePa(k)}</small></h2>${v.length ? `<ul class="righe">${v.map(a => `<li>${vai(W.attivo + '-' + a.id, 'riga', `${sim(a.s)}<span class="chi"><b>${a.s}</b><small>${esc(a.n)} · ${S.elenco === 'tutti' && mie.has(a.s) ? 'in mano' : esc(a.tipo)}</small></span>${a.mossa(k) == null ? '<span></span>' : mini(a.linea(k), verso(a.mossa(k)))}<span class="val"><b class="num">${usd(a.p)}</b>${mossaT(a, k)}</span>`)}</li>`).join('')}</ul>` : vuoto(S.elenco === 'mano' ? `Qui non c'è nessun ${W.attivo} in mano: è tutto ${esc(K.in)}.` : 'Niente in questo elenco.')}`; };

    /* ---- diario: gli acquisti e le chiusure escono dalle stesse righe del portafoglio ---- */
    /* una strategia con tante posizioni rifatte insieme scrive una riga sola, non ottanta */
    const fatti = () => [...lista.flatMap(st => [...(tante(st) ? [{ gg: st.pos[0].gg, ora: st.pos[0].ora, tipo: 'op', st, testo: `Rifatte le posizioni: ${st.pos.filter(p => p.v > 0).length} comprate, ${st.pos.filter(p => p.v < 0).length} contro` }] : st.pos.map(p => ({ gg: p.gg, ora: p.ora, tipo: 'op', st, s: p.s, testo: `${p.v < 0 ? 'Scommessa contro' : 'Comprato'} ${p.s}: ${comprata(p)}` }))),...st.chiuse.map(c => ({ gg: c.gg, ora: c.ora, tipo: 'op', st, s: c.s, testo: `Chiuso ${c.s}`, g: c.g }))]), ...D.giri.map(x => ({ ...x, tipo: 'giro' }))].sort((a, b) => a.gg - b.gg || b.ora.localeCompare(a.ora));
    const diario = o => { const v = fatti().filter(f => (S.filtro === 'tutto' || f.tipo === S.filtro) && (o.eConto ? !f.st || !ambiti || f.st.gruppo === 'conto' : f.st === o)), gg = [...new Set(v.map(f => f.gg))];
      return [seg('filtro', [['tutto', 'Tutto'], ['op', 'Operazioni'], ['giro', 'Controlli']], 'Cosa mostrare'), `${v.length ? gg.map(d => `<h2>${giorno(d)}</h2><ol class="diario">${v.filter(f => f.gg === d).map(f => { const x = `<time>${f.ora}</time>${f.s ? sim(f.s) : `<span class="sim giro" aria-hidden="true">${IC.giro}</span>`}<span class="chi"><b>${esc(f.testo)}</b>${f.st ? `<small>${esc(f.st.breve)}</small>` : f.lungo ? '<small class="apri"></small>' : ''}</span>${f.g != null ? fr(f.g, seur(f.g)) : ''}`;
        return `<li>${f.s ? vai(W.attivo + '-' + A[f.s].id, 'fatto', x) : f.lungo ? `<details class="giro"><summary class="fatto">${x}</summary><p>${esc(f.lungo)}</p></details>` : `<div class="fatto">${x}</div>`}</li>`; }).join('')}</ol>`).join('') : vuoto(o.eConto ? 'Niente in questo elenco.' : 'Questa strategia non ha ancora fatto niente di questo tipo.')}`]; };

    const schermi = {
      /* modello «oggetti» */
      oggi: () => piani(`<h1>Oggi</h1>${tocca()}${eroe(C, W.contoVale)}${grafico(C)}`, `${tasca()}<h2>Per strategia<small>guadagno ${per(S.periodo, C)}</small></h2><ul class="righe">${lista.filter(s => s.gruppo === 'conto').map(s => rigaStrat(s)).join('')}${rigaSoldi(C.liberi, K.libera, 'di nessuna strategia', C.resaLiberi[S.periodo])}</ul>${vai('strategie', 'tutti', W.altreStrategie)}
        ${C.pos.length ? `<h2>Posizioni<small>guadagno ${per(S.periodo, C)}</small></h2><ul class="righe">${ordina(C.pos).slice(0, 5).map(p => rigaPos(p, `${esc(p.a.n)} · ${esc(p.st.breve)}`)).join('')}</ul>${vai('portafoglio', 'tutti', `Tutte le ${C.pos.length} posizioni, strategia per strategia`)}` : `<h2>Posizioni</h2>${vuoto(`Nessuna posizione aperta: è tutto ${esc(K.in)}.`)}${vai('portafoglio', 'tutti', 'Il portafoglio, strategia per strategia')}`}
        <h2>Adesso</h2><section class="foglio"><p>${D.adesso}</p></section>${D.squadra ? vai('squadra', 'tutti', 'La squadra: chi lavora e quando') : ''}`),
      portafoglio: () => { const gr = gruppi.includes(S.gruppo) ? S.gruppo : 'conto', v = lista.filter(s => s.gruppo === gr), eC = gr === 'conto';
        return piani(`<h1>Portafoglio</h1>${gruppi.length > 1 ? seg('gruppo', gruppi.map(x => [x, W.gruppi[x]]), 'Quale gruppo di strategie') : ''}
        ${eC ? `<section class="eroe"><p class="cosa">${W.contoVale} · ${sf}</p><p class="big num">${eur(C.vale)}</p><p class="trova">In ${W.attivi} ${eur(C.titoli)}, ${esc(K.in)} ${eur(C.contanti)}.</p></section>` : `<p class="trova pad">${W.gruppoNota[gr]}</p>`}`, `${eC ? `<h2>Dove sono i soldi</h2><section class="foglio">${fetta([...v.map(s => [s.breve, s.vale, s.c, s]), [K.libera, C.liberi, 'cl']])}${K.nota ? `<p class="nota">${esc(K.nota)}</p>` : ''}</section>` : ''}
        ${seg('ordina', [['vale', 'Per valore'], ['g', 'Per guadagno']], 'In che ordine', 'stretto')}
        ${v.map(st => `<section class="gruppo ${st.c}">${aStrat(st, 'gtesta', `<i class="pallino"></i><span class="chi"><b>${esc(st.nome)}</b><small>${statoBreve(st)}</small></span><span class="val"><b class="num">${eur(st.vale)}</b>${fr(st.g.tutto, seur(st.g.tutto))}</span>`)}
          ${st.pos.length || !st.stato ? '' : `<p class="nota">${esc(st.stato)}</p>`}<ul class="righe">${righePos(st, [...st.pos].sort((a, b) => S.ordina === 'g' ? b.g.tutto - a.g.tutto : b.vale - a.vale), p => rigaPos(p, comprata(p), 'tutto'), 'tutto')}${rigaSoldi(st.contanti, K.nome, K.di, st.resa.tutto)}</ul></section>`).join('')}
        ${eC ? `<ul class="righe">${rigaSoldi(C.liberi, K.libera, 'di nessuna strategia', C.resaLiberi.tutto)}</ul><p class="nota pad">Il guadagno di ogni riga è contato dall'acquisto.</p>${daDove()}${freno()}${rischio()}` : ''}`); },
      strategie: () => { const k = S.periodo, v = lista.filter(s => S.gs === 'tutte' || s.gruppo === S.gs), su = `<h1>Strategie</h1>${seg('gs', [['tutte', 'Tutte'], ...gruppi.map(x => [x, W.gruppi[x]])], 'Quali strategie')}`;
        /* le corsie: quanto ogni strategia ha fatto in più o in meno del metro. Al centro il metro, a destra chi lo batte.
           Dal vivo si conta dai soldi finti di adesso; «1 anno» e «10 anni» sono la simulazione sul passato, che un'AI non può fare */
        if (cfg.corsie) { const q = S.quando, vivo = q === 'vivo', pt = st => vivo ? ar(mio(st, 'tutto') - rifDi(st, 'tutto'), 1) : st.passato && st.passato[q], gara = v.filter(st => pt(st) != null).sort((a, b) => pt(b) - pt(a)), fuori = v.filter(st => pt(st) == null), max = Math.max(1, ...gara.map(st => Math.abs(pt(st)))), R = D.strada, c = caso();
          const corsia = st => { const x = pt(st); return `<li>${aStrat(st, 'corsia ' + st.c, `<span class="chi"><b>${esc(st.nome)}</b><small>${W.gruppi[st.gruppo]} · ${vivo ? statoBreve(st) : 'voto ' + st.voto + ' su 100'}</small></span><span class="val">${fr(x, pct(x))}${vivo ? `<small class="num">${eur(st.vale)}</small>` : ''}</span><span class="binario" aria-hidden="true"><i class="${verso(x)}" style="--w:${ar(Math.abs(x) / max * 50, 1)}%"></i></span>`)}</li>`; };
          return piani(`${su}${seg('quando', QUANDO, 'Dal vivo o sul passato', 'stretto')}<p class="trova pad">${vivo ? W.nessunaProvata : 'Simulazione con le stesse regole, costi compresi. Il passato non garantisce il futuro.'}</p>`,
            `<h2>Chi batte il mercato<small>in più ${W.rifDi}, ${{ vivo: dalG(C.dal), anno: "nell'ultimo anno", dieci: "all'anno, in 10 anni" }[q]}</small></h2>${gara.length ? `<ul class="righe corsie">${gara.map(corsia).join('')}</ul>` : vuoto('Niente in questo elenco.')}
            ${fuori.length ? `${B.h('Non si provano sul passato')}<ul class="righe">${fuori.map(s => rigaStrat(s, 'tutto')).join('')}</ul>${B.nota("Un'AI ricorda già com'è andata: il suo voto sul passato non varrebbe.")}` : ''}
            ${R ? `${B.h('La strada per il conto')}<section class="foglio">${passo('Posti nel conto', R.posti[0], R.posti[1])}<p class="strada">${c && c.strada || R.frase}</p><p class="nota">${R.regola}</p></section>` : ''}`); }
        return piani(`${su}${seg('periodo', PCv, 'Periodo', 'stretto')}
        <p class="trova pad">${W.nessunaProvata}</p>`, `${v.map(st => aStrat(st, 'carta ' + st.c, `<span class="chi"><b>${esc(st.nome)}</b><small>${statoBreve(st)}</small></span><span class="val"><b class="num">${eur(st.vale)}</b>${fr(st.g[k], seur(st.g[k]))}</span>${mini(st.linea(k), verso(st.g[k]) + ' largo')}<span class="tags"><span class="tag">${W.gruppi[st.gruppo]}</span><span class="tag">non dimostrata</span>${st.italia === false ? `<span class="tag no">${IC.no}Oggi dall'Italia non si può usare.</span>` : ''}</span>`)).join('')}
        ${D.misure ? vai('idee', 'tutti', 'Le idee solo misurate, fuori dal conto') : ''}`); },
      strategia: id => { const st = ST[id]; return st ? piani(`${dietro()}<h1>${esc(st.nome)}</h1>${eroe(st, 'Questa strategia vale')}${grafico(st)}`, corpo(st), st.c) : `${dietro()}${vuoto('Questa strategia non c\'è.')}`; },
      mercato: () => { const m = D.mercato, a = A[m.s], k = S.pa, l = a.linea(k), sopra = a.p > m.media, media = l && (m.medie && m.medie[k] || finta(seme('media' + k), N, m.media * (1 - a.mossa(k) / 300), m.media, 0));
        return piani(`<h1>Mercato</h1><section class="eroe"><p class="cosa">${esc(a.n)} · ${m.stato}</p><p class="big num">${num(a.p, 2)}</p><p class="cambio">${a.mossa(k) == null ? '' : fr(a.mossa(k), pct(a.mossa(k)))} <span>${nomePa(k)}</span></p></section>
        <section class="grafico">${!l ? `<p class="vuoto">${SENZA}</p>` : `<div class="legenda"><span class="quando"></span>${media ? '<span class="l rif"><i></i>Media <b class="num" data-l="1"></b></span>' : ''}</div>
        ${g({ serie: [{ punti: l, classe: 'tu', nome: a.n }, ...(media ? [{ punti: media, classe: 'rif', nome: 'la sua media' }] : [])], fmt: num, lungo: v => num(v, 2), alto: 200, vivo: { da: l[0], fmt: v => num(v, 2), cambio: cambioA(l[0]) }, tempo: tempi(k === 'g' ? D.oggiMs : GIORNI[k] * GIORNO), alt: `${a.n} ${nomePa(k)}: da ${num(l[0], 2)} a ${num(a.p, 2)}.` })}`}${seg('pa', PA, 'Periodo')}<p class="trova">${sopra ? m.sopra : m.sotto} <span class="faint">${m.nota}</span></p></section>`, elenco(C, false)); },
      idee: () => { const I = D.idee, v = [...I.esame].sort((a, b) => b.voto - a.voto), passate = v.filter(x => x.voto >= I.asticella).length;
        return piani(`<h1>Idee</h1><section class="eroe"><p class="cosa">Idee provate dalla squadra</p><p class="big num">${I.provate}</p><p class="trova">${passate ? quanti(passate, 'scommessa ha', 'scommesse hanno') + " superato l'esame." : "Nessuna scommessa ha superato l'esame."}</p></section>
        ${seg('idee', [['esame', 'In esame'], ['misure', 'Solo misurate'], ['chi', 'Chi indovina']], 'Quali idee')}`,
        `${S.idee === 'esame' ? `${I.ultimo ? `${B.h("L'ultimo esame", I.ultimo.quando)}<section class="foglio"><p><b>${I.ultimo.titolo}</b></p>${I.ultimo.voci.map(([chi, t]) => `<p><b>${chi}.</b> ${t}</p>`).join('')}${passo('Voto', num(I.ultimo.voto, 2) + ' su ' + num(I.asticella, 2), 0, I.ultimo.voto / I.asticella * 100)}</section>` : ''}<h2>${v.length} in esame<small>serve ${num(I.asticella, 2)}</small></h2><div class="foglio">${v.map(x => `<details class="idea"><summary><span class="chi"><b>${esc(x.nome)}</b>${x.di ? `<small>di ${esc(x.di)}</small>` : ''}</span>${mini(vera(x.curva, 24) || finta(seme(x.nome), 24, 0, x.voto, .5), 'pari')}<span class="val"><b class="num">${num(x.voto, 2)}</b></span><span class="asta" role="img" aria-label="Voto ${num(x.voto, 2)} su ${num(I.asticella, 2)}"><i style="--p:${Math.max(0, Math.min(100, x.voto / I.asticella * 100))}%"></i></span></summary><p>${esc(x.regola)}</p></details>`).join('')}</div><p class="nota pad">Il voto racconta il passato, non dice cosa farà.</p>` :
          S.idee === 'misure' ? `<h2>Solo misurate<small>fuori dal conto</small></h2><p class="trova pad">${I.misureNota}</p><ul class="righe">${D.misure.map(x => `<li><div class="riga ferma"><span class="sim giro" aria-hidden="true">${IC.ora}</span><span class="chi"><b>${esc(x.nome)}</b><small>${esc(x.cosa)}</small></span>${mini(finta(seme(x.nome), 24, 0, x.esito, x.esito ? 1.2 : 0), 'pari')}<span class="val">${fr(x.esito, pct(x.esito))}</span></div></li>`).join('')}</ul><p class="nota pad">Percentuali misurate a tavolino ${per('tutto', C)}: nessun soldo, nemmeno finto.</p>` :
          `<h2>Chi indovina<small>da zero a uno</small></h2><p class="trova pad">Zero è tirare a caso, uno è indovinare tutto.</p><section class="foglio">${I.chi.length ? I.chi.map(x => passo(esc(x.nome), num(x.voto, 2), 0, x.voto * 100)).join('') + (I.chiNota ? `<p class="nota">${I.chiNota}</p>` : '') : `<p>${I.chiVuoto || 'Ancora nessun voto: si comincia a contare quando scadono le prime previsioni.'}</p>`}</section>${I.frasi && I.frasi.length ? B.h('Cosa dicono oggi') + B.fatti(I.frasi) : ''}
          ${I.nuovi ? `<h2>Nuovi<small>${I.nuoviDa}</small></h2><section class="foglio"><p>${I.nuoviNota}</p>${I.nuovi.map(n => typeof n === 'string' ? passo(esc(n), 0, 28) : passo(esc(n.nome), n.fatti, n.su)).join('')}</section>` : ''}`}`); },
      diario: () => { const o = ambiti ? scopo() : C, [su, giu] = diario(o); return piani(`<h1>Diario${o.eConto ? '' : '<small> · ' + esc(o.breve) + '</small>'}</h1>${o.eConto ? guardia() : ''}${su}`, giu, o.c); },
      /* la squadra e chi ci lavora: schermate scritte nei dati, per le app che ne hanno una */
      squadra: () => { const Q = D.squadra; return Q ? piani(`${dietro()}<h1>La squadra</h1><section class="eroe"><p class="cosa">${Q.cosa}</p><p class="big num" data-cosa="${Q.breve}" data-fra="${Q.fra}">${P.fra(Q.fra)}</p><p class="trova">${Q.nota}</p></section>${Q.quota ? `<div class="pad quota">${passo(Q.quota[0], Q.quota[1] + '%', 0, Q.quota[1])}<p class="nota">${Q.quota[2]}</p></div>` : ''}`, blocchi(Q.blocchi)) : `${dietro()}${vuoto('Non la trovo.')}`; },
      chi: id => { const x = (D.chi || {})[id]; return x ? piani(`${dietro()}<h1>${x.nome}</h1><p class="tags"><span class="tag">${x.tipo}</span></p><p class="cosa-fa">${x.cosa}</p>`, blocchi(x.blocchi)) : `${dietro()}${vuoto('Non lo trovo.')}`; },
      /* modello «ambito» */
      riepilogo: () => { const o = scopo(); return o.eConto ? piani(`<h1>${esc(C.nome)}</h1>${eroe(C, 'Vale')}${grafico(C)}`, `<h2>Dove sono i soldi</h2><section class="foglio">${fetta([...lista.filter(s => s.gruppo === 'conto').map(s => [s.breve, s.vale, s.c, s]), [K.libera, C.liberi, 'cl']])}<p class="nota">${K.nota ? esc(K.nota) + ' ' : ''}Tocca una strategia per vedere cosa ha dentro.</p></section>
        <h2>Posizioni<small>guadagno ${per(S.periodo, C)}</small></h2>${seg('ordina', [['vale', 'Per valore'], ['g', 'Per guadagno']], 'In che ordine', 'stretto')}<ul class="righe">${ordina(C.pos).slice(0, C.pos.length > TANTE ? 8 : 99).map(p => rigaPos(p, `${esc(p.a.n)} · ${esc(p.st.breve)}`)).join('')}${rigaSoldi(C.contanti, K.nome, K.tutte, resaDi(C))}</ul>${C.pos.length > TANTE ? vai(W.attivi, 'tutti', `Tutte le ${W.attivi} in mano`) : ''}
        <h2>Adesso</h2><section class="foglio"><p>${W.niente} ${D.adesso}</p></section>${freno()}`) : piani(`<h1>${esc(o.nome)}</h1>${eroe(o, 'Vale')}${grafico(o)}`, corpo(o), o.c); },
    };
    schermi[W.attivi] = () => { const o = scopo(), m = D.mercato, a = m && A[m.s]; return piani(`<h1>${W.Attivi}${o.eConto ? '' : '<small> · ' + esc(o.breve) + '</small>'}</h1>${m ? `<section class="foglio striscia"><p><b>${esc(a.n)}</b> <span class="num">${num(a.p, 2)}</span> ${fr(a.mossa('g'), pct(a.mossa('g')))} <span class="faint">${nomePa('g')}</span></p><p>${a.p > m.media ? m.sopra : m.sotto}</p></section>` : ''}`, elenco(o), o.c); };
    schermi[W.attivo] = id => { const a = Object.values(A).find(x => x.id === id); if (!a) return `${dietro()}${vuoto('Non lo trovo.')}`;
      const k = S.pa, u = mUsd(a, k), m = vista(a, k), manca = m == null, l0 = manca || u != null ? null : a.linea(k), senza = !manca && !l0, l = l0 || [a.p, a.p], tot = somma(a.pos, p => p.vale), chiuse = lista.flatMap(s => s.chiuse.filter(c => c.s === a.s)), te = tendenza(l), pz = a.indice ? v => num(v, 2) : usd;
      return piani(`${dietro()}<header class="capo-a">${sim(a.s)}<div><h1>${a.s}</h1><p>${esc(a.n)} · ${esc(a.tipo)}</p></div></header>
      <section class="eroe"><p class="cosa">Prezzo</p><p class="big num${pz(a.p).length > 11 ? " lungo" : ""}" data-cosa="${a.s}">${pz(a.p)}</p><p class="cambio">${manca ? `<span>${a.manca ? 'Questo periodo non arriva: il dato manca.' : ALLORA[k] + " non c'era ancora."}</span>` : `${fr(m, (a.indice || u != null ? '' : susd(a.p - a.inizio(k)) + ' · ') + pct(m))} <span>${nomePa(k)}${u != null ? ', in dollari' : ''}</span>`}</p></section>
      ${manca || senza ? `<section class="grafico"><p class="vuoto">${manca ? (a.manca ? 'Di questo periodo non arriva né il numero né la linea. Scegli un altro periodo.' : ALLORA[k] + " non c'era ancora: non c'è una linea da disegnare. Scegli un periodo più corto.") : SENZA}</p>${seg('pa', PA, 'Periodo')}</section>` : `<section class="grafico"><div class="legenda"><span class="quando"></span><span class="l tend"><i></i>Tendenza <b>${te.parola}</b></span></div>
      ${g({ serie: [{ punti: l, classe: 'tu', nome: 'Prezzo' }, { punti: te.punti, classe: 'tend', nome: 'Tendenza' }], fmt: num, lungo: pz, alto: 200, area: true, vivo: { da: l[0], fmt: pz, cambio: cambioA(l[0], a.indice ? null : susd, 1) }, tempo: tempi(k === 'g' ? D.oggiMs : GIORNI[k] * GIORNO), alt: `Prezzo di ${a.n} ${nomePa(k)}: da ${usd(l[0])} a ${usd(a.p)}. Tendenza ${te.parola}.` })}${seg('pa', PA, 'Periodo')}</section>`}`,
      `${manca || senza ? '' : `<dl class="dati"><div><dt>Più basso ${nomePa(k)}</dt><dd class="num">${pz(Math.min(...l))}</dd></div><div><dt>Più alto ${nomePa(k)}</dt><dd class="num">${pz(Math.max(...l))}</dd></div></dl>`}
      <h2>In portafoglio<small>guadagno dall'acquisto</small></h2>${a.pos.length ? `<ul class="righe">${a.pos.map(p => `<li>${aStrat(p.st, 'riga ' + p.st.c, `<i class="pallino"></i><span class="chi"><b>${esc(p.st.breve)}${p.v < 0 ? ' <i class="contro">contro</i>' : ''}</b><small>${comprata(p)} · ${W.gruppi[p.st.gruppo].toLowerCase()}</small></span><span></span><span class="val"><b class="num">${eur(p.vale)}</b>${fr(p.g.tutto, seur(p.g.tutto))}</span>`)}</li>`).join('')}</ul>${a.pos.length > 1 ? `<p class="nota pad">In tutto ${eur(tot)} in ${a.pos.length} strategie${new Set(a.pos.map(p => p.st.gruppo)).size > 1 ? ', che non stanno nello stesso conto' : ''}.</p>` : ''}` : vuoto(`Nessuna strategia ha ${a.s} adesso. È tra ${W.iSeguiti}.`)}
      ${a.pos.some(p => p.perche) ? `<h2>Perché c'è</h2><section class="foglio">${a.pos.filter(p => p.perche).map(p => `<p><b>${esc(p.st.breve)}.</b> ${esc(p.perche)}${p.stop ? ` Si vende se scende sotto ${usd(p.stop)}.` : ''}</p>`).join('')}${a.conti ? `<p class="nota">Prossimi conti dell'azienda: ${a.conti}.</p>` : ''}</section>` : ''}
      ${chiuse.length ? `<h2>Già chiuse</h2><ul class="righe">${chiuse.map(c => `<li><div class="riga ferma ${c.st.c}"><i class="pallino"></i><span class="chi"><b>${esc(c.st.breve)}</b><small>chiusa ${c.gg < 2 ? giorno(c.gg).toLowerCase() : 'il ' + giorno(c.gg)}</small></span><span></span><span class="val">${fr(c.g, seur(c.g))}</span></div></li>`).join('')}</ul>` : ''}
      ${a.azienda ? B.h("L'azienda") + B.kv(a.azienda) : ''}${a.prev ? B.h("La previsione dell'AI") + B.p(a.prev) + B.nota('È una previsione: si vota quando scade, e conta solo se ne indovina tante.') : ''}`); };

    /* ---- il sistema di disegno, dal vivo: colori letti dalla pagina con il loro stacco, caratteri misurati, e ogni pezzo nei suoi stati ---- */
    if (cfg.idea) schermi.tavola = () => { if (typeof getComputedStyle !== 'function') return '';
      const cs = getComputedStyle(document.documentElement), tk = n => cs.getPropertyValue('--' + n).trim(), rgb = h => { h = h.slice(1); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
      const lum = c => { const [r, v, b] = c.map(x => x / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * v + .0722 * b; };
      const stacco = (a, b) => { const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((p, q) => q - p); return num((x + .05) / (y + .05), 1) + ' a 1'; };
      const telo = tk('bg'), camp = (n, cosa, su, dove = 'sul telo') => { const c = tk(n); return `<li><i style="background:${c}"></i><span class="chi"><b>${cosa}</b><small>--${n} · ${c}${su && c[0] === '#' ? ` · ${stacco(c, su)} ${dove}` : ''}</small></span></li>`; };
      /* un pezzo messo un attimo nella pagina per leggerne il corpo e il peso veri */
      const corpoDi = h => { const d = document.createElement('div'); d.innerHTML = h; document.querySelector('#vista').append(d); const e = d.querySelector('.big') || d.firstElementChild, s = getComputedStyle(e), t = `${Math.round(parseFloat(s.fontSize))} px, peso ${s.fontWeight}`; d.remove(); return t; };
      const tipi = [['Numero grande', `<section class="eroe"><p class="big num">${eur(C.vale)}</p></section>`], ['Titolo di schermata', '<h1 role="presentation">Portafoglio</h1>'], ['Titolo di blocco', '<h2 role="presentation">Cosa ha dentro adesso</h2>'],   /* campioni di carattere: non sono titoli veri della pagina */ ['Testo', `<p class="cosa-fa">${esc(lista[0].cosa)}</p>`], ['Nota', `<p class="nota">Il guadagno di ogni riga è contato dall'acquisto.</p>`]];
      const conPos = lista.find(s => s.pos.length), p0 = conPos && conPos.pos[0], st0 = conPos || lista[0], onesta = lista.find(s => s.italia === false) || lista[0];
      return piani(`${dietro()}<h1>Il sistema di ${W.app}</h1><p class="cosa-fa">${cfg.idea}</p>`,
        `${B.h('Piani', 'dal più lontano al più vicino')}<ul class="campioni">${camp('palco', 'Palco: dietro al numero grande')}${camp('bg', 'Telo: sotto le liste')}${camp('card', 'Foglio: blocchi di testo')}${camp('up', 'Rilievo: pulsanti e barre')}${camp('line', 'Riga di separazione')}</ul>
        ${B.h('Testi')}<ul class="campioni">${camp('ink', 'Testo', telo)}${camp('soft', 'Testo secondario', telo)}${camp('faint', 'Note e date', telo)}</ul>
        ${B.h('Dati')}<ul class="campioni">${camp('acc', 'Tu: la tua linea e le scelte fatte', telo)}${camp('rif', 'Il metro: ' + W.rif, telo)}${camp('su', 'Sale, sempre con la freccia', telo)}${camp('giu', 'Scende, sempre con la freccia', telo)}</ul>
        ${B.h('Strategie', 'un colore a testa')}<ul class="campioni">${lista.map(s => camp(s.c, esc(s.breve), cfg.blocco ? '#000' : telo, cfg.blocco ? 'col nero sopra' : 'sul telo')).join('')}${camp('cl', 'Soldi fermi')}</ul>
        ${B.h('Caratteri', tk('font').split(',')[0].replace(/"/g, ''))}${tipi.map(([n, h]) => `<div class="tipo"><small>${n} · ${corpoDi(h)}</small>${h}</div>`).join('')}
        ${B.h('Misure')}${B.kv([['Margine di pagina', tk('g')], ['Angolo dei fogli', tk('r')], ['Angolo dei pulsanti', tk('r-s')], ['Angolo del telo', tk('r-telo')], ['Tocco minimo', '44 px'], ['Riga di elenco', '64 px']])}
        ${B.h('Scelte', 'il pollice scivola')}${seg('prova', [['a', 'Oggi'], ['b', '7 giorni'], ['c', "Dall'inizio"]], 'Prova di scelta')}
        ${B.h('Righe')}<ul class="righe">${p0 ? rigaPos(p0, comprata(p0)) : ''}${rigaStrat(st0)}${rigaSoldi(st0.contanti, K.nome, K.pronta, st0.resa[S.periodo])}</ul>
        ${B.h('Scritte oneste', 'sempre a vista')}${etichette(onesta)}
        ${B.h('Barre')}${B.passi([['Avanzamento', 16, 20]])}<section class="foglio accanto"><p>Quanto può perdere: adesso, avviso, fermo.</p><div class="freno" role="img" aria-label="Esempio: 35 su 100, con l'avviso a metà"><i style="--p:35%"></i><u style="--p:50%"></u></div></section>
        ${B.h('Decisioni', 'due tocchi')}${Object.values(D.casi || {}).map(B.decidi).join('')}${W.fermo ? B.decidi(W.fermo) : ''}${B.decidi({ testo: W.niente })}
        ${B.h('Avvisi')}${avviso('vecchi')}${avviso('guasto')}
        ${B.h('Vuoto')}${vuoto(`Qui non c'è nessun ${W.attivo} in mano: è tutto ${esc(K.in)}.`)}
        ${B.h('Mentre si collega', 'barre piatte, niente luccichii')}<div class="carica" aria-hidden="true"><ul class="righe">${p0 ? rigaPos(p0, comprata(p0)) : rigaStrat(st0)}</ul></div>
        ${B.h('Movimento', 'spiega cosa succede')}${B.kv([['La linea si disegna', '0,9 s'], ['Il numero grande conta', '0,9 s'], ['Passaggio fra schermate', '0,36 s'], ['Il simbolo viaggia alla sua pagina', '0,36 s'], ['Il pollice delle scelte', '0,32 s'], ['Il punto vivo', 'ogni 2,6 s']])}${B.nota('Il punto vivo pulsa solo con dati freschi. Con «meno movimento» attivo restano solo le dissolvenze brevi.')}`); };

    const tab = ambiti ? ['riepilogo', W.attivi, ...(D.idee ? ['idee'] : []), 'diario'] : ['oggi', 'portafoglio', 'strategie', D.mercato ? 'mercato' : 'idee', 'diario'];
    const nomi = { riepilogo: 'Riepilogo', oggi: 'Oggi', portafoglio: 'Portafoglio', strategie: 'Strategie', mercato: 'Mercato', idee: 'Idee', diario: 'Diario', [W.attivi]: W.Attivi };
    return { nome: W.app, marchio: cfg.marchio, eta: W.eta, fermi: W.fermi, collego: W.collego, staccata: W.staccata, radice, schermi, casi: Object.entries(D.casi || {}).map(([k, c]) => [k, c.nome]),
      /* mai arrivato niente: resta la cornice col titolo, e si dice cosa manca e cosa comparirà */
      mai: () => piani(`<h1>${nomi[S.tab] || W.app}</h1><div class="guasto">${IC.guasto}<div><b>${W.mai[0]}</b>${W.mai[1]}</div>${W.riprova ? `<div data-azioni><button data-subito data-esito="${W.riprova}">Riprova</button></div>` : ''}</div>`, vuoto(W.mai[2])),
      schede: tab.map(id => ({ id, nome: nomi[id], icona: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONE[id]}</svg>` })),
      avvisi: () => avviso(S.stato) + (C.scarto != null && Math.abs(C.scarto) > Math.max(1, C.vale * 5e-4) ? `<p class="vecchi">${IC.guasto}<span><b>I conti non coincidono.</b> Sommando le righe viene ${eur(C.vale)}, il server dice ${eur(D.server.vale)}. Vale il numero del server.</span></p>` : ''),
      barra: ambiti && (() => `<button data-set="ambito=tutto">${W.tutto}</button>${gruppi.map(gr => (gr === 'conto' ? '' : `<span class="sep">${W.gruppi[gr]}</span>`) + lista.filter(s => s.gruppo === gr).map(st => `<button data-set="ambito=${st.id}" class="${st.c}"><i class="pallino"></i>${esc(st.breve)}</button>`).join('')).join('')}`),
      barraSu: ['riepilogo', W.attivi, 'diario'],
      morf: h => h.startsWith(W.attivo + '-') ? 'simbolo' : cfg.blocco && h.startsWith('strategia-') ? 'blocco' : null,
      prove: [...new Set([...tab, ...(ambiti ? [] : ['strategia-' + lista[0].id, ...lista.filter(s => tante(s) || s.segnale).map(s => 'strategia-' + s.id)]), W.attivo + '-' + (lista.flatMap(s => s.pos)[0]?.a || Object.values(A).find(a => !a.indice)).id, ...(D.squadra ? ['squadra', 'chi-' + Object.keys(D.chi)[0]] : []), ...(cfg.idea ? ['tavola'] : [])])] };
  };

  /* l'app vera prima che arrivino i dati: la stessa cornice con le sue schede, senza nessun numero.
     Con lo stato «carico» dice che si sta collegando; con «mai» dice cosa non va (W.mai) */
  P.attesa = (W, schede, cfg) => { const nomi = { oggi: 'Oggi', portafoglio: 'Portafoglio', strategie: 'Strategie', mercato: 'Mercato', idee: 'Idee', diario: 'Diario' };
    const corpo = () => `<div class="palco"><h1>${nomi[S.tab] || W.app}</h1>${S.stato === 'mai' ? `<div class="guasto">${IC.guasto}<div><b>${W.mai[0]}</b>${W.mai[1]}</div>${W.riprova ? `<div data-azioni><button data-subito data-esito="${W.riprova}">Riprova</button></div>` : ''}</div>` : `<p class="vuoto" role="status">${W.attesa || 'Mi collego ai dati. Di solito bastano pochi secondi.'}</p>`}</div><div class="telo">${S.stato === 'mai' && W.mai[2] ? `<p class="vuoto">${W.mai[2]}</p>` : ''}</div>`;
    return { nome: W.app, marchio: cfg.marchio, eta: '', fermi: W.staccata, collego: W.collego, staccata: W.staccata, radice: 'oggi', schermi: Object.fromEntries(schede.map(id => [id, corpo])), casi: [], avvisi: () => '', mai: corpo, barraSu: [], prove: [],
      schede: schede.map(id => ({ id, nome: nomi[id], icona: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONE[id]}</svg>` })) }; };
})();
