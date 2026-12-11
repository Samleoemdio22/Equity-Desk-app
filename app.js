(() => {
'use strict';
const $ = (q) => document.querySelector(q), tg = window.Telegram?.WebApp;
let S = null, impronta = '', tab = 'base', page = null, manda = null, sicuro = null, mano = [], contatore = 0;
const serie = new Map(), archi = new Map(), prima = new Map(), attesa = {};
const tocco = (forte) => { if (tg?.initData) try { forte ? tg.HapticFeedback.impactOccurred('light') : tg.HapticFeedback.selectionChanged(); } catch {} };

// ---- testo e numeri
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n, d = 2) => Math.abs(n).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const zero = (n, d) => Number(Math.abs(n).toFixed(d)) === 0;
const eur = (n, d = 2) => (n < 0 && !zero(n, d) ? '−' : '') + num(n, d) + ' €';
const seur = (n, d = 2) => (zero(n, d) ? '' : n < 0 ? '−' : '+') + num(n, d) + ' €';
const pct = (n, d = 1) => (zero(n, d) ? '' : n < 0 ? '−' : '+') + num(n, d) + '%';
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
const SCURI = new Set('AMZN ANET APP BA CAT CEG DIS HIMS IBM MRVL NKE RGTI UBER V'.split(' '));  // loghi bianchi: vogliono il fondo scuro
const logo = (s, l = '') => `<span class="logo ${l} ${SCURI.has(s) ? 'd' : ''}" data-s="${esc(s)}"><img src="logos/${esc(s)}.png" alt=""></span>`;
const loghi = (v, max = 5) => v.length ? `<span class="pila">${v.slice(0, max).map((s) => logo(s, 'p')).join('')}${v.length > max ? `<span class="small">+${v.length - max}</span>` : ''}</span>` : '';
const top = (t, p = '') => `<div class="top"><h1>${t}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
const stats = (a) => `<div class="stats">${a.map(([l, v]) => `<span>${l}<b>${v}</b></span>`).join('')}</div>`;
const vuoto = (t) => `<p class="vuoto">${t}</p>`;
const base = () => S.base.strategie, tutte = () => [...S.base.strategie, ...S.lab];
const pausa = (x) => x.vuole_salita && !S.mercato_sale;
const resa = (x) => x.partita ? (x.vale / x.soldi - 1) * 100 : 0;
const resaMercato = (x) => { const v = x.serie.at(-1); return (v[2] / x.serie[0][2] - 1) * 100; };

function stato(x) {
  if (x.stato === 'spenta') return 'Spenta: ha perso troppo rispetto al mercato';
  if (x.stato === 'fermata') return 'Spenta';
  if (x.stato === 'guasta') return 'Spenta: la regola è stata modificata';
  if (!x.partita) return `Parte ${giorno(x.dal)}`;
  if (pausa(x)) return 'In attesa che il mercato risalga';
  if (x.titoli.length) return `${quante(x.titoli.length, 'titolo', 'titoli')} in mano`;
  return x.sedute ? `${quante(x.sedute, 'seduta', 'sedute')}, aspetta l’occasione` : 'Accesa oggi, aspetta l’occasione';
}

// ---- il valore grande: i centesimi piu' piccoli, e quando cambia scorre
const grande = (id, n) => `<p class="big" data-num="${esc(id)}" data-n="${n}">${cifra(n)}</p>`;
function cifra(n) { const [a, b] = num(n).split(','); return `${n < 0 ? '−' : ''}${a}<span>,${b} €</span>`; }
function scorri() {
  document.querySelectorAll('[data-num]').forEach((el) => {
    const id = el.dataset.num, a = +el.dataset.n, da = prima.get(id); prima.set(id, a);
    if (da == null || Math.abs(da - a) < .005 || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const t0 = performance.now(), passo = (t) => { const k = Math.min(1, (t - t0) / 700); el.innerHTML = cifra(da + (a - da) * (1 - (1 - k) ** 4)); if (k < 1 && el.isConnected) requestAnimationFrame(passo); };
    requestAnimationFrame(passo);
  });
}

// ---- grafici. La fascia colorata e' il distacco: verde se siamo sopra il mercato, rossa se siamo sotto
const via = (pt) => pt.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
function fascia(A, B, h) {
  const k = 'f' + ++contatore, b = via(B), w = B.at(-1)[0].toFixed(1), area = via(A) + via([...B].reverse()).replace('M', 'L') + 'Z', dentro = b.replace('M', 'L');
  return `<clipPath id="${k}a"><path d="M0 -9${dentro}L${w} -9Z"/></clipPath><clipPath id="${k}b"><path d="M0 ${h + 9}${dentro}L${w} ${h + 9}Z"/></clipPath><g class="fascia"><path d="${area}" fill="var(--pos)" clip-path="url(#${k}a)"/><path d="${area}" fill="var(--neg)" clip-path="url(#${k}b)"/></g>`;
}
function passi(lo, hi) {
  const g = Math.max(hi - lo, Math.abs(hi) * .0015, 1) / 4, b = 10 ** Math.floor(Math.log10(g)), s = [1, 2, 2.5, 5, 10].map((k) => k * b).find((k) => k >= g);
  return { lo: Math.floor(lo / s) * s, hi: Math.ceil(hi / s) * s, s };
}
const quandoPunto = (g) => g === 'inizio' ? 'Inizio' : g === 'adesso' ? 'Adesso' : g === 'apertura' ? 'Apertura' : /^\d\d:/.test(g) ? g : gg(g) + (D(g).getFullYear() === new Date().getFullYear() ? '' : ' ' + D(g).getFullYear());

/** Le viste disponibili per un conto: oggi, dall'inizio, e il passato simulato. */
function viste(x) {
  const t = x.passato?.tutto, anni = t && Math.round((D(t.at(-1)[0]) - D(t[0][0])) / 31557600000), o = x.oggi?.linea ?? [];
  return [o.length > 1 && ['oggi', oggi(x.oggi.giorno) ? 'Oggi' : maius(SETT[D(x.oggi.giorno).getDay()])], x.serie.length > 2 && ['inizio', 'Dall’inizio'], x.passato?.anno && ['anno', '1 anno'], t && ['tutto', `${anni} anni`]].filter(Boolean);
}
function eroe(x, id, nome, sedute) {
  const v = viste(x); if (!v.length) return '';
  const di = (k) => v.some((y) => y[0] === k), scelta = di(archi.get(id)) ? archi.get(id) : sedute >= 5 && di('inizio') ? 'inizio' : di('anno') ? 'anno' : v[0][0];
  const sim = scelta === 'anno' || scelta === 'tutto', dati = scelta === 'oggi' ? x.oggi.linea : scelta === 'inizio' ? x.serie : x.passato[scelta];
  return `${grafico(id, dati, nome, 'S&amp;P 500', sim ? pct : (n) => eur(n, 0), 208, !sim && S.aperta)}
${v.length > 1 ? `<div class="seg" role="group" aria-label="Periodo">${v.map(([k, t]) => `<button data-arco="${k}" data-di="${esc(id)}" aria-pressed="${k === scelta}"><span>${t}</span></button>`).join('')}</div>` : ''}
${sim ? '<p class="small nota">Simulazione: come sarebbe andata con le stesse regole, costi compresi. Il passato non garantisce il futuro.</p>' : ''}`;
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
    const cifre = a.s % 1 ? 1 : 0, scrivi = (n) => c.f === pct ? pct(n, cifre) : num(n, cifre);
    const w = W - Math.max(...tacche.map((n) => scrivi(n).length)) * 7 - 14, X = (i) => i / (v.length - 1) * w, Y = (n) => h - (n - a.lo) / (a.hi - a.lo || 1) * h;
    const A = v.map((x, i) => [X(i), Y(x[1])]), B = v.map((x, i) => [X(i), Y(x[2])]), mez = Math.floor((v.length - 1) / 2), [ux, uy] = A.at(-1);
    el.innerHTML = `<svg width="${W}" height="${h + 26}" class="${anima ? 'anima' : ''}" role="img" aria-label="${c.noi}: ${c.f(v.at(-1)[1])}. ${c.loro}: ${c.f(v.at(-1)[2])}">
${tacche.map((n) => `<path d="M0 ${Y(n).toFixed(1)}H${w}" stroke="var(--grid)"/><text x="${W}" y="${(Y(n) + 4).toFixed(1)}" text-anchor="end">${scrivi(n)}</text>`).join('')}
${fascia(A, B, h)}<path d="${via(B)}" class="loro"/><path d="${via(A)}" class="noi" pathLength="1"/>
${c.vivo ? `<circle class="onda" cx="${ux}" cy="${uy}" r="5"/>` : ''}<circle class="punta" cx="${ux}" cy="${uy}" r="4"/>
<text x="0" y="${h + 22}">${quandoPunto(v[0][0])}</text>${v.length > 6 ? `<text x="${X(mez)}" y="${h + 22}" text-anchor="middle">${quandoPunto(v[mez][0])}</text>` : ''}<text x="${w}" y="${h + 22}" text-anchor="end">${quandoPunto(v.at(-1)[0])}</text>
<g class="hov" visibility="hidden"><path d="M0 0V${h}" stroke="#8a8a86"/><circle r="5" fill="var(--amber)" stroke="#000" stroke-width="2"/></g></svg>`;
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
function mini(v, h = 26, pagato = null) {
  if (!v || v.length < 2) return '';
  const n = pagato ? [...v, pagato] : v, hi = Math.max(...n), k = hi - Math.min(...n) || 1;
  return `<svg class="sc" viewBox="0 0 100 ${h}" preserveAspectRatio="none" height="${h}" aria-hidden="true">${pagato ? `<path d="M0 ${(2 + (hi - pagato) / k * (h - 4)).toFixed(1)}H100" class="loro"/>` : ''}<path d="${via(v.map((x, i) => [i / (v.length - 1) * 100, 2 + (hi - x) / k * (h - 4)]))}" fill="none" stroke="${v.at(-1) >= v[0] ? 'var(--pos)' : 'var(--neg)'}" stroke-width="1.600" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
}

// ---- righe
const due = (a, b, c = '') => `<span class="e"><span class="t1 ${c}">${a}</span><span class="t2">${b}</span></span>`;
const inMano = (x, k) => `<button class="row" data-titolo="${k}">${logo(x.s)}<span class="m"><span class="t1">${esc(x.n)}</span><span class="t2 n">${quante(num(x.q, x.q % 1 ? 2 : 0), 'azione', 'azioni').replace(/^1 azioni/, '1 azione')}, ${eur(x.v, 0)}</span></span><span class="mini">${mini(x.tr)}</span>${due(seur(x.g), pct(x.p), col(x.g))}</button>`;
const finita = (x) => `<div class="row">${logo(x.s)}<span class="m"><span class="t1">${esc(x.n)}</span><span class="t2">${gg(x.al)}, ${esc(x.perche)}</span></span>${due(seur(x.g), pct(x.p), col(x.g))}</div>`;
function portafoglio(v, fondo) {
  const righe = v.map((x) => { mano.push(x); return inMano(x, mano.length - 1); }).join('');
  const sp = fondo > 1 ? `<div class="row">${logo('SPY')}<span class="m"><span class="t1">S&amp;P 500</span><span class="t2">I soldi che nessuno sta usando</span></span>${due(eur(fondo, 0), '', 'soft')}</div>` : '';
  return card(`${h2('In portafoglio', v.length ? eur(v.reduce((s, x) => s + x.v, 0) + fondo, 0) : '')}${righe}${sp}${righe || sp ? '' : vuoto('Ancora niente.')}`, 'rows');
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
<div class="rail" data-rail="${esc(x.id)}" tabindex="0" aria-label="Titoli in classifica">${x.lista.map((t) => `<div class="tile"><span class="th">${logo(t.s, 's')}<span class="t1">${esc(t.n)}</span></span>${mini(t.tr, 40)}<b class="n ${col(t.p, 1)}">${pct(t.p)}</b></div>`).join('')}</div></section>` : '';
}
/** Dove sono i soldi del Base. */
function dove(b) {
  const dentro = base().reduce((s, x) => s + (x.vale ?? 0), 0), titoli = b.titoli.reduce((s, t) => s + t.v, 0);
  const v = [['Titoli comprati', titoli, 'a'], ['Strategie in attesa', dentro - titoli, 'b'], ['S&amp;P 500', b.vale - dentro, 'c']];
  const r = v.filter((x) => x[1] > 1);
  return card(`<h2>Dove sono i soldi</h2><div class="fetta" aria-hidden="true">${r.map(([, n, c]) => `<span class="${c}" style="flex:${n.toFixed(0)}"></span>`).join('')}</div>${r.map(([t, n, c]) => `<div class="kv"><span><i class="sw ${c}"></i>${t}</span><b>${eur(n, 0)} <span class="sub">${num(n / b.vale * 100, 0)}%</span></b></div>`).join('')}`);
}
function bottone(azione, nome, testo, conferma) {
  const k = azione + nome;
  if (!manda) return `<p class="small">Puoi scriverlo al bot: «${azione} ${esc(nome)}».</p>`;
  if (attesa[k] > Date.now()) return '<button class="btn" disabled>Ricevuto, un momento…</button>';
  return `<button class="btn ${sicuro === k ? 'w' : ''}" data-cmd="${esc(azione)}" data-nome="${esc(nome)}">${sicuro === k ? conferma : testo}</button>`;
}
const freccia = (n) => zero(n, 2) ? '' : svg(n < 0 ? 'M6 9l6 6 6-6' : 'M6 15l6-6 6 6', 18, 2.600);
const delta = (n, p, quando) => `<span class="delta ${col(n)}">${freccia(n)}<b>${seur(n)}</b>${p == null ? '' : `<span>${pct(p, 2)}</span>`}</span> <span class="sub">${quando}</span>`;
function testaConto(x, id, titolo) {
  const g = x.vale - x.soldi, v = x.serie, ieri = v.length > 2 && v.at(-1)[0] === 'adesso' ? v.at(-2)[1] : null;
  return `<div class="top eroe"><h1 class="q">${titolo}</h1>${grande(id, x.vale)}<p class="n">${ieri == null ? delta(g, g / x.soldi * 100, 'oggi, primo giorno') : `${delta(x.vale - ieri, (x.vale / ieri - 1) * 100, 'oggi')}</p><p class="n small">${seur(g)} dall’inizio`}</p></div>`;
}

// ---- schermate
const vista = {
  base() {
    const b = S.base, cerca = base().find((x) => x.partita && pausa(x));
    return `${b.partito ? testaConto(b, 'base', 'Valore del Base') : `<div class="top eroe"><h1 class="q">Valore del Base</h1>${grande('base', b.vale)}<p class="sub">Soldi finti, pronti a partire</p></div>`}
<section class="scena">${eroe(b, 'base', 'Base', b.serie.length - 2)}</section>
${b.stop_base ? card(`<h2>Il Base è fermo</h2><p class="txt">Ha perso il 20% dal suo massimo. Non compra più finché non decidi tu.</p>${bottone('riparti', 'Base', 'Riparti', 'Sì, riparti')}`) : ''}
${base().filter((x) => !x.partita).map((x) => card(x.stato === 'fermata' ? `<p class="txt">Hai bloccato «${esc(x.nome)}»: non entra nel Base.</p>${bottone('sblocca', x.nome, 'Falla entrare', 'Sì, falla entrare')}` : `<p class="txt">«${esc(x.nome)}» ha superato l’esame. ${maius(giorno(x.dal))} entra nel Base con ${eur(b.vale * .2, 0)}.</p>${bottone('blocca', x.nome, 'Blocca l’ingresso', 'Sì, bloccala')}`)).join('')}
${card(`${h2('Strategie al lavoro')}${base().map((x) => riga(x.nome, x.id, x.genere, stato(x), guad(x))).join('') || vuoto('Nessuna ancora.')}`, 'rows')}
${cerca ? semaforo() + pronti(cerca) : ''}
${b.partito ? (b.titoli.length ? portafoglio(b.titoli, b.fondo) : '') + dove(b) : ''}${operazioni(b)}
${S.scalable || S.scalable_bot ? card(`<h2>Prezzi di Scalable</h2><p class="txt soft">${S.scalable && D(S.scalable) > new Date() ? `Accesso valido fino a ${giorno(S.scalable)}, ore ${ore(S.scalable)}.` : 'L’accesso è scaduto: va rinnovato.'}</p>${/^\w{5,32}$/.test(S.scalable_bot ?? '') ? `<a class="btn" data-tg href="https://t.me/${S.scalable_bot}?start=rinnova">Rinnova l’accesso</a>` : ''}`) : ''}
<p class="small fondo">Soldi finti, prezzi veri.</p>`;
  },
  lab() {
    const nel = base().map((x) => x.nome), v = [...S.lab].sort((a, b) => resa(b) - resaMercato(b) - resa(a) + resaMercato(a));
    return `${top(`${['', 'Una strategia', 'Due strategie', 'Tre strategie', 'Quattro strategie', 'Cinque strategie', 'Sei strategie'][v.length] ?? v.length + ' strategie'} in gara`, 'Ognuna ha 10.000 € finti suoi. Chi va meglio entra nel Base.')}
${v.map((x) => {
    const p = resa(x), vivo = x.sedute >= 5 ? x.serie : null, linea = vivo ?? x.passato?.anno ?? (x.oggi?.linea.length > 5 ? x.oggi.linea : null), f = linea?.at(-1);
    return `<button class="lab" data-go="${esc(x.id)}"><span class="lt"><span>${esc(x.nome)}</span>${nel.includes(x.nome) ? '<span class="tag">Nel Base</span>' : ''}${x.genere === 'AI' ? tag('AI') : ''}</span>
${scintilla(linea, 64)}
<span class="lp"><span><b class="n ${col(p, 1)}">${x.partita ? pct(p) : '–'}</b><span class="small">${x.partita ? `dal vivo, mercato ${pct(resaMercato(x))}` : stato(x)}</span></span>${!vivo && x.passato?.anno ? `<span class="dx"><b class="n soft">${pct(f[1])}</b><span class="small">1 anno simulato, mercato ${pct(f[2])}</span></span>` : ''}</span>
<span class="lf">${loghi(x.titoli.map((t) => t.s))}<span class="small">${stato(x)}</span>${chev}</span></button>`; }).join('')}`;
  },
  squadra() {
    const u = S.giri.find((x) => x.e === 'fatto');
    const ai = S.consiglieri.map((c) => riga(c.nome, 'cons:' + c.nome, 'AI', c.finiti ? `${c.finiti} consigli su 20 valutati` : 'Aspetta il primo acquisto da giudicare', c.finiti ? due(pct(c.effetto), '', col(c.effetto, 1)) : '', 'cons'));
    const str = (x) => riga(x.nome, x.id, x.genere, stato(x), guad(x), x.genere === 'AI' ? 'capo' : 'base');
    return `${top('La squadra', 'In giallo chi usa l’AI. Gli altri seguono regole fisse.')}
${card(`${h2('Comandano e controllano')}${riga('Capo', 'capo', 'AI', u ? `${u.m.length ? quante(u.m.length, 'mossa', 'mosse') : 'Nessuna mossa'} nell’ultimo giro, ${oggi(u.q) ? 'oggi alle ' + ore(u.q) : gg(u.q)}` : 'Legge le notizie e decide', '', 'capo')}${riga('Guardiano', 'guardiano', 'Regole', 'Controlla stop e limiti ogni 10 minuti', '', 'guardiano')}${riga('Officina', 'officina', 'Regole', 'Esamina le idee nuove, la domenica', '', 'officina')}`, 'rows')}
${card(`${h2('Comprano nel Base')}${base().map(str).join('') || vuoto('Nessuna ancora.')}`, 'rows')}
${card(`${h2('In prova nel Lab')}${S.lab.filter((x) => !S.consiglieri.some((c) => c.conto === x.id)).map(str).join('')}${ai.join('')}`, 'rows')}`;
  },
  diario() {
    const p = S.previsioni, t = { mattina: 'Mattina', piano: 'Prima della Borsa', chiusura: 'Sera', sveglia: 'Sveglia', domenica: 'Domenica' };
    const fatti = S.giri.filter((x) => oggi(x.q) && x.e === 'fatto'), mosse = fatti.reduce((s, x) => s + x.m.length, 0);
    return `${top(fatti.length ? (mosse ? `Oggi l’AI ha fatto ${quante(mosse, 'mossa', 'mosse')}` : 'Oggi nessuna mossa') : 'Il diario', S.quota == null ? '' : `Quota Claude usata questa settimana: ${num(S.quota, 0)}%.`)}
${S.giri.map((x) => card(`<div class="h"><h2>${t[x.t] ?? esc(x.t)}</h2><span class="n">${oggi(x.q) ? 'Oggi, ' + ore(x.q) : gg(x.q)}</span></div>${x.s?.length ? `<div class="mosse">${x.s.map(([a, s, n]) => `<span>${logo(s, 's')}<span><span class="small">${esc(maius(a))}</span>${esc(n)}</span></span>`).join('')}</div>` : ''}<p class="txt soft">${esc(x.x)}</p>`)).join('') || card(vuoto('Il primo giro deve ancora partire.'))}
${card(h2('Previsioni', p.totali ? `${quante(p.giuste, 'giusta', 'giuste')} su ${p.totali}` : '') + (p.totali ? `<span class="bar"><span style="width:${p.giuste / p.totali * 100}%;background:var(--pos)"></span><span style="flex:1;background:var(--neg)"></span></span>` : '')
 + p.aperte.map((x) => `<div class="row">${logo(x.s)}<span class="m"><span class="t1">${esc(x.n)}</span><span class="t2">${pct(x.atteso)} sul mercato entro il ${gg(x.scade)}, sicuro al ${num(x.sic, 0)}%</span></span>${x.finora == null ? '' : due(pct(x.finora), 'finora', col(x.finora, 1))}</div>`).join('')
 + p.votate.map((x) => `<div class="row">${logo(x.s)}<span class="m"><span class="t1">${esc(x.n)}</span><span class="t2">Prevista ${pct(x.atteso)}, fatta ${pct(x.fatto)}</span></span><b class="${x.ok ? 'pos' : 'neg'}" style="font-size:14px">${x.ok ? 'Giusta' : 'Sbagliata'}</b></div>`).join('') + (p.aperte.length + p.votate.length ? '' : vuoto('Ogni acquisto dell’AI avrà qui la sua previsione, e poi il voto.')))}
${card(h2('Cosa ha imparato') + S.lezioni.map((l) => `<div><p style="line-height:22px">${esc(l.t)}</p><p class="t2">${esc(maius(l.x))}</p></div>`).join(''))}`;
  },
};

const testa = (n, k, cosa) => `<div class="top"><button class="back" data-go="">${svg('M15 5l-7 7 7 7', 18, 2.4)}Indietro</button><h1>${esc(n)}</h1><p>${esc(cosa)}</p></div>`;
const come = (x) => x.come.perche ? card(h2('Come ragiona', x.genere === 'AI' ? tag('AI') : '') + [['Compra quando', x.come.compra === x.come.vende ? '' : x.come.compra], ['Vende quando', x.come.compra === x.come.vende ? '' : x.come.vende], ['Perché dovrebbe funzionare', x.come.perche]].filter((y) => y[1]).map(([a, b]) => `<div><p class="small">${a}</p><p class="txt">${esc(maius(b))}</p></div>`).join('')) : '';
function esame(x) {
  const e = x.esame;
  if (e?.voto != null) return card(`${h2('Esame sul passato', { BASE: 'Superato', LAB: 'Buono per il Lab' }[e.verdetto] ?? 'Da rivedere')}
<div class="voto"><span class="n">${num(e.voto, 0)}</span><span>su 100<br>batte ${num(e.voto, 0)} strategie inutili su 100</span></div><span class="bar"><span style="width:${e.voto}%;background:var(--amber)"></span><span style="flex:1;background:var(--up)"></span></span>
${kv('In più del mercato, all’anno', pct(e.tutto), col(e.tutto))}${kv('In più, nell’ultimo anno', pct(e.ultimo_anno), col(e.ultimo_anno))}${kv('Anni buoni', `${e.anni_buoni} su ${e.anni_tot}`)}${kv('Calo peggiore', '−' + num(e.calo, 0) + '%')}`);
  if (x.genere === 'AI') return card(h2('Prova dal vivo') + kv('Sedute', x.sedute < 20 ? `${x.sedute} su 20` : x.sedute) + kv('Operazioni chiuse', x.quante_chiuse < 15 ? `${x.quante_chiuse} su 15` : x.quante_chiuse) + '<p class="small">Un’AI ricorda già il passato, quindi per lei contano solo le giornate nuove.</p>');
  return '';
}
function strategia(x) {
  return `${testa(x.nome, x.genere, x.cosa)}
${x.partita ? testaConto(x, x.id, 'Vale adesso').replaceAll('h1', 'h2') : `<div class="top"><p>${stato(x)}.</p></div>`}
<section class="scena">${eroe(x, x.id, 'Strategia', x.sedute)}</section>
${x.domani.length ? card(`<h2>Alla prossima apertura</h2><p class="txt">${esc(maius(x.domani.map(([z, n]) => `${z} ${n}`).join(', ')))}.</p>`) : ''}
${x.titoli.length ? portafoglio(x.titoli, x.fondo) : ''}
${x.vuole_salita && x.stato === 'attiva' ? semaforo() : ''}${pronti(x)}
${x.note.length ? card(h2('Cosa ha deciso') + x.note.map(([q, t]) => `<div class="giro"><span class="n">${gg(q)}</span><span class="txt">${esc(t)}</span></div>`).join('')) : ''}
${esame(x)}
${x.sedute ? card(stats([['Calo massimo', giu(x.calo)], ['Chiuse bene', x.quante_chiuse ? `${x.bene} su ${x.quante_chiuse}` : '–'], ['Sedute', x.sedute]])) : ''}
${x.partita && !x.titoli.length ? portafoglio([], x.fondo) : ''}${operazioni(x)}
${come(x)}${x.gruppo === 'base' && x.partita && x.stato === 'attiva' ? card(`<p class="txt">Vuoi toglierla dal Base? Vende tutto e i soldi vanno sull’S&amp;P 500.</p>${bottone('blocca', x.nome, 'Spegni', 'Sì, spegnila')}`) : ''}`;
}
const atto = (g, t, r = '') => `<div class="giro"><span class="n">${gg(g)}</span><span style="display:flex;gap:12px"><span class="txt" style="flex:1">${t}</span>${r}</span></div>`;
const pagine = {
  capo() {
    const c = S.capo, f = S.giri.filter((x) => x.e === 'fatto'), mio = S.lab.find((x) => x.nome === 'Le scelte del Capo');
    return `${testa('Capo', 'AI', 'Legge le notizie, decide cosa fare e vota le sue previsioni. Nel Base può solo chiudere: per comprare di testa sua ha il suo portafoglio nel Lab.')}
${mio ? card(`${h2('Il suo portafoglio')}${riga(mio.nome, mio.id, 'AI', stato(mio), guad(mio))}`, 'rows') : ''}
${card(h2('Le sue chiusure nel Base', c.quanti ? pct(c.effetto) : '') + (c.interventi.map((x) => atto(x.giorno, `Ha chiuso ${esc(x.n)}`, `<b class="n ${col(x.valore)}">${pct(x.valore)}</b>`)).join('') || vuoto('Nessuna, per ora. Qui vedrai quanto hanno fatto risparmiare: se dopo 20 hanno fatto perdere, perde il permesso.')))}
${card(h2('Previsioni') + kv('Giuste', S.previsioni.totali ? `${S.previsioni.giuste} su ${S.previsioni.totali}` : '–') + kv('Ancora aperte', S.previsioni.aperte.length))}
${card(h2('Ultimi giri') + (f.slice(0, 5).map((x) => atto(x.q, x.m.length ? esc(maius(x.m.join(', '))) : 'Nessuna mossa')).join('') || vuoto('Il primo giro deve ancora partire.')))}`;
  },
  guardiano: () => `${testa('Guardiano', 'Regole', 'Fa scattare stop e limiti da solo. Nessuno lo può spegnere, nemmeno il Capo.')}
${card(h2('I suoi limiti') + [['Massimo su un titolo', '15%'], ['Massimo su un settore', '35%'], ['Avviso, se il Base perde', '10%'], ['Si ferma, se il Base perde', '20%']].map(([a, b]) => kv(a, b)).join(''))}
${card(h2('Ultimi interventi') + (S.guardiano.map((x) => atto(x.giorno, `${esc(maius(x.cosa))}<span class="small" style="display:block">${esc(x.chi)}</span>`)).join('') || vuoto('Nessuno, per ora.')))}`,
  officina: () => `${testa('Officina', 'Regole', 'Prova ogni idea nuova su dieci anni di Borsa e contro mille strategie inutili. Passa solo chi le batte quasi tutte.')}
${card(h2('Ultime idee provate') + S.idee.map((x) => atto(x.giorno, esc(x.nome), `<b class="${x.esito === 'BASE' || x.esito === 'LAB' ? 'pos' : 'sub'}" style="font-size:14px;line-height:23px">${{ BASE: 'Passa', LAB: 'Va in Lab', BARA: 'Barava' }[x.esito] ?? 'Scartata'}</b>`)).join(''))}`,
  cons(nome) {
    const c = S.consiglieri.find((x) => x.nome === nome);
    if (!c) return vista.squadra();
    const a = tutte().find((x) => x.id === c.conto), b = tutte().find((x) => x.id === c.gemello), v = a && b ? a.serie.map((p, i) => [p[0], p[1], b.serie[i]?.[1] ?? p[1]]) : [];
    return `${testa(c.nome, 'AI', 'Dà consigli prima di un acquisto. Non ha soldi suoi: si confrontano due portafogli uguali, uno lo ascolta e uno no.')}
${card(`<h2>Con e senza di lui</h2>${v.length > 2 ? grafico('cons', v, 'Ascoltandolo', 'Senza', (n) => eur(n, 0)) : vuoto('Le due linee si separano al primo consiglio che cambia un acquisto.')}`)}
${card(h2('La prova') + kv('Consigli valutati', `${c.finiti} su 20`) + kv('Effetto dei suoi no', c.finiti ? pct(c.effetto) : '–', c.finiti ? col(c.effetto) : '') + `<div><p class="small">La sua domanda</p><p class="txt">${esc(maius(c.domanda))}</p></div>`)}
${card(h2('Ultimi consigli') + (c.consigli.map((x) => atto(x.giorno, `<b>${esc(x.n)}: ${x.parere === 'si' ? 'sì' : 'no'}.</b> ${esc(x.perche)}`, x.valore == null || x.parere === 'si' ? '' : `<b class="n ${col(x.valore)}">${pct(x.valore)}</b>`)).join('') || vuoto('Nessuno ancora: parla quando la strategia sta per comprare.')))}`;
  },
};

function apri(x) {
  const lo = x.stop, d = $('#sheet'), max = lo && Math.max(x.ora, x.usd) * 1.06, k = (n) => Math.max(0, Math.min(100, (n - lo) / (max - lo) * 100)).toFixed(1);
  d.innerHTML = `<div><span class="presa" aria-hidden="true"></span><div style="display:flex;align-items:center;gap:12px">${logo(x.s, 'l')}<span style="flex:1;min-width:0"><h2 id="sheet-t" style="font-size:20px;line-height:26px">${esc(x.n)}</h2><span class="small">${esc(x.di)}, dal ${gg(x.dal)}</span></span><span class="n" style="text-align:right"><b class="${col(x.g)}" style="font-size:18px">${seur(x.g)}</b><br><span class="small">${pct(x.p)}</span></span></div>
${x.tr?.length > 1 ? `<div>${mini(x.tr, 96, x.usd)}<p class="legend small" style="margin-top:8px"><span>Ultimi 3 mesi</span><span><i class="k"></i>Prezzo pagato</span></p></div>` : ''}
<p class="txt">${esc(x.perche)}</p>
${kv('Prezzo pagato', num(x.usd) + ' $')}${kv('Prezzo adesso', num(x.ora) + ' $')}
${lo ? `<div class="range" role="img" aria-label="Si vende da sola a ${num(lo)} dollari"><i></i><s style="left:${k(x.usd)}%"></s><u style="left:${k(x.ora)}%"></u><span style="left:0">Si vende da sola a ${num(lo)} $</span></div>` : ''}
${x.prev ? `<p class="soft" style="font-size:15px;line-height:22px">${esc(x.prev)}</p>` : ''}<button class="btn" data-chiudi>Chiudi la scheda</button></div>`;
  d.showModal();
}

// ---- insieme
function mostra(nuova) {
  if (!S) return;
  const x = page && tutte().find((y) => y.id === page), [k, a] = (page ?? '').split(/:(.*)/s), y = scrollY, m = $('#view');
  const rotaie = [...document.querySelectorAll('[data-rail]')].map((r) => [r.dataset.rail, r.scrollLeft]);
  serie.clear(); mano = [];
  m.innerHTML = x ? strategia(x) : page && pagine[k] ? pagine[k](a) : vista[tab]();
  $('#tabs').innerHTML = Object.keys(vista).map((t) => `<button data-tab="${t}" ${t === tab ? 'aria-current="page"' : ''}>${svg(P[t])}${maius(t)}</button>`).join('');
  if (nuova) { m.classList.remove('entra'); void m.offsetWidth; m.classList.add('entra'); } else for (const [id, s] of rotaie) { const r = document.querySelector(`[data-rail="${CSS.escape(id)}"]`); if (r) r.scrollLeft = s; }
  disegna(nuova); scorri(); scrollTo(0, nuova ? 0 : y); quando();
  tg?.BackButton?.[page ? 'show' : 'hide']?.();
}
function quando() {
  if (!S) return;
  const min = Math.round((Date.now() / 1000 - S.relay_at) / 60), o = $('#ora'), fermo = min >= 5 && !S.cache;
  o.className = S.aperta && !fermo && !S.cache ? 'viva' : '';
  o.innerHTML = S.cache ? 'Aggiorno…' : fermo ? `Fermo da ${min < 90 ? min + ' minuti' : Math.round(min / 60) + ' ore'}` : `${S.aperta ? 'Borsa aperta' : 'Borsa chiusa'}${S.spy_oggi == null ? '' : ` <b class="n ${col(S.spy_oggi, 1)}">${pct(S.spy_oggi)}</b>`}`;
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
  else if ('arco' in d) { tocco(); archi.set(d.di, d.arco); mostra(); disegna(true); }
  else if ('titolo' in d) { tocco(true); apri(mano[+d.titolo]); }
  else if ('chiudi' in d) $('#sheet').close();
  else if ('cmd' in d) {
    const k = d.cmd + d.nome;
    if (sicuro !== k) { sicuro = k; return mostra(); }
    sicuro = null; attesa[k] = Date.now() + 60000; mostra();
    try { await manda(d.cmd, d.nome); } catch { delete attesa[k]; mostra(); (tg?.showAlert ? tg.showAlert.bind(tg) : alert)('Non è partito. Chiudi e riapri l’app dal bot, poi riprova.'); }
  }
});
document.addEventListener('error', (e) => { const s = e.target.closest?.('.logo'); if (s) s.textContent = s.dataset.s; }, true);
let larghezza = innerWidth; addEventListener('resize', () => { if (innerWidth !== larghezza) { larghezza = innerWidth; disegna(); } });
try { tg?.ready(); tg?.expand(); tg?.setHeaderColor?.('#000000'); tg?.setBackgroundColor?.('#000000'); tg?.BackButton?.onClick(() => { page = null; mostra(true); }); } catch {}
if (tg?.isVersionAtLeast?.('7.10')) try { tg.disableVerticalSwipes(); tg.setBottomBarColor('#0a0a0a'); } catch {}  // scorrere un grafico non deve chiudere l'app
setInterval(quando, 30000);
window.Desk = {
  ricevi(s, cache = false) {
    const primo = !S, f = JSON.stringify({ ...s, relay_at: 0 }); S = { ...s, cache };
    if (f === impronta || $('#sheet').open || sicuro !== null) { quando(); return; }  // niente di nuovo, o l'utente sta guardando una scheda
    impronta = f; mostra(primo);
  },
  comandi(f) { const c = !manda !== !f; manda = f; if (c && S && !$('#sheet').open) mostra(); },
  avviso(t) { if (!S && $('#attesa')) $('#attesa').textContent = t; },
};
})();
