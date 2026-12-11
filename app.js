(() => {
'use strict';
const $ = (q) => document.querySelector(q), tg = window.Telegram?.WebApp;
let S = null, tab = 'base', page = null, span = 0, manda = null, sicuro = null, mano = [];
const serie = new Map(), attesa = {};

// ---- testo e numeri
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n, d = 2) => Math.abs(n).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const zero = (n, d) => Number(Math.abs(n).toFixed(d)) === 0;
const eur = (n, d = 2) => (n < 0 && !zero(n, d) ? '−' : '') + num(n, d) + ' €';
const seur = (n, d = 2) => (zero(n, d) ? '' : n < 0 ? '−' : '+') + num(n, d) + ' €';
const pct = (n, d = 1) => (zero(n, d) ? '' : n < 0 ? '−' : '+') + num(n, d) + '%';
const col = (n) => (n == null || Math.abs(n) < .005 ? 'sub' : n < 0 ? 'neg' : 'pos');
const giu = (n) => (n < -.05 ? '−' : '') + num(n, 1) + '%';
const MESI = 'gen feb mar apr mag giu lug ago set ott nov dic'.split(' '), MESI2 = 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' ');
const SETT = 'domenica lunedì martedì mercoledì giovedì venerdì sabato'.split(' ');
const D = (g) => new Date(g.length > 10 ? g : g + 'T12:00:00');
const gg = (g) => g === 'inizio' ? 'Inizio' : g === 'adesso' ? 'Adesso' : `${D(g).getDate()} ${MESI[D(g).getMonth()]}`;
const giorno = (g) => `${SETT[D(g).getDay()]} ${D(g).getDate()} ${MESI2[D(g).getMonth()]}`;
const ore = (q) => D(q).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });
const oggi = (q) => D(q).toDateString() === new Date().toDateString();
const maius = (t) => t ? t[0].toUpperCase() + t.slice(1) : '';

// ---- pezzi
const P = { base: 'M3 17l5-6 4 3 8-9M15 5h5v5', lab: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8', squadra: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5c2 .8 3.2 2.7 3.5 5.500', diario: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6' };
const svg = (d, s = 24, w = 1.8) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const chev = `<span class="sub" style="flex:none;display:flex">${svg('M9 5l7 7-7 7', 18, 2.4)}</span>`;
const card = (x, c = '') => `<section class="card ${c}">${x}</section>`;
const h2 = (t, r = '') => `<div class="h"><h2>${t}</h2><span class="n">${r}</span></div>`;
const tag = (k) => `<span class="tag ${k === 'AI' ? 'ai' : ''}">${k}</span>`;
const kv = (l, r, c = '') => `<div class="kv"><span>${l}</span><b class="${c}">${r}</b></div>`;
const SCURI = new Set('AMZN ANET APP BA CAT CEG DIS HIMS IBM MRVL NKE RGTI UBER V'.split(' '));  // loghi bianchi: vogliono il fondo scuro
const logo = (s, l = '') => `<span class="logo ${l} ${SCURI.has(s) ? 'd' : ''}" data-s="${esc(s)}"><img src="logos/${esc(s)}.png" alt=""></span>`;
const top = (t, p = '') => `<div class="top"><h1>${t}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
const stats = (a) => `<div class="stats">${a.map(([l, v]) => `<span>${l}<b>${v}</b></span>`).join('')}</div>`;
const vuoto = (t) => `<p class="vuoto">${t}</p>`;
const fine = (x) => x.serie.at(-1), avanti = (x) => fine(x)[1] - fine(x)[2];
const base = () => S.base.strategie, tutte = () => [...S.base.strategie, ...S.lab];
const pausa = (x) => x.vuole_salita && !S.mercato_sale;
const contro = (x) => { const a = avanti(x); return `<h2>${a < 0 ? 'Indietro' : 'Avanti'} di ${eur(Math.abs(a))} ${a < 0 ? 'rispetto al' : 'sul'} mercato</h2>`; };

function stato(x) {
  if (x.stato === 'spenta') return 'Spenta: ha perso troppo rispetto al mercato';
  if (x.stato === 'fermata') return 'Spenta';
  if (x.stato === 'guasta') return 'Spenta: la regola è stata modificata';
  if (!x.partita) return `Parte ${giorno(x.dal)}`;
  if (pausa(x)) return 'In pausa: non compra quando il mercato scende';
  return `${x.sedute} ${x.sedute === 1 ? 'seduta' : 'sedute'}, ${x.quante_chiuse} ${x.quante_chiuse === 1 ? 'operazione chiusa' : 'operazioni chiuse'}`;
}

// ---- grafici: il disegno avviene dopo, quando si conosce la larghezza
function grafico(id, v, noi, loro, h = 160) {
  if (v.length < 2) return vuoto('La linea parte dopo la prima seduta di Borsa.');
  serie.set(id, { v, noi, loro, h });
  return `<div class="legend" data-legend="${esc(id)}"></div><div class="chart" data-chart="${esc(id)}" style="height:${h + 26}px"></div>`;
}
const legenda = ({ noi, loro }) => `<span><i></i>${noi}</span><span><i class="k"></i>${loro}</span>`;
function passi(lo, hi) {
  const g = Math.max(hi - lo, Math.abs(hi) * .002, 1) / 4, b = 10 ** Math.floor(Math.log10(g)), s = [1, 2, 5, 10].map((k) => k * b).find((k) => k >= g);
  return { lo: Math.floor(lo / s) * s, hi: Math.ceil(hi / s) * s, s };
}
function disegna() {
  document.querySelectorAll('[data-chart]').forEach((el) => {
    const c = serie.get(el.dataset.chart), leg = document.querySelector(`[data-legend="${CSS.escape(el.dataset.chart)}"]`);
    leg.innerHTML = legenda(c);
    const W = el.clientWidth, w = W - 52, { v, h } = c, tutti = v.flatMap((x) => [x[1], x[2]]), a = passi(Math.min(...tutti), Math.max(...tutti));
    const X = (i) => i / (v.length - 1) * w, Y = (n) => h - (n - a.lo) / (a.hi - a.lo || 1) * h;
    const linea = (k) => v.map((x, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(x[k]).toFixed(1)}`).join('');
    const tacche = []; for (let n = a.lo; n <= a.hi + a.s / 2; n += a.s) tacche.push(n);
    const mez = Math.floor((v.length - 1) / 2);
    el.innerHTML = `<svg width="${W}" height="${h + 26}" role="img" aria-label="${c.noi}: ${eur(v.at(-1)[1], 0)}. ${c.loro}: ${eur(v.at(-1)[2], 0)}">
${tacche.map((n) => `<path d="M0 ${Y(n)}H${w}" stroke="${Math.abs(n - v[0][1]) < 1e-6 ? '#555' : 'var(--grid)'}"/><text x="${W}" y="${Y(n) + 4}" text-anchor="end">${n.toLocaleString('de-DE', { maximumFractionDigits: a.s < 1 ? 1 : 0 })}</text>`).join('')}
<path d="${linea(2)}" fill="none" stroke="var(--mk)" stroke-width="1.5" stroke-dasharray="4 3" stroke-linejoin="round"/><path d="${linea(1)}" fill="none" stroke="var(--amber)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
<text x="0" y="${h + 22}">${gg(v[0][0])}</text>${v.length > 6 ? `<text x="${X(mez)}" y="${h + 22}" text-anchor="middle">${gg(v[mez][0])}</text>` : ''}<text x="${w}" y="${h + 22}" text-anchor="end">${gg(v.at(-1)[0])}</text>
<g class="hov" visibility="hidden"><path d="M0 0V${h}" stroke="#777"/><circle r="4" fill="var(--amber)"/></g></svg>`;
    const g = el.querySelector('.hov'), via = () => { g.setAttribute('visibility', 'hidden'); leg.innerHTML = legenda(c); };
    const muovi = (e) => {
      const i = Math.max(0, Math.min(v.length - 1, Math.round((e.clientX - el.getBoundingClientRect().left) / w * (v.length - 1)))), x = v[i];
      g.setAttribute('visibility', 'visible'); g.setAttribute('transform', `translate(${X(i)} 0)`); g.querySelector('circle').setAttribute('cy', Y(x[1]));
      leg.innerHTML = `<span><b>${gg(x[0])}</b></span><span><i></i>${eur(x[1], 0)}</span><span><i class="k"></i>${eur(x[2], 0)}</span>`;
    };
    el.onpointermove = muovi; el.onpointerdown = muovi; el.onpointerleave = el.onpointerup = el.onpointercancel = via;
  });
}
function scintilla(v, w = 190, h = 46) {
  const riga = (y) => `<path d="M0 ${y}H${w}" stroke="#6a6a66" stroke-dasharray="3 3"/>`;
  if (v.length < 2) return `<svg width="${w}" height="${h}" aria-hidden="true">${riga(h / 2)}</svg>`;
  const n = v.map((x) => x[1]), hi = Math.max(...n), k = hi - Math.min(...n) || 1, y = (q) => 2 + (hi - q) / k * (h - 4);
  return `<svg width="${w}" height="${h}" aria-hidden="true" fill="none">${riga(y(n[0]))}<path d="${n.map((q, i) => `${i ? 'L' : 'M'}${(i / (n.length - 1) * w).toFixed(1)} ${y(q).toFixed(1)}`).join('')}" stroke="var(--amber)" stroke-width="2" stroke-linejoin="round"/></svg>`;
}

// ---- righe
const due = (a, b, c = '') => `<span class="e"><span class="t1 ${c}">${a}</span><span class="t2">${b}</span></span>`;
const inMano = (x, k) => `<button class="row" data-titolo="${k}">${logo(x.s)}<span class="m"><span class="t1">${esc(x.n)}</span><span class="t2 n">${num(x.q, x.q % 1 ? 2 : 0)} ${x.q === 1 ? 'azione' : 'azioni'}, ${eur(x.v, 0)}</span></span>${due(seur(x.g), pct(x.p), col(x.g))}</button>`;
const finita = (x) => `<div class="row">${logo(x.s)}<span class="m"><span class="t1">${esc(x.n)}</span><span class="t2">${gg(x.al)}, ${esc(x.perche)}</span></span>${due(seur(x.g), pct(x.p), col(x.g))}</div>`;
function portafoglio(v, fondo) {
  const righe = v.map((x) => { mano.push(x); return inMano(x, mano.length - 1); }).join('');
  const sp = fondo > 1 ? `<div class="row">${logo('SPY')}<span class="m"><span class="t1">S&amp;P 500</span><span class="t2">I soldi che nessuno sta usando</span></span>${due(eur(fondo, 0), '', 'soft')}</div>` : '';
  return card(`${h2('In portafoglio', v.length ? eur(v.reduce((s, x) => s + x.v, 0) + fondo, 0) : '')}${righe}${sp}${righe || sp ? '' : vuoto('Ancora niente.')}`, 'rows');
}
const operazioni = (x) => x.quante_chiuse ? card(`${h2('Operazioni chiuse', seur(x.incassato))}${x.chiuse.map(finita).join('')}`, 'rows') : '';
const riga = (x, go, k, sotto, dx = '') => `<button class="row" data-go="${esc(go)}"><span class="m"><span class="t1 name">${esc(x)}${tag(k)}</span><span class="t2">${sotto}</span></span>${dx}${chev}</button>`;
const guad = (x) => x.partita ? due(seur(x.vale - x.soldi, 0), '', col(x.vale - x.soldi)) : '';

function bottone(azione, nome, testo, conferma) {
  const k = azione + nome;
  if (!manda) return `<p class="small">Puoi scriverlo al bot: «${azione} ${esc(nome)}».</p>`;
  if (attesa[k] > Date.now()) return '<button class="btn" disabled>Ricevuto, un momento…</button>';
  return `<button class="btn ${sicuro === k ? 'w' : ''}" data-cmd="${esc(azione)}" data-nome="${esc(nome)}">${sicuro === k ? conferma : testo}</button>`;
}

// ---- schermate
const vista = {
  base() {
    const b = S.base, v = b.serie, n = span === 1 ? v.slice(-22) : span === 2 ? v.slice(-6) : v;
    const g = b.vale - b.soldi, ieri = v.at(-1)[0] === 'adesso' ? b.vale - v.at(-2)[1] : null;
    const taglio = n === v ? n : n.map((x) => [x[0], x[1], x[2] * n[0][1] / n[0][2]]);
    return `<div class="top"><h1 class="q">Valore del Base</h1><p class="big">${eur(b.vale)}</p><p class="n">${b.partito ? `<b class="${col(g)}">${seur(g)}</b> dall’inizio${ieri == null ? '' : `, <b class="${col(ieri)}">${seur(ieri)}</b> oggi`}` : 'Soldi finti, pronti a partire'}</p></div>
${b.stop_base ? card(`<h2>Il Base è fermo</h2><p class="txt">Ha perso il 20% dal suo massimo. Non compra più finché non decidi tu.</p>${bottone('riparti', 'Base', 'Riparti', 'Sì, riparti')}`) : ''}
${base().filter((x) => !x.partita).map((x) => card(x.stato === 'fermata' ? `<p class="txt">Hai bloccato «${esc(x.nome)}»: non entra nel Base.</p>${bottone('sblocca', x.nome, 'Falla entrare', 'Sì, falla entrare')}` : `<p class="txt">«${esc(x.nome)}» ha superato l’esame. ${maius(giorno(x.dal))} entra nel Base con ${eur(b.vale * .2, 0)}.</p>${bottone('blocca', x.nome, 'Blocca l’ingresso', 'Sì, bloccala')}`)).join('')}
${card(`${b.partito ? contro(b) : '<h2>Contro il mercato</h2>'}${grafico('base', taglio, 'Base', 'S&amp;P 500, stessi soldi')}
${v.length > 7 ? `<div class="seg">${['Dall’inizio', 'Mese', 'Settimana'].map((t, i) => `<button data-span="${i}" aria-pressed="${span === i}"><span>${t}</span></button>`).join('')}</div>` : ''}
${b.partito ? stats([['Calo massimo', giu(b.calo)], ['Chiuse bene', b.quante_chiuse ? `${b.bene} su ${b.quante_chiuse}` : '–'], ['Sull’S&amp;P 500', eur(b.fondo, 0)]]) : ''}`)}
${card(`${h2('Strategie al lavoro')}${base().map((x) => riga(x.nome, x.id, x.genere, stato(x), guad(x))).join('') || vuoto('Nessuna ancora.')}`, 'rows')}
${b.partito ? portafoglio(b.titoli, b.fondo) : ''}${operazioni(b)}
${S.scalable || S.scalable_bot ? card(`<h2>Prezzi di Scalable</h2>${vuoto(S.scalable && D(S.scalable) > new Date() ? `Accesso valido fino a ${giorno(S.scalable)}, ore ${ore(S.scalable)}.` : 'L’accesso è scaduto: va rinnovato.')}${/^\w{5,32}$/.test(S.scalable_bot ?? '') ? `<a class="btn" data-tg href="https://t.me/${S.scalable_bot}?start=rinnova">Rinnova l’accesso</a>` : ''}`) : ''}`;
  },
  lab() {
    const nel = base().map((x) => x.nome);
    return `${top(`${['', 'Una strategia', 'Due strategie', 'Tre strategie', 'Quattro strategie', 'Cinque strategie', 'Sei strategie'][S.lab.length] ?? S.lab.length + ' strategie'} in prova`, 'Ognuna ha 10.000 € finti suoi. Toccale per i dettagli.')}
${S.lab.map((x) => { const p = x.partita ? (x.vale / x.soldi - 1) * 100 : 0; return `<button class="lab" data-go="${esc(x.id)}"><span style="width:100%;display:flex;align-items:center;gap:8px"><span style="flex:1;min-width:0;font-size:17px;line-height:24px;font-weight:600">${esc(x.nome)}</span>${nel.includes(x.nome) ? '<span class="tag">Nel Base</span>' : ''}${tag(x.genere)}${chev}</span>
<span class="g">${scintilla(x.serie)}<span class="n"><b class="${col(p)}" style="display:block;font-size:20px;line-height:26px">${x.partita ? pct(p) : '–'}</b><span class="small">${x.partita ? `mercato ${pct((fine(x)[2] / x.serie[0][2] - 1) * 100)}` : ''}</span></span></span><span class="small">${stato(x)}</span></button>`; }).join('')}`;
  },
  squadra() {
    const ai = S.consiglieri.map((c) => riga(c.nome, 'cons:' + c.nome, 'AI', `${c.finiti} consigli su 20 valutati`, c.finiti ? due(pct(c.effetto), '', col(c.effetto)) : ''));
    const str = (x) => riga(x.nome, x.id, x.genere, stato(x), guad(x));
    return `${top('La squadra', 'A destra, quanto ha guadagnato o perso ognuno.')}
${card(`${h2('Comandano e controllano')}${riga('Capo', 'capo', 'AI', 'Legge le notizie, decide, vota le sue previsioni')}${riga('Guardiano', 'guardiano', 'Regole', 'Fa scattare stop e limiti, non si può spegnere')}${riga('Officina', 'officina', 'Regole', 'Esamina le idee nuove, la domenica')}`, 'rows')}
${card(`${h2('Comprano nel Base')}${base().map(str).join('') || vuoto('Nessuna ancora.')}`, 'rows')}
${card(`${h2('In prova nel Lab')}${S.lab.filter((x) => !S.consiglieri.some((c) => c.conto === x.id)).map(str).join('')}${ai.join('')}`, 'rows')}`;
  },
  diario() {
    const p = S.previsioni, t = { mattina: 'Mattina', piano: 'Piano', chiusura: 'Sera', sveglia: 'Sveglia', domenica: 'Domenica' };
    const fatti = S.giri.filter((x) => oggi(x.q) && x.e === 'fatto');
    return `${top(fatti.length ? (fatti.some((x) => x.m.length) ? 'Oggi l’AI si è mossa' : 'Oggi nessuna mossa') : 'Il diario', S.quota == null ? '' : `Quota Claude usata questa settimana: ${num(S.quota, 0)}%.`)}
${card(h2('I giri dell’AI') + (S.giri.map((x) => `<div class="giro"><span class="n">${oggi(x.q) ? ore(x.q) : gg(x.q)}</span><span><span class="t1">${t[x.t] ?? esc(x.t)}</span><span class="soft txt" style="display:block;font-size:15px;line-height:22px">${esc(x.x)}</span></span></div>`).join('') || vuoto('Il primo giro deve ancora partire.')))}
${card(h2('Previsioni', p.totali ? `${p.giuste} ${p.giuste === 1 ? 'giusta' : 'giuste'} su ${p.totali}` : '') + (p.totali ? `<span class="bar"><span style="width:${p.giuste / p.totali * 100}%;background:var(--pos)"></span><span style="flex:1;background:var(--neg)"></span></span>` : '')
 + p.aperte.map((x) => `<div class="row">${logo(x.s)}<span class="m"><span class="t1">${esc(x.n)}</span><span class="t2">Entro il ${gg(x.scade)}, sicuro al ${num(x.sic, 0)}%</span></span>${due(pct(x.atteso), 'sul mercato', 'soft')}</div>`).join('')
 + p.votate.map((x) => `<div class="row">${logo(x.s)}<span class="m"><span class="t1">${esc(x.n)}</span><span class="t2">Prevista ${pct(x.atteso)}, fatta ${pct(x.fatto)}</span></span><b class="${x.ok ? 'pos' : 'neg'}" style="font-size:14px">${x.ok ? 'Giusta' : 'Sbagliata'}</b></div>`).join('') + (p.aperte.length + p.votate.length ? '' : vuoto('Ogni acquisto dell’AI avrà qui la sua previsione, e poi il voto.')))}
${card(h2('Cosa ha imparato') + S.lezioni.map((l) => `<div><p style="line-height:22px">${esc(l.t)}</p><p class="t2">${esc(maius(l.x))}</p></div>`).join(''))}`;
  },
};

const testa = (n, k, cosa) => `<div class="top"><button class="back" data-go="">${svg('M15 5l-7 7 7 7', 18, 2.4)}Indietro</button><div style="display:flex;align-items:center;gap:10px;margin:4px 0 2px"><h1 style="flex:1;font-size:24px;line-height:30px">${esc(n)}</h1>${tag(k)}</div><p>${esc(cosa)}</p></div>`;
const come = (x) => x.come.perche ? card(h2('Come ragiona') + [['Compra quando', x.come.compra === x.come.vende ? '' : x.come.compra], ['Vende quando', x.come.compra === x.come.vende ? '' : x.come.vende], ['Perché dovrebbe funzionare', x.come.perche]].filter((y) => y[1]).map(([a, b]) => `<div><p class="small">${a}</p><p class="txt">${esc(maius(b))}</p></div>`).join('')) : '';
function esame(x) {
  const e = x.esame;
  if (e?.voto != null) return card(`${h2('Esame sul passato', { BASE: 'Superato', LAB: 'Buono per il Lab' }[e.verdetto] ?? 'Da rivedere')}
${kv('Voto', `${num(e.voto, 0)} su 100`)}${kv('In più del mercato, all’anno', pct(e.tutto), col(e.tutto))}${kv('In più, nell’ultimo anno', pct(e.ultimo_anno), col(e.ultimo_anno))}${kv('Anni buoni', `${e.anni_buoni} su ${e.anni_tot}`)}${kv('Calo peggiore', '−' + num(e.calo, 0) + '%')}
<p class="small">Il voto dice quante strategie inutili batte su 100. Il passato non garantisce il futuro.</p>`);
  if (x.genere === 'AI') return card(h2('Prova dal vivo') + kv('Sedute', x.sedute < 20 ? `${x.sedute} su 20` : x.sedute) + kv('Operazioni chiuse', x.quante_chiuse < 15 ? `${x.quante_chiuse} su 15` : x.quante_chiuse) + '<p class="small">Un’AI ricorda già il passato, quindi per lei contano solo le giornate nuove.</p>');
  return '';
}
function strategia(x) {
  const g = x.partita ? x.vale - x.soldi : 0;
  return `${testa(x.nome, x.genere, x.cosa)}
<div class="top">${x.partita ? `<p class="big">${eur(x.vale)}</p><p class="n"><b class="${col(g)}">${seur(g)}</b>, partita con ${eur(x.soldi, 0)} finti</p>` : `<p>${stato(x)}.</p>`}</div>
${card(`${x.partita && x.serie.length > 1 ? contro(x) : '<h2>Contro il mercato</h2>'}${grafico(x.id, x.serie, 'Strategia', 'S&amp;P 500, stessi soldi')}
${x.partita ? stats([['Calo massimo', giu(x.calo)], ['Chiuse bene', x.quante_chiuse ? `${x.bene} su ${x.quante_chiuse}` : '–'], ['Sedute', x.sedute]]) : ''}${x.partita && pausa(x) ? `<p class="small">${stato(x)}.</p>` : ''}${x.domani.length ? `<p class="small">Alla prossima apertura: ${x.domani.map(([z, n]) => `${z} ${esc(n)}`).join(', ')}.</p>` : ''}`)}
${esame(x)}${x.partita ? portafoglio(x.titoli, x.fondo) : ''}${operazioni(x)}
${x.note.length ? card(h2('Cosa ha deciso') + x.note.map(([q, t]) => `<div class="giro"><span class="n">${gg(q)}</span><span class="txt">${esc(t)}</span></div>`).join('')) : ''}
${come(x)}${x.gruppo === 'base' && x.partita && x.stato === 'attiva' ? card(`<p class="txt">Vuoi toglierla dal Base? Vende tutto e i soldi vanno sull’S&amp;P 500.</p>${bottone('blocca', x.nome, 'Spegni', 'Sì, spegnila')}`) : ''}`;
}
const atto = (g, t, r = '') => `<div class="giro"><span class="n">${gg(g)}</span><span style="display:flex;gap:12px"><span class="txt" style="flex:1">${t}</span>${r}</span></div>`;
const pagine = {
  capo() {
    const c = S.capo, f = S.giri.filter((x) => x.e === 'fatto'), mio = S.lab.find((x) => x.nome === 'Le scelte del Capo');
    return `${testa('Capo', 'AI', 'Legge le notizie, decide cosa fare e vota le sue previsioni. Nel Base può solo chiudere: per comprare di testa sua ha il suo portafoglio nel Lab.')}
${card(h2('Le sue chiusure nel Base', c.quanti ? pct(c.effetto) : '') + (c.interventi.map((x) => atto(x.giorno, `Ha chiuso ${esc(x.n)}`, `<b class="n ${col(x.valore)}">${pct(x.valore)}</b>`)).join('') || vuoto('Nessuna, per ora. Qui vedrai quanto hanno fatto risparmiare: se dopo 20 hanno fatto perdere, perde il permesso.')))}
${mio ? card(`${h2('Il suo portafoglio')}${riga(mio.nome, mio.id, 'AI', stato(mio), guad(mio))}`, 'rows') : ''}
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
${card(`<h2>Con e senza di lui</h2>${grafico('cons', v, 'Ascoltandolo', 'Senza')}`)}
${card(h2('La prova') + kv('Consigli valutati', `${c.finiti} su 20`) + kv('Effetto dei suoi no', c.finiti ? pct(c.effetto) : '–', c.finiti ? col(c.effetto) : '') + `<div><p class="small">La sua domanda</p><p class="txt">${esc(maius(c.domanda))}</p></div>`)}
${card(h2('Ultimi consigli') + (c.consigli.map((x) => atto(x.giorno, `<b>${esc(x.n)}: ${x.parere === 'si' ? 'sì' : 'no'}.</b> ${esc(x.perche)}`, x.valore == null || x.parere === 'si' ? '' : `<b class="n ${col(x.valore)}">${pct(x.valore)}</b>`)).join('') || vuoto('Nessuno ancora: parla quando la strategia sta per comprare.')))}`;
  },
};

function apri(x) {
  const lo = x.stop, d = $('#sheet'), max = lo && Math.max(x.ora, x.usd) * 1.06, k = (n) => Math.max(0, Math.min(100, (n - lo) / (max - lo) * 100)).toFixed(1);
  d.innerHTML = `<div><div style="display:flex;align-items:center;gap:12px">${logo(x.s, 'l')}<span style="flex:1;min-width:0"><h2 id="sheet-t" style="font-size:20px;line-height:26px">${esc(x.n)}</h2><span class="small">${esc(x.di)}, dal ${gg(x.dal)}</span></span><span class="n" style="text-align:right"><b class="${col(x.g)}" style="font-size:18px">${seur(x.g)}</b><br><span class="small">${pct(x.p)}</span></span></div>
<p class="txt">${esc(x.perche)}</p>
${kv('Prezzo pagato', num(x.usd) + ' $')}${kv('Prezzo adesso', num(x.ora) + ' $')}
${lo ? `<div class="range" role="img" aria-label="Si vende da sola a ${num(lo)} dollari"><i></i><s style="left:${k(x.usd)}%"></s><u style="left:${k(x.ora)}%"></u><span style="left:0">Si vende da sola a ${num(lo)} $</span></div>` : ''}
${x.prev ? `<p class="soft" style="font-size:15px;line-height:22px">${esc(x.prev)}</p>` : ''}<button class="btn" data-chiudi>Chiudi la scheda</button></div>`;
  d.showModal();
}

// ---- insieme
function mostra(su) {
  if (!S) return;
  serie.clear(); mano = [];
  const x = page && tutte().find((y) => y.id === page), [k, a] = (page ?? '').split(/:(.*)/s), y = scrollY;
  $('#view').innerHTML = x ? strategia(x) : page && pagine[k] ? pagine[k](a) : vista[tab]();
  $('#tabs').innerHTML = Object.keys(vista).map((t) => `<button data-tab="${t}" ${t === tab ? 'aria-current="page"' : ''}>${svg(P[t])}${maius(t)}</button>`).join('');
  disegna(); scrollTo(0, su ? 0 : y); quando();
  tg?.BackButton?.[page ? 'show' : 'hide']?.();
}
function quando() {
  if (!S) return;
  const min = Math.round((Date.now() / 1000 - S.relay_at) / 60), o = $('#ora');
  o.className = S.aperta && min < 5 ? 'viva' : '';
  o.textContent = min >= 5 ? `Fermo da ${min < 90 ? min + ' minuti' : Math.round(min / 60) + ' ore'}` : S.aperta ? 'Borsa aperta' : 'Borsa chiusa';
}
document.addEventListener('click', async (e) => {
  const a = e.target.closest('a[data-tg]');
  if (a && tg?.initData) { e.preventDefault(); tg.openTelegramLink(a.href); return; }
  const b = e.target.closest('button');
  if (!b) { if (e.target.id === 'sheet') $('#sheet').close(); return; }
  const d = b.dataset;
  if (!('cmd' in d)) sicuro = null;
  if ('tab' in d) { tab = d.tab; page = null; mostra(true); }
  else if ('go' in d) { page = d.go || null; mostra(true); }
  else if ('span' in d) { span = +d.span; mostra(); }
  else if ('titolo' in d) apri(mano[+d.titolo]);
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
setInterval(quando, 30000);
window.Desk = {
  ricevi(s) { const primo = !S; S = s; if (!$('#sheet').open && sicuro === null) mostra(primo); else quando(); },
  comandi(f) { const c = !manda !== !f; manda = f; if (c && S) mostra(); },
  avviso(t) { if (!S && $('#attesa')) $('#attesa').textContent = t; },
};
})();
