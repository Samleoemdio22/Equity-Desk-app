(() => {
'use strict';
const $ = (q) => document.querySelector(q), tg = window.Telegram?.WebApp;
let S = null, impronta = '', tab = 'base', page = null, manda = null, sicuro = null, mano = [], contatore = 0, periodo = 'giorno', guarda = 'oggi', foglio = 'giri', letti = new Set(), epoca = 'vivo', daDove = 'periodo', forma = 'mappa', dito = false, arretrato = false;
const serie = new Map(), archi = new Map(), prima = new Map(), attesa = {};
let esito = null;  // l'ora dell'ultimo esito di comando già visto; null finché non arrivano dati vivi
const tocco = (forte) => { if (tg?.initData) try { forte ? tg.HapticFeedback.impactOccurred('light') : tg.HapticFeedback.selectionChanged(); } catch {} };

// ---- testo e numeri
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n, d = 2) => Math.abs(n).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const zero = (n, d) => Number(Math.abs(n).toFixed(d)) === 0;
const eur = (n, d = 2) => (n < 0 && !zero(n, d) ? '−' : '') + num(n, d) + '\u00a0€';
const seur = (n, d = 2) => (zero(n, d) ? '' : n < 0 ? '−' : '+') + num(n, d) + '\u00a0€';
const pct = (n, d = 1) => (zero(n, d) ? '' : n < 0 ? '−' : '+') + num(n, d) + '%';
const pct2 = (n) => pct(n, 2);
const col = (n, d = 2) => (n == null || zero(n, d) ? 'sub' : n < 0 ? 'neg' : 'pos');
const giu = (n) => (n < -.05 ? '−' : '') + num(n, 1) + '%';
const MESI = 'gen feb mar apr mag giu lug ago set ott nov dic'.split(' '), MESI2 = 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' ');
const SETT = 'domenica lunedì martedì mercoledì giovedì venerdì sabato'.split(' ');
const D = (g) => new Date(g.length > 10 ? g : g + 'T12:00:00');
const gg = (g) => `${D(g).getDate()} ${MESI[D(g).getMonth()]}`;
const giorno = (g) => `${SETT[D(g).getDay()]} ${D(g).getDate()} ${MESI2[D(g).getMonth()]}`;
const ore = (q) => D(q).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });
const oggi = (q) => D(q).toDateString() === new Date().toDateString();
const maius = (t) => t ? t[0].toUpperCase() + t.slice(1) : '';
const quante = (n, uno, molti) => `${n} ${n === 1 ? uno : molti}`;

// ---- pezzi
const P = { base: 'M3 17l5-6 4 3 8-9M15 5h5v5', lab: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8', squadra: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.500c2 .8 3.2 2.7 3.5 5.500', diario: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6',
  capo: 'M12 3l2.400 5.600L20 11l-5.600 2.400L12 19l-2.400-5.600L4 11l5.600-2.400z', guardiano: 'M12 3l7 3v5c0 4.500-3 8-7 10-4-2-7-5.500-7-10V6zM9 12l2 2 4-4', officina: 'M14.500 6a4 4 0 0 0-5 5L4 16.500 7.500 20 13 14.500a4 4 0 0 0 5-5L15.500 12 12 8.500z', cons: 'M4 5c3-1 6-.5 8 1.500C14 4.500 17 4 20 5v13c-3-1-6-.5-8 1.500C10 17.500 7 17 4 18zM12 6.500v13' };
const svg = (d, s = 24, w = 1.8) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const chev = `<span class="chev">${svg('M9 5l7 7-7 7', 16, 2.2)}</span>`;
const card = (x, c = '') => `<section class="card ${c}">${x}</section>`;
const h2 = (t, r = '') => `<div class="h"><h2>${t}</h2><span class="n">${r}</span></div>`;
const tag = (k) => `<span class="tag ${k === 'AI' ? 'ai' : ''}">${k}</span>`;
const kv = (l, r, c = '') => `<div class="kv"><span>${l}</span><b class="${c}">${r}</b></div>`;
const SCURI = new Set('ABBV AMZN ANET APP BA CAT CEG DIS HIMS IBM MRVL NKE RGTI UBER UNH V'.split(' '));  // loghi bianchi: vogliono il fondo scuro
const logo = (s, l = '') => `<span class="logo ${l} ${SCURI.has(s) ? 'd' : ''}" data-s="${esc(s)}"><img src="logos/${esc(s)}.png" alt=""></span>`;
const loghi = (v, max = 5) => v.length ? `<span class="pila">${v.slice(0, max).map((s) => logo(s, 'p')).join('')}${v.length > max ? `<span class="small">+${v.length - max}</span>` : ''}</span>` : '';
const top = (t, p = '') => `<div class="top"><h1>${t}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
const stats = (a) => `<div class="stats">${a.map(([l, v]) => `<span>${l}<b>${v}</b></span>`).join('')}</div>`;
const vuoto = (t) => `<p class="vuoto">${t}</p>`;
const base = () => S.base.strategie, tutte = () => [...S.base.strategie, ...S.lab];
const pausa = (x) => x.vuole_salita && !S.mercato_sale;
const resa = (x) => x.partita ? (x.serie.at(-1)[1] / x.serie[0][1] - 1) * 100 : 0;
const resaMercato = (x) => { const v = x.serie.at(-1); return (v[2] / x.serie[0][2] - 1) * 100; };

/** A che punto e' una strategia del Lab nella strada verso il Base. */
function passo(x) {
  if (base().some((b) => b.nome === x.nome)) return 'Nel Base lavora con le stesse regole e meno soldi. Qui resta per confronto.';
  if (x.stato !== 'attiva') return 'Non compra più.';
  const c = S.consiglieri.find((y) => y.conto === x.id);
  if (c) return `Prova un aiutante: ${c.finiti} consigli valutati su 20.`;
  if (x.genere === 'AI') return `Prova tecnica: ${x.sedute} sedute su 20 e ${x.quante_chiuse} operazioni su 15. Dice che funziona, non che è brava.`;
  return { BASE: 'Ha il voto per il Base: aspetta un posto libero.', LAB: 'Buona per il Lab, il voto non basta ancora per il Base.', SCARTATA: 'All’ultimo esame non ha passato tutte le prove: si riprova domenica.' }[x.esame?.verdetto] ?? 'Si giudica dal vivo: il passato che abbiamo è troppo corto.';
}
function stato(x) {
  if (x.stato === 'spenta') return 'Spenta: ha perso troppo rispetto al mercato';
  if (x.stato === 'fermata') return 'Spenta';
  if (x.stato === 'guasta') return 'Spenta: la regola è stata modificata';
  if (!x.partita) return `Parte ${giorno(x.dal)}`;
  if (pausa(x)) return 'In attesa che il mercato risalga';
  if (x.titoli.length) return `${quante(x.titoli.length, 'titolo', 'titoli')} in mano`;
  return x.sedute ? `${quante(x.sedute, 'seduta', 'sedute')}, aspetta l’occasione` : 'Accesa oggi, aspetta l’occasione';
}

// ---- chi gira e quando
const GIRI = { mattina: 'Riassunto del mattino', piano: 'Acquisti, prima dell’apertura', chiusura: 'Controllo della sera', domenica: 'Esame delle strategie', sveglia: 'Sveglia messa dall’AI' };
const anni = (t) => Math.round((D(t.at(-1)[0]) - D(t[0][0])) / 31557600000);
const prossimo = () => S.prossimi?.find((x) => D(x.q) > Date.now());
function fra(q) {
  const m = Math.max(1, Math.ceil((D(q) - Date.now()) / 60000)), h = Math.floor(m / 60), g = Math.floor(h / 24);
  return g ? `${quante(g, 'giorno', 'giorni')} e ${h % 24} h` : h ? `${h} h ${m % 60} min` : `${m} min`;
}
const giornoDi = (q) => oggi(q) ? 'oggi' : D(q).toDateString() === new Date(Date.now() + 864e5).toDateString() ? 'domani' : SETT[D(q).getDay()];
const tra = (q) => `<span data-fra="${q}">${fra(q)}</span>`;
const ferma = () => S.freno ? `La quota Claude di questa settimana è quasi finita${S.quota_riparte ? `. Riparte ${giornoDi(S.quota_riparte)} alle ${ore(S.quota_riparte)}` : ''}` : '';
const turno = () => S.lavora ? 'Sta lavorando adesso' : S.freno ? 'In pausa, quota Claude quasi finita' : prossimo() ? `Prossimo giro tra ${tra(prossimo().q)}` : 'Legge le notizie e decide';
function visto() {
  const n = Math.max(0, Math.round(Date.now() / 1000 - S.visto));
  return n < 2 ? 'Controllato adesso' : n < 90 ? `Controllato ${n} s fa` : 'Controllo in pausa';
}
const controllo = () => S.aperta && S.visto ? `<span class="viva" data-visto>${visto()}</span>` : S.aperta ? '' : 'Ripartono quando apre la Borsa';
const elenco = (v) => v.length > 3 ? `${v.slice(0, 2).join(', ')} e altre ${v.length - 2}` : v.join(', ').replace(/, ([^,]*)$/, ' e $1');
/** Cosa farebbe una strategia a regole se la Borsa chiudesse adesso. */
const farebbe = (x, tutti) => x.farebbe ? [['vende', 'venderebbe'], ['compra', 'comprerebbe']].filter(([k]) => x.farebbe[k].length).map(([k, t]) => `${t} ${tutti ? x.farebbe[k].join(', ') : elenco(x.farebbe[k])}`).join(', e ') : '';
const inBreve = (x) => farebbe(x) ? `Stasera ${esc(farebbe(x))}` : stato(x);

// ---- il valore grande: i centesimi piu' piccoli, e quando cambia scorre
const grande = (id, n) => `<p class="big" data-num="${esc(id)}" data-n="${n}">${cifra(n)}</p>`;
function cifra(n) { const [a, b] = num(n).split(','); return `${n < 0 ? '−' : ''}${a}<span>,${b} €</span>`; }
function scorri() {
  document.querySelectorAll('[data-num]').forEach((el) => {
    const id = el.dataset.num, a = +el.dataset.n, da = prima.get(id); prima.set(id, a);
    if (da == null || Math.abs(da - a) < .005 || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const t0 = performance.now(), passo = (t) => { const k = Math.max(0, Math.min(1, (t - t0) / 700)); el.innerHTML = cifra(da + (a - da) * (1 - (1 - k) ** 4)); if (k < 1 && el.isConnected) requestAnimationFrame(passo); };
    requestAnimationFrame(passo);
  });
}

// ---- grafici. La fascia colorata e' il distacco: verde se siamo sopra il mercato, rossa se siamo sotto
const via = (pt) => pt.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
function fascia(A, B, h) {
  const k = 'f' + ++contatore, b = via(B), w = B.at(-1)[0].toFixed(1), area = via(A) + via([...B].reverse()).replace('M', 'L') + 'Z', dentro = b.replace('M', 'L');
  return `<clipPath id="${k}a"><path d="M0 -9${dentro}L${w} -9Z"/></clipPath><clipPath id="${k}b"><path d="M0 ${h + 9}${dentro}L${w} ${h + 9}Z"/></clipPath><g class="fascia"><path d="${area}" class="sopra" clip-path="url(#${k}a)"/><path d="${area}" class="sotto" clip-path="url(#${k}b)"/></g>`;
}
function passi(lo, hi) {
  const g = Math.max(hi - lo, Math.abs(hi) > 100 ? 1 : .2) / 4, b = 10 ** Math.floor(Math.log10(g)), s = [1, 2, 2.5, 5, 10].map((k) => k * b).find((k) => k >= g);
  return { lo: lo < 0 && -lo < s * .15 ? 0 : Math.floor(lo / s) * s, hi: Math.ceil(hi / s) * s, s };
}
const quandoPunto = (g) => g === 'inizio' ? 'Inizio' : g === 'adesso' ? 'Adesso' : g === 'apertura' ? 'Apertura' : /^\d\d:/.test(g) ? g : g.length > 10 ? `${gg(g)}, ${g.slice(11, 16)}` : gg(g) + (D(g).getFullYear() === new Date().getFullYear() ? '' : ' ' + D(g).getFullYear());

/** I periodi del grafico: solo risultati veri. Il passato simulato sta nel Lab. */
const PERIODI = { giorno: 'Giorno', settimana: 'Settimana', mese: 'Mese', anno: 'Anno' }, LUNGO = { settimana: 7, mese: 31, anno: 366 };
const seg = (nome, dato, v, scelta, altro = '') => `<div class="seg" role="group" aria-label="${nome}">${v.map(([k, t]) => `<button data-${dato}="${k}" ${altro} aria-pressed="${k === scelta}"><span>${t}</span></button>`).join('')}</div>`;
function punti(x, k) {
  const o = x.oggi?.linea ?? [], w = (x.settimana ?? []).length < o.length ? o : x.settimana;
  if (k === 'giorno') return o;
  if (k === 'settimana') return w;
  const da = new Date(Date.now() - LUNGO[k] * 864e5).toISOString().slice(0, 10), i = x.serie.findIndex(([g]) => g === 'adesso' || /^\d/.test(g) && g >= da), v = x.serie.slice(Math.max(0, i - 1));
  return v.length < 6 && w.length > v.length ? w : v;  // i primi giorni: meglio la linea fitta della settimana
}
const nato = (x) => x.serie.find(([g]) => /^\d/.test(g))?.[0] ?? x.oggi?.giorno;
const corto = (x) => periodo !== 'giorno' && nato(x) && D(nato(x)) > Date.now() - LUNGO[periodo] * 864e5;  // siamo partiti dentro questo periodo
const quantoFa = (x) => corto(x) ? 'dall’inizio' : periodo === 'giorno' ? (x.oggi?.giorno && !oggi(x.oggi.giorno) ? SETT[D(x.oggi.giorno).getDay()] : 'oggi') : { settimana: 'in una settimana', mese: 'in un mese', anno: 'in un anno' }[periodo];
function eroe(x, id, nome) {
  const v = punti(x, periodo); if (!x.partita && !x.partito) return '';
  const p = v.map(([q, a, b]) => [q, (a / v[0][1] - 1) * 100, (b / v[0][2] - 1) * 100]);
  if (v.length > 1) p.at(-1)[1] = (x.vale / v[0][1] - 1) * 100;  // l'ultimo punto e' il numero grande qui sopra
  return `${grafico(id, p, nome, 'S&amp;P 500', pct2, 208, S.aperta)}
${seg('Periodo', 'periodo', Object.entries(PERIODI), periodo)}
${corto(x) && oggi(nato(x)) ? '<p class="small nota">Siamo partiti oggi: questa vista si allunga un giorno alla volta.</p>' : ''}`;
}
function grafico(id, v, noi, loro, f, h = 170, vivo = false) {
  if (v.length < 2) return vuoto('La linea parte dopo la prima seduta di Borsa.');
  serie.set(id, { v, noi, loro, f, h, vivo });
  return `<div class="legend n" data-legend="${esc(id)}"></div><div class="chart" data-chart="${esc(id)}" style="height:${h + 26}px"></div>`;
}
const legenda = ({ v, noi, loro, f }, x = v.at(-1), q = '') => `<span><i></i>${noi}<b>${f(x[1])}</b></span><span><i class="k"></i>${loro}<b>${f(x[2])}</b></span>${q ? `<span class="q">${q}</span>` : ''}`;
function disegna(anima) {
  document.querySelectorAll('[data-chart]').forEach((el) => {
    const c = serie.get(el.dataset.chart), leg = document.querySelector(`[data-legend="${CSS.escape(el.dataset.chart)}"]`);
    leg.innerHTML = legenda(c);
    const W = el.clientWidth, { v, h } = c, tutti = v.flatMap((x) => [x[1], x[2]]), a = passi(Math.min(...tutti), Math.max(...tutti));
    const tacche = []; for (let n = a.lo; n <= a.hi + a.s / 2; n += a.s) tacche.push(n);
    const cifre = [0, 1, 2].find((k) => Math.abs(a.s * 10 ** k % 1) < 1e-6) ?? 2, scrivi = (n) => c.f === pct || c.f === pct2 ? pct(n, cifre) : num(n, cifre);
    const w = W - Math.max(...tacche.map((n) => scrivi(n).length)) * 7 - 14, X = (i) => i / (v.length - 1) * w, Y = (n) => h - (n - a.lo) / (a.hi - a.lo || 1) * h;
    const A = v.map((x, i) => [X(i), Y(x[1])]), B = v.map((x, i) => [X(i), Y(x[2])]), mez = Math.floor((v.length - 1) / 2), [ux, uy] = A.at(-1);
    el.innerHTML = `<svg width="${W}" height="${h + 26}" class="${anima ? 'anima' : ''}" role="img" aria-label="${c.noi}: ${c.f(v.at(-1)[1])}. ${c.loro}: ${c.f(v.at(-1)[2])}">
${tacche.map((n) => `<path d="M0 ${Y(n).toFixed(1)}H${w}" stroke="var(--grid)"/><text x="${W}" y="${(Y(n) + 4).toFixed(1)}" text-anchor="end">${scrivi(n)}</text>`).join('')}
${fascia(A, B, h)}<path d="${via(B)}" class="loro"/><path d="${via(A)}" class="noi" pathLength="1"/>
${c.vivo ? `<circle class="onda" cx="${ux}" cy="${uy}" r="5"/>` : ''}<circle class="punta" cx="${ux}" cy="${uy}" r="4"/>
<text x="0" y="${h + 22}">${quandoPunto(v[0][0])}</text>${v.length > 6 ? `<text x="${X(mez)}" y="${h + 22}" text-anchor="middle">${quandoPunto(v[mez][0])}</text>` : ''}<text x="${w}" y="${h + 22}" text-anchor="end">${quandoPunto(v.at(-1)[0])}</text>
<g class="hov" visibility="hidden"><path d="M0 0V${h}" class="filo"/><circle r="5" class="punta"/></g></svg>`;
    const g = el.querySelector('.hov'); let qui = -1;
    const lascia = () => { qui = -1; g.setAttribute('visibility', 'hidden'); leg.innerHTML = legenda(c); };
    const muovi = (e) => {
      const i = Math.max(0, Math.min(v.length - 1, Math.round((e.clientX - el.getBoundingClientRect().left) / w * (v.length - 1)))), x = v[i];
      if (i === qui) return; if (qui >= 0) tocco(); qui = i;
      g.setAttribute('visibility', 'visible'); g.setAttribute('transform', `translate(${X(i)} 0)`); g.querySelector('circle').setAttribute('cy', Y(x[1]));
      leg.innerHTML = legenda(c, x, quandoPunto(x[0]));
    };
    el.onpointermove = muovi; el.onpointerdown = muovi; el.onpointerleave = el.onpointerup = el.onpointercancel = lascia;
  });
}
/** Lineetta larga quanto il suo posto. Con due serie colora il distacco. */
function scintilla(v, h = 52) {
  if (!v || v.length < 2) return '';
  const n = v.flatMap((x) => [x[1], x[2]]), hi = Math.max(...n), k = hi - Math.min(...n) || 1, pt = (j) => v.map((x, i) => [i / (v.length - 1) * 100, 3 + (hi - x[j]) / k * (h - 6)]);
  return `<svg class="sc" viewBox="0 0 100 ${h}" preserveAspectRatio="none" height="${h}" aria-hidden="true">${fascia(pt(1), pt(2), h)}<path d="${via(pt(2))}" class="loro"/><path d="${via(pt(1))}" class="noi"/></svg>`;
}
function mini(v, h = 26, pagato = null, colore = 'var(--mk)') {
  if (!v || v.length < 2) return '';
  const n = pagato ? [...v, pagato] : v, hi = Math.max(...n), k = hi - Math.min(...n) || 1;
  return `<svg class="sc" viewBox="0 0 100 ${h}" preserveAspectRatio="none" height="${h}" aria-hidden="true">${pagato ? `<path d="M0 ${(2 + (hi - pagato) / k * (h - 4)).toFixed(1)}H100" class="loro"/>` : ''}<path d="${via(v.map((x, i) => [i / (v.length - 1) * 100, 2 + (hi - x) / k * (h - 4)]))}" fill="none" stroke="${colore}" stroke-width="1.600" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
}

// ---- righe
const due = (a, b, c = '') => `<span class="e"><span class="t1 ${c}">${a}</span><span class="t2">${b}</span></span>`;
const inMano = (x, k) => `<button class="row" data-titolo="${k}">${logo(x.s)}<span class="m"><span class="t1">${esc(x.n)}</span><span class="t2 n">${quante(num(x.q, x.q % 1 ? 2 : 0), 'azione', 'azioni').replace(/^1 azioni/, '1 azione')}, ${eur(x.v, 0)}</span></span><span class="mini">${mini(x.tr)}</span>${guarda === 'oggi' ? due(seur(x.oggi), pct(x.oggi / (x.v - x.oggi) * 100), col(x.oggi)) : due(seur(x.g), pct(x.p), col(x.g))}</button>`;
const finita = (x) => `<div class="row">${logo(x.s)}<span class="m"><span class="t1">${esc(x.n)}</span><span class="t2">${gg(x.al)}, ${esc(x.perche)}</span></span>${due(seur(x.g), pct(x.p), col(x.g))}</div>`;
/** Riquadri grandi quanto i soldi: si divide ogni volta il lato piu' lungo in due parti di peso simile. */
function riquadri(v, x, y, w, h, l = 1.2) {
  if (v.length < 2) return v.map((t) => ({ t, x, y, w, h }));
  const tot = v.reduce((s, t) => s + t.v, 0); let k = 1, a = v[0].v;
  while (k < v.length - 1 && Math.abs(a + v[k].v - tot / 2) < Math.abs(a - tot / 2)) a += v[k++].v;
  const q = a / tot, A = v.slice(0, k), B = v.slice(k);
  return w * l >= h ? [...riquadri(A, x, y, w * q, h, l), ...riquadri(B, x + w * q, y, w * (1 - q), h, l)] : [...riquadri(A, x, y, w, h * q, l), ...riquadri(B, x, y + h * q, w, h * (1 - q), l)];
}
const tinta = (p) => `color-mix(in srgb, var(${p < 0 ? '--rosso' : '--verde'}) ${Math.round(12 + Math.min(1, Math.abs(p) / 6) * 88)}%, #26272a)`;
function mappa(v) {
  return `<div class="mappa">${riquadri([...v].sort((a, b) => b.v - a.v), 0, 0, 100, 100).map(({ t, x, y, w, h }) => { mano.push(t); const oggi = guarda === 'oggi', g = oggi ? t.oggi : t.g, p = oggi ? t.oggi / (t.v - t.oggi) * 100 : t.p;
    return `<button data-titolo="${mano.length - 1}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;width:${w.toFixed(2)}%;height:${h.toFixed(2)}%" aria-label="${esc(t.n)}, ${eur(t.v, 0)}, ${seur(g)}"><span style="background:${tinta(p)}">${logo(t.s, 's')}<span class="mn">${esc(t.n)}</span><b class="n">${seur(g, 0)}</b><span class="mp n">${pct(p)}</span></span></button>`; }).join('')}</div>`;
}
function portafoglio(v, fondo, reso) {
  const g = guarda === 'oggi' ? fondo * (S.spy_oggi ?? 0) / (100 + (S.spy_oggi ?? 0)) : reso;
  const righe = [...v].sort((a, b) => guarda === 'oggi' ? b.oggi - a.oggi : b.g - a.g).map((x) => { mano.push(x); return inMano(x, mano.length - 1); }).join('');
  const sp = fondo > 1 ? `<div class="row">${logo('SPY')}<span class="m"><span class="t1">S&amp;P 500</span><span class="t2 n">Soldi fermi, ${eur(fondo, 0)}</span></span>${due(seur(g), guarda === 'oggi' ? pct(S.spy_oggi ?? 0) : pct(g / (fondo - g) * 100), col(g))}</div>` : '';
  return card(`${h2('In portafoglio', v.length ? eur(v.reduce((s, x) => s + x.v, 0) + fondo, 0) : '')}${v.length || fondo > 1 ? `<div class="dentro">${seg('Guadagno', 'guarda', [['oggi', S.aperta ? 'Oggi' : 'Ultima seduta'], ['tutto', 'Dall’acquisto']], guarda)}</div>` : ''}${forma === 'mappa' && v.length > 1 ? `<div class="dentro">${mappa(v)}</div>` : righe}${sp}${righe || sp ? '' : vuoto('Ancora niente.')}${v.length > 1 ? `<button class="riga-sola" data-forma="${forma === 'mappa' ? 'elenco' : 'mappa'}">${forma === 'mappa' ? 'Vedi come elenco' : 'Vedi come mappa'}</button>` : ''}`, 'rows');
}
const operazioni = (x) => x.quante_chiuse ? card(`${h2('Operazioni chiuse', `<b class="${col(x.incassato)}">${seur(x.incassato)}</b>`)}${x.chiuse.map(finita).join('')}`, 'rows') : '';
const riga = (x, go, k, sotto, dx = '', ico = '') => `<button class="row" data-go="${esc(go)}">${ico ? `<span class="ico ${k === 'AI' ? 'ai' : ''}">${svg(P[ico], 24, 1.6)}</span>` : ''}<span class="m"><span class="t1">${esc(x)}</span><span class="t2">${sotto}</span></span>${dx}${chev}</button>`;
const guad = (x) => x.partita ? due(pct(resa(x)), eur(x.vale, 0), col(resa(x), 1)) : '';

/** Il mercato contro la sua media di 200 giorni: e' la regola che fa comprare o aspettare. */
function semaforo() {
  const m = S.mercato; if (!m?.linea?.length) return '';
  const su = m.ora > m.media, manca = (m.media / m.ora - 1) * 100;
  return card(`<h2>${S.mercato_sale ? 'Via libera: il mercato sale' : 'Compra quando il mercato risale'}</h2>
<p class="txt soft">${S.mercato_sale ? 'L’S&amp;P 500 è sopra la sua media di 200 giorni: le strategie che seguono la corsa possono comprare.' : su ? 'L’S&amp;P 500 ha appena ripassato la sua media di 200 giorni. Se chiude sopra, domani si ricomincia a comprare.' : `L’S&amp;P 500 è sotto la sua media di 200 giorni. Quando risale di un altro <b>${num(manca, 1)}%</b>, ricomincia a comprare. Intanto quei soldi stanno sull’S&amp;P 500.`}</p>
<div class="soglia">${scintilla([...m.linea, ['adesso', m.ora, m.media]], 92)}</div>
<div class="legend"><span><i class="w"></i>S&amp;P 500</span><span><i class="k"></i>Media di 200 giorni</span><span class="q">1 anno</span></div>`, 'sema');
}
function pronti(x) {
  return x.lista?.length ? `<section class="pronti"><div class="h"><h2>${pausa(x) ? 'Cosa comprerebbe adesso' : 'I primi in classifica'}</h2><span>Salita in 6 mesi</span></div>
<div class="rail" data-rail="${esc(x.id)}" tabindex="0" aria-label="Titoli in classifica">${x.lista.map((t) => `<div class="tile"><span class="th">${logo(t.s, 's')}<span class="t1">${esc(t.n)}</span></span>${mini(t.tr, 40, null, 'var(--ink)')}<b class="n ${col(t.p, 1)}">${pct(t.p)}</b></div>`).join('')}</div></section>` : '';
}
/** I titoli che hanno mosso di piu' una strategia nel periodo, se si sa. */
function mossi(x, tutto) {
  const k = tutto || corto(x) ? 'g' : periodo === 'giorno' ? 'oggi' : '';
  return k ? [...x.titoli].sort((a, b) => Math.abs(b[k]) - Math.abs(a[k])).slice(0, 2).map((t) => `${esc(t.n)} ${seur(t[k], 0)}`).join(', ') : '';
}
/** Ogni euro guadagnato ha una riga: la somma e' sempre il numero grande in alto. */
function provenienza(b) {
  const T = daDove === 'tutto', tot = nelPeriodo(b, T), dentro = base().filter((x) => x.partita), v = dentro.map((x) => ({ x, ...nelPeriodo(x, T) })).sort((a, c) => c.g - a.g);
  const liberi = b.vale - dentro.reduce((s, x) => s + x.vale, 0), resto = tot.g - v.reduce((s, r) => s + r.g, 0);
  const dal = tot.q === 'inizio' ? '' : tot.q === 'apertura' ? b.oggi.giorno : tot.q.slice(0, 10), spese = (b.spese ?? []).filter(([g]) => g >= dal).reduce((s, r) => s + r[1], 0);
  const linea = T || corto(b) ? b.serie : punti(b, periodo), mercato = linea.length ? (linea.at(-1)[2] / linea[0][2] - 1) * linea[0][1] : 0, scelte = tot.g - mercato;
  const max = Math.max(.01, Math.abs(resto), ...v.map((r) => Math.abs(r.g))), barra = (n) => `<span class="quanto"><i class="${n < 0 ? 'giu' : ''}" style="width:${(Math.abs(n) / max * 100).toFixed(1)}%"></i></span>`;
  const pezzo = (n, sotto, g) => `<span class="m"><span class="t1">${n}</span><span class="t2">${sotto}</span>${barra(g)}</span><b class="n ${col(g)}">${seur(g)}</b>`;
  const motivo = (x) => x.stato !== 'attiva' ? stato(x) : x.titoli.length ? mossi(x, T) || `${quante(x.titoli.length, 'titolo', 'titoli')} in mano` : pausa(x) ? 'In pausa: i suoi soldi sono sull’S&amp;P 500' : 'Aspetta: i suoi soldi sono sull’S&amp;P 500';
  return card(`${h2('Da dove arriva', `<b class="n ${col(tot.g)}">${seur(tot.g)}</b>`)}
${corto(b) ? '' : `<div class="dentro">${seg('Periodo del guadagno', 'dadove', [['periodo', maius(quantoFa(b))], ['tutto', 'Dall’inizio']], daDove)}</div>`}
<p class="txt soft dentro">${Math.abs(tot.g) < .5 ? 'Per ora siamo in pari.' : `Con tutto sull’S&amp;P 500 sarebbero stati <b>${seur(mercato, 0)}</b>. Le scelte del desk hanno ${scelte < 0 ? 'tolto' : 'aggiunto'} <b class="${col(scelte, 0)}">${eur(Math.abs(scelte), 0)}</b>.`}</p>
${v.map(({ x, g }) => `<button class="row" data-go="${esc(x.id)}">${pezzo(esc(x.nome), `${num(x.vale / b.vale * 100, 0)}% del Base. ${motivo(x)}`, g)}${chev}</button>`).join('')}
${liberi > 1 ? `<div class="row">${pezzo('Soldi non assegnati', `${num(liberi / b.vale * 100, 0)}% del Base, sull’S&amp;P 500${spese ? `. Già tolti ${eur(-spese)} di abbonamento` : ''}`, resto)}<span class="chev"></span></div>` : ''}
<button class="row" data-tab="lab"><span class="m"><span class="t1">In prova nel Lab</span><span class="t2">${quante(inProva().length, 'strategia', 'strategie')}. Posti nel Base: ${base().length} su ${b.posti}</span></span>${chev}</button>`, 'rows');
}
const inProva = () => S.lab.filter((x) => !base().some((b) => b.nome === x.nome));
/** Quanto manca ai limiti, e dove si finirebbe se scattassero tutti gli stop insieme. */
function rischio(b) {
  const r = b.rischio; if (!r) return '';
  const cima = b.vale / (1 - r.giu / 100), peggio = (1 - (b.vale - r.stop) / cima) * 100, k = (n) => Math.max(0, Math.min(100, n / r.fermo * 100)).toFixed(1);
  return card(`<h2>Quanto può perdere</h2>
<p class="txt soft">${r.giu < .05 ? 'Il Base è al suo valore più alto.' : `Il Base è ${num(r.giu, 1)}% sotto il suo valore più alto.`} ${r.stop > 1 ? `Se tutti i titoli scendessero insieme fino alla vendita automatica, perderebbe altri <b>${eur(r.stop, 0)}</b>.` : ''}</p>
<div class="limiti" role="img" aria-label="Adesso ${num(r.giu, 1)}% sotto il massimo, ${num(peggio, 1)}% se scattano tutte le vendite automatiche. Avviso al ${r.avviso}%, fermo al ${r.fermo}%"><i></i><em style="left:${k(r.giu)}%;width:${k(peggio - r.giu)}%"></em><s style="left:${k(r.avviso)}%"></s><u style="left:${k(r.giu)}%"></u><span style="left:0">Adesso</span><span style="left:${k(r.avviso)}%;transform:translateX(-50%)">Avviso ${r.avviso}%</span><span style="right:0">Fermo ${r.fermo}%</span></div>
<p class="small">Quanto pesa ogni settore, sul massimo permesso</p>${r.settori.slice(0, 3).map(([n, v]) => kv(esc(n), `${eur(v, 0)} <span class="sub">${num(v / b.vale * 100, 0)}% su 35%</span>`)).join('')}`);
}
function bottone(azione, nome, testo, conferma) {
  const k = azione + nome;
  if (!manda) return `<p class="small">Puoi scriverlo al bot: «${azione} ${esc(nome)}».</p>`;
  if (attesa[k] > Date.now()) return '<button class="btn" disabled>Mandato, aspetto la risposta…</button>';
  return `<button class="btn ${sicuro === k ? 'w' : ''}" data-cmd="${esc(azione)}" data-nome="${esc(nome)}">${sicuro === k ? conferma : testo}</button>`;
}
const freccia = (n) => zero(n, 2) ? '' : svg(n < 0 ? 'M6 9l6 6 6-6' : 'M6 15l6-6 6 6', 18, 2.600);
const delta = (n, p, quando) => `<span class="delta ${col(n)}">${freccia(n)}<b>${seur(n)}</b>${p == null ? '' : `<span>${pct(p, 2)}</span>`}</span> <span class="sub">${quando}</span>`;
/** Euro guadagnati da quel punto in poi: i soldi aggiunti alla strategia nel frattempo non contano. */
function euro(x, q, da) {
  const g = q === 'apertura' ? x.oggi.giorno : q.slice(0, 10), v = (x.aumenti ?? []).filter(([a]) => q === 'inizio' || (q.length === 10 ? g < a : g <= a));
  return x.vale - da / v.reduce((s, a) => s * a[2], 1) - v.reduce((s, a) => s + a[1], 0);
}
/** Quanto ha fatto un conto nel periodo scelto, in euro e in percentuale. */
function nelPeriodo(x, tutto) {
  const [q, da] = (tutto || corto(x) ? x.serie : punti(x, periodo))[0] ?? x.serie[0];
  return { g: euro(x, q, da), p: (x.vale / da - 1) * 100, q, da };
}
/** La testa di un conto: il fondo dice gia' da lontano se si guadagna o si perde. */
const campo = (x, dentro) => { const g = x.partita || x.partito ? nelPeriodo(x).g : 0; return `<section class="campo ${zero(g, 2) ? '' : g < 0 ? 'giu' : 'su'}">${dentro}</section>`; };
function testaConto(x, id, titolo) {
  const { g, p } = nelPeriodo(x), tot = x.vale - x.soldi;
  return `<div class="top eroe"><h1 class="q">${titolo}</h1>${grande(id, x.vale)}<p class="n">${delta(g, p, quantoFa(x))}</p>${Math.abs(tot - g) < .01 ? '' : `<p class="n small">${seur(tot)} dall’inizio</p>`}</div>`;
}

/** La classifica del mattino: dieci titoli che andranno meglio della media, dieci peggio. Misura la testa dell'AI e muove il suo portafoglio di prova. */
function bravo(corta) {
  const b = S.bravura; if (!b) return '';
  const r = b.sedute['5'], c = b.solo_seguendo_chi_sale['5'], presto = r && r.mattine < 20, p = (n) => `${pct(n, 2)}`;
  const testo = !b.mattine ? 'Da domani ogni mattina sceglie dieci titoli che secondo lei andranno meglio della media e dieci che andranno peggio. Nel Lab un portafoglio di prova compra i suoi preferiti, e qui vedi se sa scegliere.'
    : !r ? `${quante(b.mattine, 'mattina raccolta', 'mattine raccolte')}. Il primo risultato arriva dopo cinque sedute di Borsa.`
    : `I titoli che preferisce hanno fatto <b class="${col(r.distacco)}">${p(r.distacco)}</b> rispetto a quelli che scarta, in cinque sedute. ${presto ? `È presto per fidarsi: ${r.mattine} mattine su 20.` : ''}`;
  if (corta) return card(`${h2('L’AI sa scegliere?', r ? `${r.mattine_giuste} mattine giuste su ${r.mattine}` : '')}<p class="txt soft">${testo}</p>${b.mattine ? '<button class="btn" data-go="capo">Vedi cosa le riesce</button>' : ''}`);
  const m = b.motivi.filter((x) => x.scelte > 4), max = Math.max(.01, ...m.map((x) => Math.abs(x.resa)));
  return card(`${h2('Sa scegliere?', r ? `${r.mattine_giuste} mattine giuste su ${r.mattine}` : '')}<p class="txt soft">${testo}</p>${r ? kv('I suoi preferiti', p(r.su), col(r.su)) + kv('Quelli che scarta', p(r.giu), col(-r.giu)) + (c ? kv('Una regola semplice, distacco', p(c.distacco), col(c.distacco)) : '') + '<p class="small nota">Tutto in confronto alla media dei 100 titoli. La regola semplice prende chi è salito di più in sei mesi: l’AI deve batterla.</p>' : ''}`)
    + (m.length ? card(`${h2('Cosa le riesce', 'In cinque sedute')}${m.map((x) => `<div class="motivo"><span>${esc(maius(x.motivo))}<span class="small"> ${x.giuste} su ${x.scelte}</span></span><b class="n ${col(x.resa)}">${p(x.resa)}</b><span class="asse"><i class="${x.resa < 0 ? 'giu' : ''}" style="width:${(Math.abs(x.resa) / max * 50).toFixed(1)}%"></i></span></div>`).join('')}`) : '');
}

/** Come migliora da solo: il cambiamento in prova e i titoli che gli sono sfuggiti. */
function allenamento() {
  const a = S.palestra; if (!a) return '';
  const e = a.aperto, f = a.sfuggiti ?? [], visti = f.filter((x) => x.si_poteva).length;
  return card(`${h2('Come si allena', 'Ogni mattina')}
${e ? `<div><p class="small">In prova adesso</p><p class="txt">${esc(maius(e.cosa))}</p></div><span class="tacche" role="img" aria-label="${e.fatte} mattine su ${e.su}">${Array.from({ length: e.su }, (_, i) => `<i class="${i < e.fatte ? 'si' : ''}"></i>`).join('')}</span><p class="small">${e.fatte} mattine su ${e.su}. Se non sceglie meglio di prima, torna com’era.</p>` : `<p class="txt soft">Cambia una cosa alla volta nel suo modo di scegliere e la tiene solo se i risultati migliorano.${a.mattine < a.minime ? ` Comincia dopo ${a.minime} mattine di classifica: ne ha ${a.mattine}.` : ''}</p>`}
${a.finiti.map((x) => kv(esc(maius(x.cosa)), x.esito === 'tenuto' ? 'Tenuto' : 'Tolto', x.esito === 'tenuto' ? 'pos' : 'sub')).join('')}
${f.length ? `<p class="small">I movimenti che gli sono sfuggiti: ${visti} su ${f.length} si potevano vedere prima</p>${f.slice(0, 4).map((x) => `<div class="giro">${logo(x.s, 's')}<span class="m"><b>${esc(x.n)} <span class="n ${col(x.mossa)}">${pct(x.mossa)}</span></b><span class="small" style="display:block">${esc(x.fatto || maius(x.segnale))}</span></span></div>`).join('')}` : ''}`);
}

// ---- schermate
const vista = {
  base() {
    const b = S.base, cerca = base().find((x) => x.partita && pausa(x));
    return `${campo(b, `${b.partito ? testaConto(b, 'base', 'Valore del Base') : `<div class="top eroe"><h1 class="q">Valore del Base</h1>${grande('base', b.vale)}<p class="sub">Soldi finti, pronti a partire</p></div>`}
<div class="scena">${eroe(b, 'base', 'Base')}</div>`)}
${b.stop_base ? card(`<h2>Il Base è fermo</h2><p class="txt">Ha perso il 20% dal suo massimo. Non compra più finché non decidi tu.</p>${bottone('riparti', 'Base', 'Riparti', 'Sì, riparti')}`) : ''}
${base().filter((x) => !x.partita).map((x) => card(x.stato === 'fermata' ? `<p class="txt">Hai bloccato «${esc(x.nome)}»: non entra nel Base.</p>${bottone('sblocca', x.nome, 'Falla entrare', 'Sì, falla entrare')}` : `<p class="txt">«${esc(x.nome)}» ha superato l’esame. ${maius(giorno(x.dal))} entra nel Base con ${eur(b.vale * b.peso, 0)}.</p>${bottone('blocca', x.nome, 'Blocca l’ingresso', 'Sì, bloccala')}`)).join('')}
${base().some((x) => x.partita && x.sale) ? card(`<h2>${maius(giornoDi(base().find((x) => x.sale).sale + 'T15:30'))} le strategie crescono</h2><p class="txt soft">Passano al ${num(b.peso * 100, 0)}% del Base a testa, come hai scelto. All’apertura comprano altre azioni dei titoli che hanno già.</p>`) : ''}
${b.partito ? provenienza(b) : card(`${h2('Strategie al lavoro')}${base().map((x) => riga(x.nome, x.id, x.genere, inBreve(x), '')).join('') || vuoto('Nessuna ancora.')}`, 'rows')}
${b.partito ? (b.titoli.length ? portafoglio(b.titoli, b.fondo, b.fondo_g) : '') : ''}
${cerca ? semaforo() + pronti(cerca) : ''}
${b.partito ? rischio(b) : ''}${operazioni(b)}
${S.scalable || S.scalable_bot ? card(`<h2>Prezzi di Scalable</h2><p class="txt soft">${S.scalable_vivo === false ? 'L’accesso non funziona: le ultime letture dei prezzi sono fallite. Va rinnovato.' : S.scalable && D(S.scalable) > new Date() ? `Accesso valido fino a ${giorno(S.scalable)}, ore ${ore(S.scalable)}.` : 'L’accesso è scaduto: va rinnovato.'}</p>${/^\w{5,32}$/.test(S.scalable_bot ?? '') ? `<a class="btn" data-tg href="https://t.me/${S.scalable_bot}?start=rinnova">Rinnova l’accesso</a>` : ''}`) : ''}
<p class="small fondo">Soldi finti, prezzi veri.</p>`;
  },
  lab() {
    const dopo = epoca !== 'vivo', t = S.lab.map((x) => x.passato?.tutto).filter(Boolean), tanti = t.length ? Math.max(...t.map(anni)) : 10, nel = (x) => base().some((b) => b.nome === x.nome);
    const fine = (x) => dopo ? x.passato?.[epoca]?.at(-1) : x.partita && ['', resa(x), resaMercato(x)], meglio = (x) => fine(x) ? fine(x)[1] - fine(x)[2] : 0;
    const corre = (x) => fine(x) && (dopo || x.titoli.length || x.quante_chiuse), v = S.lab.filter(corre).sort((a, b) => meglio(b) - meglio(a)), fermi = S.lab.filter((x) => !corre(x)), max = Math.max(.5, ...v.map((x) => Math.abs(meglio(x))));
    const chi = (x) => `${nel(x) ? tag('Nel Base') : ''}${x.genere === 'AI' ? tag('AI') : ''}`;
    const corsia = (x) => { const m = meglio(x), [, r] = fine(x), larga = Math.abs(m) / max * 50;
      return `<button class="corsia" data-go="${esc(x.id)}"><span class="lt"><span>${esc(x.nome)}</span>${chi(x)}<b class="n ${col(m, 1)}">${pct(m)}</b></span>
<span class="pista"><i class="${m < 0 ? 'giu' : ''}" style="width:${larga.toFixed(1)}%"></i><u class="${zero(m, 1) ? 'pari' : m < 0 ? 'giu' : ''}" style="left:${(50 + Math.sign(m) * larga).toFixed(1)}%"></u></span>
<span class="small">${dopo ? `Ha reso ${pct(r)}${epoca === 'tutto' ? ` in ${quante(anni(x.passato.tutto), 'anno', 'anni')}` : ''}${x.esame?.calo ? `. Nel momento peggiore −${num(x.esame.calo, 0)}%` : ''}` : `Ha reso ${pct(r)}. ${inBreve(x)}`}</span></button>`; };
    const attende = inProva().filter((x) => x.esame?.verdetto === 'BASE' && x.stato === 'attiva'), vicina = inProva().filter((x) => x.genere !== 'AI' && x.esame?.voto).sort((a, b) => b.esame.voto - a.esame.voto)[0];
    const posti = Array.from({ length: S.base.posti }, (_, i) => base()[i]);
    return `${top('Il Lab', dopo ? 'Simulazione con le stesse regole, costi compresi. Il passato non garantisce il futuro.' : 'Ogni strategia si prova qui con 10.000 € finti. Le migliori passano nel Base.')}
${seg('Cosa guardare', 'epoca', [['vivo', 'Dal vivo'], ['anno', '1 anno'], ['tutto', `${tanti} anni`]], epoca)}
${card(`${h2('Chi batte il mercato', 'In più dell’S&amp;P 500')}<div class="corsie">${v.map(corsia).join('') || vuoto('Nessuna ha ancora comprato.')}</div>`)}
${fermi.length ? card(`${h2(dopo ? 'Non si provano sul passato' : 'Aspettano il momento giusto')}${dopo ? '<p class="small sotto">Un’AI ricorda già com’è andata: il suo voto sul passato non varrebbe.</p>' : ''}${fermi.map((x) => `<button class="row" data-go="${esc(x.id)}"><span class="m"><span class="t1">${esc(x.nome)}</span>${dopo ? '' : `<span class="t2">${farebbe(x) || !x.quando || !x.partita || x.stato !== 'attiva' ? inBreve(x) : `Compra quando ${esc(x.quando)}`}</span>`}</span>${chi(x)}${chev}</button>`).join('')}`, 'rows') : ''}
${card(`${h2('La strada per il Base', `${base().length} posti su ${S.base.posti}`)}<div class="posti">${posti.map((x) => x ? `<button data-go="${esc(x.id)}"><span>${esc(x.nome)}</span><span class="small n">${num(x.vale / S.base.vale * 100, 0)}% del Base</span></button>` : '<span class="libero">Posto libero</span>').join('')}</div>
<p class="txt soft">${attende.length ? `${esc(attende.map((x) => x.nome).join(' e '))} ${attende.length > 1 ? 'hanno' : 'ha'} il voto per entrare e aspetta un posto.` : `Nessun’altra ha ancora il voto per entrare.${vicina ? ` La più vicina è ${esc(vicina.nome)}, ${num(vicina.esame.voto, 1)} su 100.` : ''}`}</p>
<p class="small nota">Un posto si libera se una strategia perde il 20% contro il mercato, o se non passa l’esame per due domeniche e un’altra lo merita.</p>`)}`;
  },
  squadra() {
    const ai = S.consiglieri.map((c) => riga(c.nome, 'cons:' + c.nome, 'AI', c.finiti ? `${c.finiti} consigli su 20 valutati` : 'Aspetta il primo acquisto da giudicare', c.finiti ? due(pct(c.effetto), '', col(c.effetto, 1)) : '', 'cons'));
    const p = prossimo(), poi = (S.prossimi ?? []).filter((x) => D(x.q) > Date.now() && x !== p).slice(0, 2);
    return `${top('La squadra', 'Chi fa funzionare il desk. In giallo chi usa l’AI, gli altri seguono regole fisse.')}
${p || S.lavora ? card(`<h2>${S.lavora ? 'L’AI sta lavorando' : S.freno ? 'L’AI è in pausa' : 'Prossimo giro dell’AI'}</h2>${!S.lavora && S.freno ? `<p class="txt soft">${ferma()}. Stop, limiti e strategie a regole vanno avanti lo stesso.</p>` : S.lavora ? '<p class="txt soft">Sta leggendo notizie e prezzi. Tra qualche minuto ti scrive cosa ha deciso.</p>' : `<p class="fra n">${tra(p.q)}</p><p class="txt soft">${maius(giornoDi(p.q))} alle ${ore(p.q)}, ${GIRI[p.t][0].toLowerCase() + GIRI[p.t].slice(1)}. Se un titolo in mano si muove di oltre il 6%, parte subito.</p>`}${poi.map((x) => kv(GIRI[x.t], `${giornoDi(x.q)}, ${ore(x.q)}`)).join('')}${S.quota == null ? '' : kv('Quota Claude', `${num(S.quota, 0)}%${S.quota_riparte ? ` <span class="sub">si azzera ${giornoDi(S.quota_riparte)}, ${ore(S.quota_riparte)}</span>` : ''}`)}`) : ''}
${bravo(true)}${allenamento()}
${card(`${h2('Chi lavora')}${riga('Capo', 'capo', 'AI', turno(), '', 'capo')}${riga('Guardiano', 'guardiano', 'Regole', S.aperta ? 'Controlla stop e limiti ogni pochi secondi' : 'Riparte quando apre la Borsa', '', 'guardiano')}${riga('Officina', 'officina', 'Regole', S.idee.length ? `Ultima idea: ${esc(S.idee[0].nome)}` : 'Esamina le idee nuove, ogni giorno', '', 'officina')}${ai.join('')}`, 'rows')}`;
  },
  diario() {
    const p = S.previsioni, t = { mattina: 'Mattina', piano: 'Prima della Borsa', chiusura: 'Sera', sveglia: 'Sveglia', domenica: 'Domenica', ricerca: 'Allenamento' };
    const fatti = S.giri.filter((x) => oggi(x.q) && x.e === 'fatto'), mosse = fatti.reduce((s, x) => s + x.m.length, 0);
    const gruppi = []; for (const x of S.giri) { const u = gruppi.at(-1); if (x.e === 'saltato' && u?.[0].e === 'saltato') u.push(x); else gruppi.push([x]); }
    const quandoFu = (q) => oggi(q) ? 'Oggi, ' + ore(q) : gg(q);
    const ultimo = S.giri.find((x) => x.e === 'fatto');  // l'ultimo si legge intero, gli altri si aprono
    const giro = (v) => { const x = v[0], lungo = x.x.length > 230 && x !== ultimo && !letti.has(x.q);
      if (x.e === 'saltato') return `<div class="saltati"><span>${v.length > 1 ? `${v.length} giri saltati` : `${t[x.t] ?? esc(x.t)}, saltato`}<span class="small">${esc(x.x.replace(/^Giro saltato: /, '').replace(/^./, (c) => c.toUpperCase()))}</span></span><span class="small n">${quandoFu(x.q)}</span></div>`;
      return card(`<div class="h"><h2>${t[x.t] ?? esc(x.t)}</h2><span class="n">${quandoFu(x.q)}</span></div>${x.s?.length ? `<div class="mosse">${x.s.map(([a, s, n]) => `<span>${logo(s, 's')}<span><span class="small">${esc(maius(a))}</span>${esc(n)}</span></span>`).join('')}</div>` : ''}<p class="txt soft ${lungo ? 'corto' : ''}">${esc(x.x)}</p>${lungo ? `<button class="leggi" data-leggi="${esc(x.q)}">Leggi tutto</button>` : ''}`); };
    const fogli = {
      giri: () => gruppi.map(giro).join('') || card(vuoto('Il primo giro deve ancora partire.')),
      previsioni: () => card(h2('Votate', p.totali ? `${quante(p.giuste, 'giusta', 'giuste')} su ${p.totali}` : '') + (p.totali ? `<span class="bar"><span style="width:${p.giuste / p.totali * 100}%;background:var(--pos)"></span><span style="flex:1;background:var(--neg)"></span></span>` : '')
        + (p.votate.map((x) => `<div class="row">${logo(x.s)}<span class="m"><span class="t1">${esc(x.n)}</span><span class="t2">Prevista ${pct(x.atteso)}, fatta ${pct(x.fatto)}</span></span><b class="${x.ok ? 'pos' : 'neg'}" style="font-size:14px">${x.ok ? 'Giusta' : 'Sbagliata'}</b></div>`).join('') || vuoto(p.aperte.length ? `Il primo voto arriva il ${gg(p.aperte.map((x) => x.scade).sort()[0])}.` : 'Ogni acquisto dell’AI avrà qui la sua previsione, e poi il voto.')))
        + (p.aperte.length ? card(h2('Ancora aperte', 'Finora, sul mercato') + p.aperte.map((x) => `<div class="row">${logo(x.s)}<span class="m"><span class="t1">${esc(x.n)}</span><span class="t2">Prevede ${pct(x.atteso)} entro il ${gg(x.scade)}, sicura al ${num(x.sic, 0)}%</span></span>${x.finora == null ? '' : `<b class="n ${col(x.finora, 1)}">${pct(x.finora)}</b>`}</div>`).join('')) : ''),
      lezioni: () => card(h2('Cosa ha imparato') + (S.lezioni.map((l) => `<div><p style="line-height:22px">${esc(l.t)}</p><p class="t2">${esc(maius(l.x))}</p></div>`).join('') || vuoto('Ancora niente.'))),
    };
    return `${top(fatti.length ? (mosse ? `Oggi l’AI ha fatto ${quante(mosse, 'mossa', 'mosse')}` : 'Oggi nessuna mossa') : 'Il diario', S.freno && !S.lavora ? `L’AI è in pausa. ${ferma()}.` : prossimo() || S.lavora ? turno() + '.' : '')}
${seg('Cosa leggere', 'foglio', [['giri', 'Giri'], ['previsioni', 'Previsioni'], ['lezioni', 'Lezioni']], foglio)}
${fogli[foglio]()}`;
  },
};

const testa = (n, k, cosa, dove = '') => `<div class="top"><button class="back" data-go="">${svg('M15 5l-7 7 7 7', 18, 2.4)}Indietro</button><h1>${esc(n)}</h1><p>${dove ? `<b>${dove}.</b> ` : ''}${esc(cosa)}</p></div>`;
const come = (x) => x.come.perche ? card(h2('Come ragiona', x.genere === 'AI' ? tag('AI') : '') + [['Compra quando', x.come.compra === x.come.vende ? '' : x.come.compra], ['Vende quando', x.come.compra === x.come.vende ? '' : x.come.vende], ['Perché dovrebbe funzionare', x.come.perche]].filter((y) => y[1]).map(([a, b]) => `<div><p class="small">${a}</p><p class="txt">${esc(maius(b))}</p></div>`).join('')) : '';
/** Il passato simulato e l'esame, insieme: sono la stessa prova. */
function indietro(x) {
  const e = x.esame?.voto == null ? null : x.esame, t = x.passato?.tutto, id = 'p:' + x.id, k = archi.get(id) ?? (epoca === 'anno' ? 'anno' : 'tutto');
  if (!e && !t) return x.genere === 'AI' ? card(h2('Prova dal vivo') + kv('Sedute', x.sedute < 20 ? `${x.sedute} su 20` : x.sedute) + kv('Operazioni chiuse', x.quante_chiuse < 15 ? `${x.quante_chiuse} su 15` : x.quante_chiuse) + '<p class="small">Un’AI ricorda già il passato, quindi per lei contano solo le giornate nuove.</p>') : '';
  return card(`${h2('Come è andata in passato', e ? { BASE: 'Esame superato', LAB: 'Buona per il Lab' }[e.verdetto] ?? 'Da rivedere' : '')}
${t ? `${grafico(id, x.passato[k], 'Strategia', 'S&amp;P 500', pct, 180)}${seg('Periodo simulato', 'arco', [['anno', '1 anno'], ['tutto', quante(anni(t), 'anno', 'anni')]], k, `data-di="${esc(id)}"`)}` : ''}
<p class="small nota">Simulazione con le stesse regole, costi compresi. Il passato non garantisce il futuro.</p>
${e ? kv('Voto dell’esame', `${num(e.voto, 0)} su 100`) + kv('In più del mercato, all’anno', pct(e.tutto), col(e.tutto)) + kv('Anni buoni', `${e.anni_buoni} su ${e.anni_tot}`) + kv('Calo peggiore', '−' + num(e.calo, 0) + '%') : ''}`);
}
function altrove(x) {
  const y = tutte().find((z) => z.nome === x.nome && z.id !== x.id), qui = x.gruppo === 'base';
  if (!y) return qui || passo(x).startsWith('Per il Base') ? '' : card(`<h2>La strada per il Base</h2><p class="txt soft">${passo(x)}</p>`);
  return card(`${h2(qui ? 'La stessa strategia nel Lab' : 'La stessa strategia nel Base')}<p class="small sotto">Stesse regole, soldi diversi. Nel Base compra meno azioni e solo intere, quindi i numeri non sono uguali.</p>${riga(qui ? 'Nel Lab' : 'Nel Base', y.id, y.genere, qui ? '10.000 € finti per provarla' : `${num(y.vale / S.base.vale * 100, 0)}% del Base`, guad(y))}`, 'rows');
}
function strategia(x) {
  return `${campo(x, `${testa(x.nome, x.genere, x.cosa, x.gruppo === 'base' ? 'Nel Base' : 'Nel Lab')}
${x.partita ? testaConto(x, x.id, 'Vale adesso').replaceAll('h1', 'h2') : `<div class="top"><p>${stato(x)}.</p></div>`}
${x.partita ? `<div class="scena">${eroe(x, x.id, 'Strategia')}</div>` : ''}`)}
${x.farebbe ? card(`${h2('Se la Borsa chiudesse adesso')}<p class="txt">${farebbe(x) ? esc(maius(farebbe(x, true))) + '.' : 'Non farebbe niente.'}</p><p class="small nota">Decide la sera e compra la mattina dopo: in dieci anni, comprare subito ha reso meno.</p><p class="small">${controllo()}</p>`) : ''}
${x.domani.length ? card(`<h2>Alla prossima apertura</h2><p class="txt">${esc(maius(x.domani.map(([z, n]) => `${z} ${n}`).join(', ')))}.</p>`) : ''}
${x.titoli.length ? portafoglio(x.titoli, x.fondo, x.fondo_g) : ''}
${x.vuole_salita && x.stato === 'attiva' ? semaforo() : ''}${pronti(x)}
${x.note.length ? card(h2('Cosa ha deciso') + x.note.map(([q, t]) => `<div class="giro"><span class="n">${gg(q)}</span><span class="txt">${esc(t)}</span></div>`).join('')) : ''}
${altrove(x)}
${indietro(x)}
${x.sedute ? card(stats([['Calo massimo', giu(x.calo)], ['Chiuse bene', x.quante_chiuse ? `${x.bene} su ${x.quante_chiuse}` : '–'], ['Sedute', x.sedute]])) : ''}
${x.partita && !x.titoli.length ? portafoglio([], x.fondo, x.fondo_g) : ''}${operazioni(x)}
${come(x)}${x.gruppo === 'base' && x.partita && x.stato === 'attiva' ? card(`<p class="txt">Vuoi toglierla dal Base? Vende tutto e i soldi vanno sull’S&amp;P 500.</p>${bottone('blocca', x.nome, 'Spegni', 'Sì, spegnila')}`) : ''}`;
}
const atto = (g, t, r = '') => `<div class="giro"><span class="n">${gg(g)}</span><span style="display:flex;gap:12px"><span class="txt" style="flex:1">${t}</span>${r}</span></div>`;
const pagine = {
  capo() {
    const c = S.capo, f = S.giri.filter((x) => x.e === 'fatto'), mio = S.lab.find((x) => x.nome === 'Le scelte del Capo');
    return `${testa('Capo', 'AI', 'Legge le notizie, decide cosa fare e vota le sue previsioni. Nel Base può solo chiudere: per comprare di testa sua ha il suo portafoglio nel Lab.')}
${mio ? card(`${h2('Il suo portafoglio')}${riga(mio.nome, mio.id, 'AI', stato(mio), guad(mio))}`, 'rows') : ''}
${bravo()}
${card(h2('Le sue chiusure nel Base', c.quanti ? pct(c.effetto) : '') + (c.interventi.map((x) => atto(x.giorno, `Ha chiuso ${esc(x.n)}`, `<b class="n ${col(x.valore)}">${pct(x.valore)}</b>`)).join('') || vuoto('Nessuna, per ora. Qui vedrai quanto hanno fatto risparmiare: se dopo 20 hanno fatto perdere, perde il permesso.')))}
${card(h2('Previsioni') + kv('Giuste', S.previsioni.totali ? `${S.previsioni.giuste} su ${S.previsioni.totali}` : '–') + kv('Ancora aperte', S.previsioni.aperte.length))}
${card(h2('Ultimi giri') + (f.slice(0, 5).map((x) => atto(x.q, x.m.length ? esc(maius(x.m.join(', '))) : 'Nessuna mossa')).join('') || vuoto('Il primo giro deve ancora partire.')))}`;
  },
  guardiano: () => `${testa('Guardiano', 'Regole', 'A Borsa aperta controlla stop e limiti ogni pochi secondi, e ti scrive se vende. Nessuno lo può spegnere, nemmeno il Capo.')}
${card(h2('I suoi limiti') + [['Massimo su un titolo', '15%'], ['Massimo su un settore', '35%'], ['Avviso, se il Base perde', '10%'], ['Si ferma, se il Base perde', '20%']].map(([a, b]) => kv(a, b)).join(''))}
${card(h2('Ultimi interventi') + (S.guardiano.map((x) => atto(x.giorno, `${esc(maius(x.cosa))}<span class="small" style="display:block">${esc(x.chi)}</span>`)).join('') || vuoto('Nessuno, per ora.')))}`,
  officina: () => `${testa('Officina', 'Regole', 'Prova ogni idea nuova su dieci anni di Borsa e contro mille strategie inutili. Passa solo chi le batte quasi tutte.')}
${card(h2('Ultime idee provate') + S.idee.map((x) => atto(x.giorno, esc(x.nome), `<b class="${x.esito === 'BASE' || x.esito === 'LAB' ? 'pos' : 'sub'}" style="font-size:14px;line-height:23px">${{ BASE: 'Passa', LAB: 'Va in Lab', BARA: 'Barava' }[x.esito] ?? 'Scartata'}</b>`)).join(''))}`,
  cons(nome) {
    const c = S.consiglieri.find((x) => x.nome === nome);
    if (!c) return vista.squadra();
    const a = tutte().find((x) => x.id === c.conto), b = tutte().find((x) => x.id === c.gemello), l = a && b ? a.serie.map((p) => [p[0], p[1], b.serie.find((q) => q[0] === p[0])?.[1]]).filter((p) => p[0] !== 'inizio' && p[2]) : [], v = l.map((p) => [p[0], (p[1] / l[0][1] - 1) * 100, (p[2] / l[0][2] - 1) * 100]);
    return `${testa(c.nome, 'AI', 'Dà consigli prima di un acquisto. Non ha soldi suoi: si confrontano due portafogli uguali, uno lo ascolta e uno no.')}
${card(`<h2>Con e senza di lui</h2>${v.length > 2 ? grafico('cons', v, 'Ascoltandolo', 'Senza', pct2) : vuoto('Le due linee si separano al primo consiglio che cambia un acquisto.')}`)}
${card(h2('La prova') + kv('Consigli valutati', `${c.finiti} su 20`) + kv('Effetto dei suoi no', c.finiti ? pct(c.effetto) : '–', c.finiti ? col(c.effetto) : '') + `<div><p class="small">La sua domanda</p><p class="txt">${esc(maius(c.domanda))}</p></div>`)}
${card(h2('Ultimi consigli') + (c.consigli.map((x) => atto(x.giorno, `<b>${esc(x.n)}: ${x.parere === 'si' ? 'sì' : 'no'}.</b> ${esc(x.perche)}`, x.valore == null || x.parere === 'si' ? '' : `<b class="n ${col(x.valore)}">${pct(x.valore)}</b>`)).join('') || vuoto('Nessuno ancora: parla quando la strategia sta per comprare.')))}`;
  },
};

/** L'azienda: ultimo bilancio uscito e prossimi conti. */
function conti(x) {
  const b = x.b, r = [b?.ricavi_pct == null ? '' : kv('Vendite, su un anno fa', pct(b.ricavi_pct), col(b.ricavi_pct)), b?.utile_sorpresa == null ? '' : kv('Utile', b.utile_sorpresa > 1 ? 'Molto sopra il solito' : b.utile_sorpresa > 0 ? 'Sopra il solito' : 'Sotto il solito', col(b.utile_sorpresa)), x.conti ? kv('Prossimi conti', `circa ${gg(x.conti)}`) : ''].join('');
  return r ? `<h2>L’azienda</h2>${r}` : '';
}
function apri(x) {
  const lo = x.stop, d = $('#sheet'), max = lo && Math.max(x.ora, x.usd) * 1.06, k = (n) => Math.max(0, Math.min(100, (n - lo) / (max - lo) * 100)).toFixed(1);
  d.innerHTML = `<div><span class="presa" aria-hidden="true"></span><div style="display:flex;align-items:center;gap:12px">${logo(x.s, 'l')}<span style="flex:1;min-width:0"><h2 id="sheet-t" style="font-size:20px;line-height:26px">${esc(x.n)}</h2><span class="small">${esc(x.di)}, dal ${gg(x.dal)}</span></span><span class="n" style="text-align:right"><b class="${col(x.g)}" style="font-size:18px">${seur(x.g)}</b><br><span class="small">${pct(x.p)}</span></span></div>
${x.tr?.length > 1 ? `<div>${mini(x.tr, 96, x.usd, 'var(--ink)')}<p class="legend small" style="margin-top:8px"><span>Ultimi 3 mesi</span><span><i class="k"></i>Prezzo pagato</span></p></div>` : ''}
<p class="txt">${esc(x.perche)}</p>
${kv(S.aperta ? 'Guadagno di oggi' : 'Nell’ultima seduta', seur(x.oggi), col(x.oggi))}${kv('Prezzo pagato', num(x.usd) + ' $')}${kv('Prezzo adesso', num(x.ora) + ' $')}
${lo ? `<div class="range" role="img" aria-label="Si vende da sola a ${num(lo)} dollari"><i></i><s style="left:${k(x.usd)}%"></s><u style="left:${k(x.ora)}%"></u><span style="left:0">Si vende da sola a ${num(lo)} $</span></div>` : ''}
${conti(x)}${x.prev ? `<p class="soft" style="font-size:15px;line-height:22px">${esc(x.prev)}</p>` : ''}<button class="btn" data-chiudi>Chiudi la scheda</button></div>`;
  d.showModal();
}

// ---- insieme
/** Cambia solo quello che e' diverso: con un aggiornamento ogni pochi secondi la pagina non deve sfarfallare ne' perdere il tocco. */
function fondi(a, b) {
  const x = [...a.childNodes], quanti = b.childNodes.length;
  [...b.childNodes].forEach((n, i) => {
    const o = x[i];
    if (!o) return a.append(n);
    if (o.nodeName !== n.nodeName) return o.replaceWith(n);
    if (n.nodeType !== 1) { if (o.data !== n.data) o.data = n.data; return; }
    for (const { name, value } of n.attributes) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
    for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name);
    if (!n.dataset.chart) fondi(o, n);
  });
  x.slice(quanti).forEach((n) => n.remove());
}
function orologio() {
  if (!S) return;
  document.querySelectorAll('[data-fra]').forEach((e) => { e.textContent = fra(e.dataset.fra); });
  if (S.visto) document.querySelectorAll('[data-visto]').forEach((e) => { e.textContent = visto(); });
}
function mostra(nuova) {
  if (!S) return;
  const x = page && tutte().find((y) => y.id === page), [k, a] = (page ?? '').split(/:(.*)/s), y = scrollY, m = $('#view');
  const rotaie = [...document.querySelectorAll('[data-rail]')].map((r) => [r.dataset.rail, r.scrollLeft]);
  serie.clear(); mano = [];
  const nuovo = document.createElement('main'); nuovo.innerHTML = x ? strategia(x) : page && pagine[k] ? pagine[k](a) : vista[tab]();
  if (nuova) m.replaceChildren(...nuovo.childNodes); else fondi(m, nuovo);
  const voci = Object.keys(vista).map((t) => `<button data-tab="${t}" ${t === tab ? 'aria-current="page"' : ''}>${svg(P[t])}${maius(t)}</button>`).join('');
  if ($('#tabs').dataset.v !== tab + page) { $('#tabs').innerHTML = voci; $('#tabs').dataset.v = tab + page; }
  if (nuova) { m.classList.remove('entra'); void m.offsetWidth; m.classList.add('entra'); } else for (const [id, s] of rotaie) { const r = document.querySelector(`[data-rail="${CSS.escape(id)}"]`); if (r) r.scrollLeft = s; }
  disegna(nuova); scorri(); if (nuova) scrollTo(0, 0); else if (scrollY !== y) scrollTo(0, y); quando();
  tg?.BackButton?.[page ? 'show' : 'hide']?.();
  const f = $('.campo'); tg?.setHeaderColor?.(!f ? '#0b0b0d' : f.classList.contains('su') ? '#0d3d2b' : f.classList.contains('giu') ? '#4d1f19' : '#1c1c20');
}
const avvisa = (t) => (tg?.showAlert ? tg.showAlert.bind(tg) : alert)(t);
/** In alto a destra: la Borsa, oppure di quando sono i dati se non sono di adesso. L'età è quella del calcolo (letto_at), non dell'ultima spedizione. */
function quando() {
  if (!S) return;
  const min = Math.max(1, Math.round((Date.now() / 1000 - Math.min(S.relay_at, S.letto_at ?? S.relay_at)) / 60)), o = $('#ora');
  const vecchi = S.cache ? performance.now() > 20000 : min >= 5;  // dati salvati sul telefono e ancora nessuna risposta, oppure il desk non calcola da cinque minuti
  o.className = S.aperta && !vecchi && !S.cache ? 'viva' : '';
  o.innerHTML = vecchi ? `Dati di ${min < 90 ? min + ' min' : min < 2160 ? Math.round(min / 60) + ' ore' : Math.round(min / 1440) + ' giorni'} fa` : S.cache ? 'Aggiorno…' : `${S.aperta ? 'Borsa aperta' : 'Borsa chiusa'}${S.spy_oggi == null ? '' : ` <b class="n ${col(S.spy_oggi, 1)}">${pct(S.spy_oggi)}</b>`}`;
  $('#riprova').hidden = !vecchi;
}
document.addEventListener('click', async (e) => {
  const a = e.target.closest('a[data-tg]');
  if (a && tg?.initData) { e.preventDefault(); tg.openTelegramLink(a.href); return; }
  const b = e.target.closest('button');
  if (!b) { if (e.target.id === 'sheet') $('#sheet').close(); return; }
  const d = b.dataset;
  if (!('cmd' in d)) sicuro = null;
  if ('tab' in d) { tocco(true); tab = d.tab; page = null; mostra(true); }
  else if ('go' in d) { tocco(true); page = d.go || null; mostra(true); }
  else if ('periodo' in d) { tocco(); periodo = d.periodo; mostra(); disegna(true); }
  else if ('guarda' in d) { tocco(); guarda = d.guarda; mostra(); }
  else if ('leggi' in d) { tocco(); letti.add(d.leggi); mostra(); }
  else if ('foglio' in d) { tocco(); foglio = d.foglio; mostra(); }
  else if ('forma' in d) { tocco(); forma = d.forma; mostra(); }
  else if ('dadove' in d) { tocco(); daDove = d.dadove; mostra(); }
  else if ('epoca' in d) { tocco(); epoca = d.epoca; mostra(); }
  else if ('arco' in d) { tocco(); archi.set(d.di, d.arco); mostra(); disegna(true); }
  else if ('titolo' in d) { tocco(true); apri(mano[+d.titolo]); }
  else if ('chiudi' in d) $('#sheet').close();
  else if ('riprova' in d) location.reload();
  else if ('cmd' in d) {
    const azione = d.cmd, nome = d.nome, k = azione + nome;  // letti subito: dopo mostra() il bottone è ridisegnato e non li ha più (il comando partiva vuoto e il desk lo scartava)
    if (sicuro !== k) { sicuro = k; return mostra(); }
    sicuro = null; attesa[k] = Date.now() + 60000; mostra();
    try { await manda(azione, nome); } catch { delete attesa[k]; mostra(); avvisa('Non è partito. Chiudi e riapri l’app dal bot, poi riprova.'); return; }
    setTimeout(() => {  // l'esito arriva coi dati (Desk.ricevi); se dopo un minuto non c'è, lo si dice invece di far finta di niente
      if (!attesa[k]) return;
      delete attesa[k]; impronta = ''; mostra(); avvisa('Il desk non ha risposto: non so se il comando è arrivato. Controlla se la strategia è cambiata, altrimenti riprova.');
    }, 60000);
  }
});
document.addEventListener('error', (e) => { const s = e.target.closest?.('.logo'); if (s) s.textContent = s.dataset.s; }, true);
let larghezza = innerWidth; addEventListener('resize', () => { if (innerWidth !== larghezza) { larghezza = innerWidth; disegna(); } });
try { tg?.ready(); tg?.expand(); tg?.setHeaderColor?.('#0b0b0d'); tg?.setBackgroundColor?.('#0b0b0d'); tg?.BackButton?.onClick(() => { page = null; mostra(true); }); } catch {}
if (tg?.isVersionAtLeast?.('7.10')) try { tg.disableVerticalSwipes(); tg.setBottomBarColor('#151517'); } catch {}  // scorrere un grafico non deve chiudere l'app
setInterval(quando, 30000); setInterval(orologio, 1000);
addEventListener('pointerdown', () => { dito = true; }, { passive: true });
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { dito = false; if (arretrato) setTimeout(() => { arretrato = false; mostra(); }, 80); }, { passive: true });
window.Desk = {
  ricevi(s, cache = false) {
    const primo = !S, f = JSON.stringify({ ...s, relay_at: 0, letto_at: 0, visto: 0 }); S = { ...s, cache };
    if (!cache) {  // com'è finito il comando mandato da qui: lo dice il desk, una volta sola
      const q = s.esito?.q ?? 0, mio = esito !== null && q > esito && Object.keys(attesa).length; esito = q;
      if (mio) { for (const k in attesa) delete attesa[k]; impronta = ''; avvisa(s.esito.t); }
    }
    if (f === impronta || $('#sheet').open || sicuro !== null) { quando(); return; }  // niente di nuovo, o l'utente sta guardando una scheda
    impronta = f; if (dito && !primo) { arretrato = true; return; }  // col dito sul grafico non si cambia niente sotto
    mostra(primo);
  },
  comandi(f) { const c = !manda !== !f; manda = f; if (c && S && !$('#sheet').open) mostra(); },
  avviso(t, riprova = false) {
    if (S) return quando();  // ci sono già i dati salvati sul telefono: l'intestazione dice di quando sono
    if (!$('#attesa')) return;
    $('#attesa').textContent = t;
    if (riprova && !$('main [data-riprova]')) $('#attesa').insertAdjacentHTML('afterend', '<button class="btn" data-riprova>Riprova</button>');
  },
};
})();
