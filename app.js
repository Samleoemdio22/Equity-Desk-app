(() => {
  const tg = window.Telegram?.WebApp;
  const view = document.getElementById('view');
  const market = document.getElementById('market-state');
  const nav = document.querySelector('.tabs');
  const feedback = document.getElementById('feedback');
  const pages = [['today','⌂','Oggi'], ['base','▤','Base'], ['lab','⊞','Lab'], ['diary','≡','Diario']];
  const numbers = new Intl.NumberFormat('it-IT', {minimumFractionDigits:2, maximumFractionDigits:2});
  const euros = new Intl.NumberFormat('it-IT', {style:'currency',currency:'EUR'});
  const quantity = new Intl.NumberFormat('it-IT', {maximumFractionDigits:4});
  const percent = new Intl.NumberFormat('it-IT', {style:'percent', minimumFractionDigits:2, maximumFractionDigits:2, signDisplay:'exceptZero'});
  const clock = new Intl.DateTimeFormat('it-IT', {timeZone:'Europe/Rome',hour:'2-digit',minute:'2-digit'});
  const date = new Intl.DateTimeFormat('it-IT', {timeZone:'Europe/Rome',day:'numeric',month:'short'});
  const fullDay = new Intl.DateTimeFormat('it-IT', {timeZone:'Europe/Rome',weekday:'long',day:'numeric',month:'long'});
  const dayKey = new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'});
  const phases = {waiting_alpaca:'Attesa Alpaca',holiday:'Mercato chiuso',closed:'Mercato chiuso',open:'Mercato aperto',
    no_fresh_quotes:'Prezzi in attesa',data_error:'Dati sospesi'};
  const wakeLabels = {pending:'Programmato',awaiting_price:'In attesa del prezzo',running:'In corso',done:'Fatto',
    cancelled:'Annullato',failed:'Errore',expired:'Scaduto'};
  const kinds = {brief:'Brief del mattino',preopen:'Prima dell’apertura',open_review:'Dopo l’apertura',
    preclose:'Prima della chiusura',close_review:'Bilancio di chiusura',followup:'Riesame'};
  const replayStatuses = {completed:'Completato',complete:'Completato',done:'Completato',ready:'Completato',
    running:'In corso',pending:'In attesa',unavailable:'Dati insufficienti',failed:'Errore',error:'Errore'};
  const replayModes = {bars:'Barre storiche',minute_bars:'Barre al minuto',quotes:'Quotazioni storiche',
    archived_quotes:'Quotazioni archiviate',candle_proxy:'Prezzi stimati da barre',
    'quote-backed':'Quotazioni archiviate',quote_backed:'Quotazioni archiviate'};
  const agentKinds = {news:'Notizie',market:'Mercato',technical:'Analisi tecnica',risk:'Rischio',
    counter:'Controanalisi',critic:'Controanalisi',judge:'Selezione strategie'};
  const instrumentNames = {AAPL:'Apple',AMD:'AMD',AMZN:'Amazon',AVGO:'Broadcom',GOOG:'Alphabet',
    GOOGL:'Alphabet',META:'Meta',MSFT:'Microsoft',NVDA:'NVIDIA',SPY:'SPDR S&P 500',TSLA:'Tesla'};
  const periods = [['today','Oggi',0],['week','1S',7],['month','1M',30],['all','Tutto',Infinity]];
  const progress = {
    passed:['Verificato','mint'], verified:['Verificato','mint'], completed:['Completato','mint'],
    complete:['Completato','mint'], done:['Completato','mint'], ready:['Completato','mint'],
    eligible:['Idoneo','mint'], approved:['Approvato','mint'], promoted:['Nel Base','mint'],
    running:['In corso','blue'], active:['Attivo','mint'], observing:['In osservazione','blue'],
    pending:['In attesa','amber'], waiting:['In attesa','amber'], queued:['In coda','amber'],
    unavailable:['Dati insufficienti','amber'], insufficient:['Dati insufficienti','amber'],
    blocked:['Bloccato','amber'], paused:['In pausa','amber'], idle:['In attesa','amber'],
    failed:['Non superato','red'], rejected:['Respinto','red'], error:['Errore','red'],
    archived:['Archiviata','amber'], tests_failed:['Test non superati','red'], replay_failed:['Replay non superato','red'],
  };
  let state, fallback = false, screen = 'today', cancelWake;
  const expanded = new Map(), pending = new Map(), selectedPeriod = new Map();
  const now = () => Math.floor(Date.now()/1000);
  const fmt = value => Number.isFinite(value) ? numbers.format(value) : '—';
  const usd = value => Number.isFinite(value) ? fmt(value) + ' USD' : '—';
  const signedUsd = value => Number.isFinite(value) && value > 0 ? '+' + usd(value) : usd(value);
  const pct = value => Number.isFinite(value) ? percent.format(value/100) : '—';
  const count = value => Number.isFinite(value) ? quantity.format(value) : '—';
  const sharePct = value => count(value) + '%';
  const drawdownPct = value => Number.isFinite(value) ? pct(-Math.abs(value)) : '—';
  const tint = value => value > 0 ? 'positive' : value < 0 ? 'negative' : 'neutral';
  const isInactive = entry => entry.active === 0 || entry.active === false;
  const usesTrail = value => value === 'trailing' || value === 'dynamic';
  const feedLabel = name => typeof name === 'string' ? name.toUpperCase() : '';
  const daySpan = (first, last) => first && last && first !== last ? first + ' → ' + last : first || last;
  const when = ts => Number.isFinite(ts) && ts > 0 ? date.format(ts*1000) + ' · ' + clock.format(ts*1000) : '—';
  const moment = ts => {
    if (!ts) return '—';
    const same = n => dayKey.format(ts*1000) === dayKey.format(n*1000);
    if (same(now())) return 'Oggi · ' + clock.format(ts*1000);
    if (same(now()+86400)) return 'Domani · ' + clock.format(ts*1000);
    return when(ts);
  };
  const draft = (s, limit) => {
    const clean = String(s || '').trim();
    return clean.length <= limit ? clean : clean.slice(0,limit).replace(/\s+\S*$/,'') + '…';
  };
  const reportBody = row => {
    try { return JSON.parse(row?.body || '{}') || {}; } catch { return {}; }
  };

  function node(tag, cls, content) {
    const item = document.createElement(tag);
    if (cls) item.className = cls;
    if (content !== undefined && content !== null) item.textContent = content;
    return item;
  }
  function button(label, cls, action) {
    const item = node('button',cls,label);
    item.type = 'button'; item.onclick = action; return item;
  }
  function title(parent, label) { parent.append(node('h2','section-title',label)); }
  function card(parent, cls = '') {
    const item = node('section','card ' + cls);
    parent.append(item);
    return item;
  }
  function pill(text, tone = '') { return node('span','pill ' + tone,text); }
  function empty(parent, label, description) {
    const item = card(parent,'empty');
    item.append(node('strong','',label),node('p','',description));
  }
  function jump(parent, label, to) {
    parent.append(button(label + ' →','jump',() => show(to)));
  }
  function page(titleText, kicker, description) {
    const section = node('section','page-head'), h = node('h1','',titleText);
    h.tabIndex = -1;
    if (kicker) section.append(node('p','eyebrow',kicker));
    section.append(h);
    if (description) section.append(node('p','subtitle',description));
    view.append(section);
  }
  function disclosure(parent, key, heading, subtitle, right, initial = false) {
    const item = node('details','card');
    const summary = node('summary','disclosure');
    const label = node('div');
    label.append(node('h3','',heading));
    if (subtitle) label.append(node('p','muted',subtitle));
    const end = node('div','row');
    if (right) end.append(right);
    const arrow = node('span','chevron','›');
    arrow.setAttribute('aria-hidden','true');
    end.append(arrow);
    summary.append(label,end);
    const body = node('div','detail-body');
    item.open = expanded.get(key) ?? initial;
    summary.addEventListener('click',() => expanded.set(key,!item.open));
    item.append(summary,body);
    parent.append(item);
    return body;
  }

  function svgNode(tag, attrs) {
    const item = document.createElementNS('http://www.w3.org/2000/svg',tag);
    for (const [name,value] of Object.entries(attrs)) item.setAttribute(name,value);
    return item;
  }

  function equitySeries(bookId) {
    const records = state.v2?.series?.[bookId];
    if (!Array.isArray(records)) return [];
    const byTime = new Map();
    for (const row of records) {
      if (Number.isFinite(row?.at) && row.at > 0 && Number.isFinite(row.equity)) byTime.set(row.at,row);
    }
    return [...byTime.values()].sort((a,b) => a.at-b.at);
  }

  function equityPlot(points, book, mini = false) {
    let low = points[0].equity, high = low;
    for (const {equity} of points) {
      low = Math.min(low,equity);
      high = Math.max(high,equity);
    }
    const width = mini ? 120 : 720, height = mini ? 38 : 150, inset = mini ? 3 : 8;
    const first = points[0], last = points.at(-1), span = high-low;
    const pad = span ? span*.12 : 1;
    const coordinates = points.map(({at,equity}) => {
      const x = inset+(width-2*inset)*(at-first.at)/(last.at-first.at);
      const y = inset+(height-2*inset)*(high+pad-equity)/(span+2*pad);
      return x.toFixed(2)+','+y.toFixed(2);
    }).join(' ');
    const svg = svgNode('svg',{class:'equity-plot ' + (book.id === 'base' ? 'base-line' : 'lab-line'),
      viewBox:`0 0 ${width} ${height}`,preserveAspectRatio:'none'});
    if (mini) svg.setAttribute('aria-hidden','true');
    else {
      svg.setAttribute('role','img');
      svg.setAttribute('aria-label',`${book.label || 'Base'}. Valore da ${usd(first.equity)} a ${usd(last.equity)}. Minimo ${usd(low)}. Massimo ${usd(high)}.`);
      for (const y of [height*.25,height*.5,height*.75]) {
        svg.append(svgNode('line',{x1:0,x2:width,y1:y,y2:y,class:'plot-grid'}));
      }
      svg.append(svgNode('polygon',{points:`${inset},${height} ${coordinates} ${width-inset},${height}`,class:'plot-area'}));
    }
    svg.append(svgNode('polyline',{points:coordinates,class:'plot-line','vector-effect':'non-scaling-stroke'}));
    return svg;
  }

  function chart(parent, book, mini = false) {
    const points = equitySeries(book.id);
    if (mini) {
      const preview = node('div','equity-sparkline');
      if (points.length > 1) preview.append(equityPlot(points,book,true));
      else preview.append(node('span','muted','Storico in attesa'));
      parent.append(preview);
      return;
    }
    const range = node('div','chart-range'), figure = node('figure','chart-figure');
    range.setAttribute('role','group');
    range.setAttribute('aria-label','Intervallo del grafico');
    const render = () => {
      const active = selectedPeriod.get(book.id) || 'month';
      const days = periods.find(([key]) => key === active)[2];
      const currentDay = dayKey.format(Date.now());
      const visible = days === 0 ? points.filter(p => dayKey.format(p.at*1000) === currentDay) :
        points.filter(p => p.at >= now()-86400*days);
      for (const control of range.children) control.setAttribute('aria-pressed',String(control.dataset.period === active));
      figure.replaceChildren();
      if (visible.length < 2) {
        const label = visible.length ? 'Una sola rilevazione nel periodo' : 'Nessuna rilevazione nel periodo';
        figure.append(node('div','chart-empty',label));
        if (visible.length) figure.append(node('figcaption','muted',when(visible[0].at) + ' · ' + usd(visible[0].equity)));
        return;
      }
      figure.append(equityPlot(visible,book));
      const from = document.createElement('time'), to = document.createElement('time');
      from.textContent = when(visible[0].at);
      to.textContent = when(visible.at(-1).at);
      const dates = node('figcaption','plot-caption muted');
      dates.append(from,to);
      figure.append(dates);
    };
    for (const [key,label,days] of periods) {
      const control = button(label,'range-button',() => { selectedPeriod.set(book.id,key); render(); });
      control.dataset.period = key;
      if (Number.isFinite(days) && days > 0) control.setAttribute('aria-label','Ultimi ' + days + ' giorni');
      range.append(control);
    }
    parent.append(range,figure);
    render();
  }

  function fee(parent) {
    const model = state.v2?.fee;
    if (!model?.label) return;
    const label = model.label + (Number.isFinite(model.eur_per_order) ? ' · ' + euros.format(model.eur_per_order) + ' per ordine' : '');
    parent.append(pill(label));
  }

  function bookChart(parent, book) {
    const item = card(parent,'hero book-hero');
    const header = node('div','card-top');
    header.append(node('h2','',book.label === 'Base' ? 'Portafoglio Base' : book.label || 'Portafoglio Base'));
    fee(header);
    const change = state.evidence[book.id]?.net_return_pct;
    const base = book.id === 'base' ? state.v2?.base : null;
    const equity = base?.equity_usd ?? book.equity;
    const cash = base?.cash_usd ?? book.cash;
    const amount = node('p','book-amount num',fmt(equity));
    amount.append(node('span','coin','USD'));
    item.append(header,amount,node('p','change ' + tint(change),Number.isFinite(change) ? pct(change) + ' dall’avvio' : 'Rendimento in attesa'));
    chart(item,book);
    const metrics = node('div','book-extra thin');
    const allCash = cash === equity && book.positions === 0;
    metrics.append(node('p','muted',allCash ? 'Tutto in liquidità' : 'Liquidità ' + usd(cash)),
      node('p','muted',Number.isFinite(book.positions) ? count(book.positions) + (book.positions === 1 ? ' posizione aperta' : ' posizioni aperte') : ''));
    const connection = node('p','desk-network muted');
    connection.dataset.deskNetwork = '';
    item.append(metrics,connection);
  }

  function progressStatus(value) {
    const code = typeof value === 'object' && value !== null ? value.status ?? value.passed : value;
    const key = typeof code === 'string' ? code.toLowerCase() : code === true ? 'passed' : code === false ? 'failed' : 'pending';
    const [label,tone] = Object.hasOwn(progress,key) ? progress[key] : [String(code),''];
    return pill(label,tone);
  }

  function collaborators(parent, bookId) {
    const groups = state.v2?.agents;
    const agents = Array.isArray(groups) ? groups.filter(a => {
      if (!a) return false;
      if (a.book) return a.book === bookId;
      if (a.scope === 'lab') return bookId !== 'base';
      if (a.scope === 'base') return bookId === 'base';
      return true;
    }) : [];
    const item = card(parent,'book-people');
    item.append(node('h2','','Catena di collaboratori'));
    if (!agents.length) item.append(node('p','muted','Controlli e azioni in attesa.'));
    for (const agent of agents) {
      const person = node('article','book-person'), top = node('div','card-top');
      const info = node('div','person-identity');
      info.append(node('h3','',agent.name || agent.id));
      if (agent.kind) info.append(node('span','muted',agent.kind === 'ai' ? 'AI' : agent.kind === 'deterministic' ? 'Deterministico' : agent.kind));
      top.append(info);
      if (agent.status) top.append(progressStatus(agent.status));
      person.append(top,node('p','muted',agent.checked_at ? 'Ultimo controllo · ' + when(agent.checked_at) : 'Controllo in attesa'));
      if (agent.last_action || agent.last_action_at) {
        const action = node('p','brief',agent.last_action);
        if (agent.last_action_at) action.prepend(node('span','muted',when(agent.last_action_at) + ' · '));
        person.append(action);
      } else person.append(node('p','muted','Nessuna azione registrata.'));
      item.append(person);
    }
  }

  function baseAllocations(parent, compact = false) {
    const base = state.v2?.base;
    if (!Array.isArray(base?.allocations)) return;
    const allocations = base.allocations.filter(a => a?.label || a?.id);
    const item = card(parent,'base-allocations');
    item.append(node('h2','','Strategie del Base'));
    if (!allocations.length) item.append(node('p','muted','Nessuna strategia assegnata.'));
    if (compact) {
      if (allocations.length) {
        const active = allocations.filter(a => a.active === true || a.active === 1).length;
        const known = allocations.every(a => isInactive(a) || a.active === true || a.active === 1);
        const summary = known
          ? count(active) + ' su ' + count(allocations.length) + (active === 1 ? ' attiva' : ' attive')
          : count(allocations.length) + (allocations.length === 1 ? ' strategia' : ' strategie');
        item.append(node('p','muted',summary));
      }
      jump(item,'Vedi le allocazioni','base');
      return;
    }
    for (const a of allocations) {
      const row = node('article','line-item'), heading = node('div','card-top');
      heading.append(node('h3','',a.label || a.id));
      if (isInactive(a)) heading.append(pill('Non attiva'));
      else if (a.active === true || a.active === 1) heading.append(pill('Attiva','mint'));
      row.append(heading);
      positionData(row,[
        ['Peso assegnato',a.weight_pct,sharePct],['Esposizione',a.exposure_usd,usd],
        ['Risultato',a.pnl_usd,signedUsd],['Posizioni',a.positions,count],
      ].filter(([,value]) => Number.isFinite(value)).map(([label,value,format]) => [label,format(value)]));
      item.append(row);
    }
    const limits = [['Per titolo',base.limits?.symbol_pct],['Per settore',base.limits?.sector_pct],
      ['Overnight',base.limits?.overnight_pct],['Esposizione lorda',base.limits?.gross_pct]]
      .filter(([,value]) => Number.isFinite(value));
    if (limits.length) {
      const row = node('div','line-item');
      row.append(node('h3','','Limiti del Base'));
      positionData(row,limits.map(([label,value]) => [label,sharePct(value)]));
      item.append(row);
    }
  }

  function candidatePipeline(parent) {
    const items = state.v2?.candidates;
    title(parent,'Strategie candidate');
    if (!Array.isArray(items) || !items.length) {
      empty(parent,'Nessuna candidata pubblicata','Qui appariranno i test, il replay e la prova sulle nuove sedute.');
      return;
    }
    const grid = node('div','candidate-grid');
    const stages = [['tests','Test del collaboratore'],['replay','Replay storico'],['forward','Prova sulle nuove sedute']];
    for (const candidate of items) {
      if (!candidate) continue;
      const item = card(grid,'candidate'), head = node('div','card-top');
      head.append(node('h3','',candidate.name || candidate.id));
      const stage = stages.find(([key]) => key === candidate.stage);
      if (stage) head.append(pill(stage[1],'blue'));
      else if (candidate.stage) head.append(progressStatus(candidate.stage));
      item.append(head);
      for (const [key,label] of stages) {
        const entry = candidate[key];
        const row = node('div','candidate-step'), top = node('div','card-top');
        const hasForward = key === 'forward' && Number.isFinite(entry?.complete_sessions) && Number.isFinite(entry?.required_sessions);
        const result = hasForward ? entry.complete_sessions >= entry.required_sessions ? 'passed' : entry.complete_sessions ? 'observing' : 'pending' : entry;
        top.append(node('strong','',label),progressStatus(result));
        row.append(top);
        const detail = entry?.summary || entry?.reason;
        if (typeof detail === 'string') row.append(node('p','muted',detail));
        const facts = [];
        if (hasForward) facts.push(count(entry.complete_sessions) + ' / ' + count(entry.required_sessions) + ' sedute complete');
        if (Number.isFinite(entry?.trials)) facts.push(count(entry.trials) + (entry.trials === 1 ? ' prova' : ' prove'));
        if (Number.isFinite(entry?.errors) && entry.errors > 0) facts.push(count(entry.errors) + (entry.errors === 1 ? ' errore' : ' errori'));
        if (key === 'replay' && Number.isFinite(entry?.sessions)) facts.push(count(entry.sessions) + ' sedute');
        if (entry?.from || entry?.to) facts.push(daySpan(entry.from,entry.to));
        if (entry?.repeatable === true) facts.push('Risultati ripetibili');
        if (entry?.repeatable === false) facts.push('Risultati non ripetibili');
        if (facts.length) row.append(node('p','muted',facts.join(' · ')));
        if (Array.isArray(entry?.alerts)) {
          for (const alert of entry.alerts) if (typeof alert === 'string') row.append(node('p','muted',alert));
        }
        item.append(row);
      }
      if (candidate.reason) item.append(node('p','brief thin',candidate.reason));
    }
    parent.append(grid);
  }

  const scheduled = () => (state.wakes || []).filter(w => ['pending','awaiting_price','running'].includes(w.status))
    .sort((a,b) => a.due-b.due);
  const bookLabel = id => state.books.find(b=>b.id === id)?.label || id;
  const confirmCancel = () => new Promise(resolve => {
    try {
      if (tg?.showConfirm) { tg.showConfirm('Annullare questo risveglio?',resolve); return; }
    } catch {}
    resolve(window.confirm('Annullare questo risveglio?'));
  });

  function instrument(symbol, subtitle) {
    const ticker = String(symbol || '—').toUpperCase(), identity = node('span','instrument-identity');
    const mark = node('span','ticker',ticker.slice(0,2));
    mark.setAttribute('aria-hidden','true');
    if (['AAPL','NVDA','MSFT'].includes(ticker)) mark.classList.add(ticker.toLowerCase());
    if (Object.hasOwn(instrumentNames,ticker)) {
      const icon = document.createElement('img');
      icon.alt = '';
      icon.decoding = 'async';
      icon.addEventListener('load',() => mark.replaceChildren(icon),{once:true});
      icon.src = `logos/${ticker}.png`;
    }
    const name = node('span','instrument-name');
    name.append(node('strong','asset',ticker));
    const details = [Object.hasOwn(instrumentNames,ticker) ? instrumentNames[ticker] : '',subtitle].filter(Boolean);
    if (details.length) name.append(node('span','muted',details.join(' · ')));
    identity.append(mark,name);
    return identity;
  }

  function positionResult(returns, pnl, priceFallback = 'Prezzo in attesa') {
    const result = node('span','position-result');
    result.append(node('strong','change ' + tint(returns),pct(returns)),
      node('span','muted num',Number.isFinite(pnl) ? signedUsd(pnl) : priceFallback));
    return result;
  }

  function positionData(parent, stats) {
    if (!stats.length) return;
    const metrics = node('div','position-data');
    for (const [label,value] of stats) {
      const detail = node('span','',label + ' ');
      detail.append(node('b','num',value));
      metrics.append(detail);
    }
    parent.append(metrics);
  }

  function positionAllocations(parent, position) {
    if (position.book !== 'base' || !Array.isArray(position.allocations)) return;
    const allocations = position.allocations.filter(a => a?.label);
    if (!allocations.length) return;
    const item = node('div','position-allocations thin'), list = node('ul');
    item.append(node('h3','','Ripartizione per strategia'),list);
    for (const a of allocations) {
      const row = node('li');
      row.append(node('strong','',a.label));
      const stats = [['Azioni',a.quantity,count],['Ingresso',a.price,usd],['Stop',a.stop,usd]]
        .filter(([,value]) => Number.isFinite(value)).map(([label,value,format]) => [label,format(value)]);
      if (a.overnight === true || a.overnight === 1) stats.push(['Overnight','']);
      positionData(row,stats);
      list.append(row);
    }
    parent.append(item);
  }

  function positions(parent, items, compact = false) {
    const panel = card(parent,'holdings');
    panel.append(node('h2','','Posizioni aperte'));
    if (!items.length) {
      panel.append(node('p','muted','Nessuna posizione aperta.'));
      return;
    }
    for (const [i,p] of items.entries()) {
      const row = node('details','instrument'), head = node('summary','position-summary');
      const mark = p.mark ?? p.bid;
      const hasQuote = Number.isFinite(mark) && mark > 0 && Number.isFinite(p.price) && p.price > 0;
      const returns = p.return_pct ?? (hasQuote ? 100*(mark-p.price)/p.price : null);
      const pnl = p.pnl ?? (hasQuote && Number.isFinite(p.quantity) ? (mark-p.price)*p.quantity : null);
      const name = [compact ? bookLabel(p.book) : '',p.overnight ? 'Overnight' : ''].filter(Boolean).join(' · ');
      head.append(instrument(p.symbol,name),positionResult(returns,pnl,hasQuote ? usd(mark) : undefined),node('span','chevron','›'));
      head.lastChild.setAttribute('aria-hidden','true');
      const key = 'instrument-'+p.book+'-'+p.symbol+'-'+i;
      row.open = expanded.get(key) || false;
      head.addEventListener('click',() => expanded.set(key,!row.open));
      row.append(head);
      const trailing = usesTrail(p.stop_kind);
      const stats = [['Azioni',count(p.quantity)],['Ingresso',usd(p.price)],
        [trailing ? 'Stop dinamico' : 'Stop',usd(p.stop)]];
      if (Number.isFinite(mark) && mark > 0) stats.push(['Ultimo prezzo',usd(mark)]);
      if (hasQuote && (p.return_pct == null || p.pnl == null)) stats.push(['Stima al lordo dei costi','']);
      if (trailing && Number.isFinite(p.peak)) stats.push(['Massimo',usd(p.peak)]);
      positionData(row,stats);
      positionAllocations(row,p);
      if (p.thesis) row.append(node('p','brief thin',p.thesis));
      panel.append(row);
    }
  }

  function closedPositions(parent, fills) {
    const item = card(parent,'holdings');
    item.append(node('h2','','Ultime posizioni chiuse'));
    const sells = fills.filter(f => f.side === 'sell').sort((a,b) => b.at-a.at).slice(0,8);
    if (!sells.length) item.append(node('p','muted','Nessuna chiusura registrata.'));
    for (const trade of sells) {
      const row = node('article','instrument');
      const head = node('div','position-summary');
      const subtitle = [when(trade.at),trade.book === 'base' && trade.strategy_label].filter(Boolean).join(' · ');
      head.append(instrument(trade.symbol,subtitle),positionResult(trade.return_pct,trade.pnl,usd(trade.price)));
      row.append(head);
      if (trade.why) row.append(node('p','muted closing-note',trade.why));
      item.append(row);
    }
  }

  function liveCoverage(live) {
    return Number.isFinite(live.expected) ? count(live.fresh) + ' / ' + count(live.expected) : count(live.fresh);
  }

  function today() {
    const base = state.books.find(b=>b.id === 'base');
    const latest = state.reports[0];
    const text = reportBody(latest).brief;
    const next = scheduled()[0];
    if (base) bookChart(view,base);
    else empty(view,'Base non disponibile','Attendi il prossimo aggiornamento dei portafogli.');
    const panel = node('div','home-grid');
    const hero = card(panel,'daily-brief');
    const label = node('div','card-top');
    label.append(node('span','eyebrow-tag','Ultimo giro'), node('span','meta',when(latest?.at)));
    hero.append(label,node('h2','',latest ? (kinds[latest.kind] || latest.kind) : 'Il diario è in attesa'));
    hero.append(node('p','brief',text ? draft(text,240) : 'Il primo aggiornamento dell’agente apparirà qui dopo un risveglio.'));
    jump(hero,'Leggi il diario','diary');
    const quick = node('div','stack');
    panel.append(quick);
    const tile = button(undefined,'card quick',() => show('wakes'));
    const heading = node('span','quick-label','Prossimo risveglio');
    heading.append(node('span','chevron','↗'));
    tile.append(heading,node('div','quick-value num quick-time',next ? (next.status === 'running' ? 'In corso' : moment(next.due)) : 'Nessuno'),
      node('div','quick-caption',next ? kinds[next.kind] || next.kind : 'Apri il calendario'));
    quick.append(tile);
    const overview = node('div','portfolio-grid');
    const holdings = node('div','stack');
    overview.append(holdings);
    positions(holdings,state.positions,true);
    if (base) {
      closedPositions(holdings,state.fills.filter(f => f.book === base.id));
      const sidebar = node('div','stack');
      baseAllocations(sidebar,true);
      collaborators(sidebar,base.id);
      overview.append(sidebar);
    }
    view.append(overview,panel);
    const live = state.research?.live;
    if (live) {
      title(view,'Controllo sul mercato');
      const summary = card(view,'research-summary');
      const details = node('div');
      details.append(node('strong','','Quotazioni recenti · ' + liveCoverage(live)));
      if (live.reason) details.append(node('p','muted',live.reason));
      else if (live.day) details.append(node('p','muted',live.day));
      summary.append(details);
      jump(summary,'Apri il Lab','lab');
    }
  }

  function tradeList(parent, fills) {
    if (!fills.length) { parent.append(node('p','muted','Nessun eseguito registrato.')); return; }
    for (const f of fills.slice(0,12)) {
      const item = node('div','line-item'), heading = node('div','row');
      heading.append(node('strong','','' + f.symbol + ' · ' + (f.side === 'buy' ? 'Acquisto' : 'Vendita')),
        node('span','num ' + tint(f.pnl),f.pnl == null ? usd(f.price) : (f.pnl > 0 ? '+' : '') + usd(f.pnl)));
      const strategy = f.book === 'base' && f.strategy_label ? ' · ' + f.strategy_label : '';
      item.append(heading,node('p','muted',when(f.at) + ' · ' + quantity.format(f.quantity) + ' azioni a ' + usd(f.price) + strategy),
        node('p','brief',f.why));
      parent.append(item);
    }
  }

  function basePage() {
    const b = state.books.find(x=>x.id === 'base');
    if (!b) return empty(view,'Base non disponibile','Attendi il prossimo aggiornamento dei portafogli.');
    bookChart(view,b);
    const bm = state.state?.benchmarks;
    if (Number.isFinite(bm?.basket_pct) || Number.isFinite(bm?.spy_pct)) {
      title(view,'Riferimenti');
      const comparison = card(view);
      for (const [label,value] of [['Paniere dei titoli',bm.basket_pct],['S&P 500 · SPY',bm.spy_pct]]) {
        const row = node('div','row');
        row.append(node('span','muted',label),node('span','change ' + tint(value),pct(value)));
        comparison.append(row);
      }
      comparison.append(node('p','muted thin','Variazione dei prezzi dall’inizio del monitoraggio.'));
    }
    const portfolio = node('div','portfolio-grid'), holdings = node('div','stack');
    const fills = state.fills.filter(f=>f.book === b.id);
    portfolio.append(holdings);
    positions(holdings,state.positions.filter(p=>p.book === b.id));
    closedPositions(holdings,fills);
    const sidebar = node('div','stack');
    baseAllocations(sidebar);
    collaborators(sidebar,b.id);
    portfolio.append(sidebar);
    view.append(portfolio);
    title(view,'Registro operazioni');
    tradeList(disclosure(view,'base-fills','Ultimi eseguiti','Paper trading'),fills);
  }

  function comparison(parent, a, b) {
    const box = card(parent,'compare');
    box.append(node('p','eyebrow-tag','Stesso segnale, due uscite'),node('h2','','La prova overnight'),
      node('p','muted','Confronto dall’avvio dei due Lab, dopo i costi della simulazione.'));
    const table = node('table'), head = node('thead'), top = node('tr');
    for (const name of ['Misura','In giornata','Overnight']) {
      const th = node('th','',name); th.scope = 'col'; top.append(th);
    }
    head.append(top); table.append(head);
    const body = node('tbody');
    const es = [a,b].map(row=>state.evidence[row.id] || {});
    for (const [label,prop,display,performance] of [
      ['Rendimento','net_return_pct',pct,true], ['Sedute valutate','sessions',String,false],
      ['Trade chiusi','closed',String,false], ['Calo dal picco','drawdown_pct',drawdownPct,false],
    ]) {
      const row = node('tr'), th = node('th','',label);
      th.scope = 'row'; row.append(th);
      for (const evidence of es) {
        const v = evidence[prop];
        row.append(node('td',performance ? 'change ' + tint(v) : '',Number.isFinite(v) ? display(v) : '—'));
      }
      body.append(row);
    }
    table.append(body);
    box.append(table);
  }

  function evidenceTable(parent, label, rows) {
    const table = node('table','evidence-table'), head = node('thead'), headings = node('tr');
    table.setAttribute('aria-label',label);
    for (const label of ['Portafoglio','Netto','Calo max','Chiusure','Sedute']) {
      const cell = node('th','',label);
      cell.scope = 'col';
      headings.append(cell);
    }
    head.append(headings);
    const body = node('tbody');
    for (const entry of rows) {
      const row = node('tr'), name = node('th','',entry.label || bookLabel(entry.id));
      name.scope = 'row';
      row.append(name,node('td','change ' + tint(entry.net),pct(entry.net)),
        node('td','',drawdownPct(entry.drawdown)),node('td','',count(entry.closed)),node('td','',count(entry.sessions)));
      body.append(row);
    }
    table.append(head,body);
    parent.append(table);
  }

  function researchMetrics(parent, values) {
    const stats = node('dl','research-metrics');
    for (const [label,value] of values) {
      const item = node('div');
      item.append(node('dt','muted',label),node('dd','num',value));
      stats.append(item);
    }
    parent.append(stats);
  }

  function researchEvidence(parent, research) {
    const {live, archive, replay, replay_quotes: quoteReplay, judge, agents, earnings} = research;
    if (!live && !archive && !replay && !judge && !agents?.length) return;
    title(parent,'Dati e verifica');
    const grid = node('div','research-grid');
    parent.append(grid);
    if (live) {
      const item = card(grid,'research-card');
      item.append(node('h2','','Controllo sul mercato'),node('p','muted',live.day));
      researchMetrics(item,[['Quotazioni recenti',liveCoverage(live)],['Controlli',count(live.ticks)],
        ['Segnali',count(live.signals)],['Blocchi',count(live.blocked)]]);
      if (live.reason) item.append(node('p','brief thin',live.reason));
    }
    if (archive?.feed) {
      const item = card(grid,'research-card');
      const details = [daySpan(archive.first_day,archive.last_day),feedLabel(archive.feed)].filter(Boolean);
      item.append(node('h2','','Archivio di mercato'),node('p','muted',details.join(' · ')));
      researchMetrics(item,[['Barre al minuto',count(archive.bars)],['Barre giornaliere',count(archive.daily_bars)],['Quotazioni',count(archive.quotes)]]);
    }
    if (earnings?.checked_at) {
      const item = card(grid,'research-card');
      item.append(node('h2','','Trimestrali'),node('p','muted','Calendario indicativo Nasdaq'));
      for (const event of earnings.events || []) {
        item.append(node('p','thin',`${event.symbol} · ${event.day} · ${event.timing}`));
      }
      if (!earnings.events?.length) item.append(node('p','muted thin','Nessun evento per i titoli seguiti nelle date disponibili.'));
      if (!earnings.complete) item.append(node('p','muted thin',`Date consultate: ${earnings.days} su ${earnings.requested_days}.`));
    }
    for (const [label, report] of [['Replay storico',replay],['Verifica bid/ask',quoteReplay]]) {
      if (!report?.status || (report === quoteReplay && replay?.mode === 'archived_quotes')) continue;
      const item = card(grid,'research-card research-wide');
      const details = [daySpan(report.from,report.to),feedLabel(report.feed),replayModes[report.mode] || report.mode].filter(Boolean);
      const head = node('div','card-top');
      head.append(node('h2','',label),pill(replayStatuses[report.status] || report.status,'blue'));
      item.append(head,node('p','muted',details.join(' · ')));
      if (report.books?.length) evidenceTable(item,'Risultati del replay',report.books.map(book => ({...book,net:book.net_pct ?? book.net})));
      else item.append(node('p','muted thin','Risultati in attesa.'));
    }
    if (judge) {
      const item = card(grid,'research-card research-wide');
      item.append(node('h2','','Valutazione per il Base'));
      for (const entry of judge.books || []) {
        const row = node('div','thin research-entry'), head = node('div','card-top');
        head.append(node('h3','',entry.label || bookLabel(entry.id)));
        if (typeof entry.eligible === 'boolean') head.append(pill(entry.eligible ? 'Idoneo' : 'Requisiti mancanti',entry.eligible ? 'blue' : 'amber'));
        row.append(head);
        researchMetrics(row,[['Netto',pct(entry.net)],['Calo max',drawdownPct(entry.drawdown)],['Sedute',count(entry.sessions)],
          ['Chiusure',count(entry.closed)],['Risultato chiuso',usd(entry.pnl)]]);
        if (entry.reason) row.append(node('p','muted',entry.reason));
        if (entry.exits?.closed) {
          researchMetrics(row,[['Uscite a stop',count(entry.exits.stops)],['Di cui trailing',count(entry.exits.trails)],
            ['Overnight chiusi',count(entry.exits.overnight)],['Netto overnight',usd(entry.exits.overnight_pnl)]]);
        }
        if (entry.benchmark) {
          const benchmark = entry.benchmark;
          const match = node('div','research-benchmark');
          match.append(node('h4','','Benchmark SPY'));
          researchMetrics(match,[['Chiusure abbinate',count(benchmark.closed)],['Strategia',usd(benchmark.pnl)],
            ['SPY',usd(benchmark.spy_pnl)],['Differenza',usd(benchmark.edge)]]);
          row.append(match);
        }
        item.append(row);
      }
      if (!judge.books?.length) item.append(node('p','muted thin','Valutazioni in attesa.'));
      if (judge.pairs?.length) {
        const paired = node('div','thin research-entry');
        paired.append(node('h3','','Confronti sulle stesse sedute'));
        for (const pair of judge.pairs) {
          const row = node('div','research-pair');
          const delta = Number.isFinite(pair.delta) ? (pair.delta > 0 ? '+' : '') + fmt(pair.delta) + ' p.p.' : 'Campione insufficiente';
          row.append(node('h4','',pair.label),node('p','muted',bookLabel(pair.right) + ' − ' + bookLabel(pair.left)));
          researchMetrics(row,[['Sedute in comune',count(pair.sessions)],['Differenza di rendimento',delta]]);
          paired.append(row);
        }
        item.append(paired);
      }
    }
    if (agents?.length) {
      const item = card(grid,'research-card research-wide');
      item.append(node('h2','','Agenti di ricerca'));
      for (const agent of agents) {
        const row = node('div','thin card-top'), info = node('div');
        const details = [agentKinds[agent.kind] || agent.kind,agent.version ? 'Versione ' + agent.version : ''].filter(Boolean);
        info.append(node('h3','',agent.name),node('p','muted',details.join(' · ')));
        row.append(info);
        if (agent.active !== undefined) row.append(pill(isInactive(agent) ? 'Inattivo' : 'Attivo'));
        item.append(row);
      }
    }
  }

  function lab() {
    const active = state.books.filter(b => b.id !== 'base' && !isInactive(b));
    const closed = state.books.filter(b => b.id !== 'base' && isInactive(b));
    const day = active.find(b=>b.id==='lab_day'), overnight = active.find(b=>b.id==='lab_overnight');
    const wrapper = node('div','lab-grid');
    view.append(wrapper);
    const list = node('div','stack');
    wrapper.append(list);
    const append = (dest,b) => {
      const e = state.evidence[b.id] || {};
      const end = node('div','lab-card-summary');
      end.append(node('span','change ' + tint(e.net_return_pct),pct(e.net_return_pct)));
      chart(end,b,true);
      const body = disclosure(dest,'book-'+b.id,b.label,
        usd(b.equity) + ' · ' + (b.positions === 1 ? '1 posizione' : b.positions + ' posizioni'),
        end);
      body.parentElement.classList.add('lab-book');
      const bookHead = node('div','card-top');
      bookHead.append(node('p','muted','Liquidità ' + usd(b.cash) + ' · calo dal picco ' + drawdownPct(e.drawdown_pct)));
      fee(bookHead);
      body.append(bookHead);
      chart(body,b);
      const connection = node('p','desk-network muted');
      connection.dataset.deskNetwork = '';
      body.append(connection);
      if (usesTrail(b.stop_kind)) body.append(node('p','muted','Le posizioni usano uno stop dinamico.'));
      const holdings = node('div','stack book-details');
      const fills = state.fills.filter(f=>f.book === b.id);
      positions(holdings,state.positions.filter(p=>p.book === b.id));
      closedPositions(holdings,fills);
      collaborators(holdings,b.id);
      body.append(holdings);
      title(body,'Ultime operazioni');
      tradeList(body,fills);
    };
    for (const b of active) append(list,b);
    if (!active.length) empty(list,'Nessun portafoglio attivo','Le strategie in prova appariranno qui.');
    if (day && overnight) comparison(wrapper,day,overnight);
    candidatePipeline(view);
    if (active.length) {
      const portfolio = card(view,'compare portfolio-comparison');
      portfolio.append(node('h2','','Confronto portafogli'),node('p','muted','Paper trading dall’avvio, al netto dei costi della simulazione.'));
      evidenceTable(portfolio,'Portafogli del Lab',active.map(book => {
        const evidence = state.evidence[book.id] || {};
        return {label:book.label, id:book.id, net:evidence.net_return_pct, drawdown:evidence.drawdown_pct,
          closed:evidence.closed,sessions:evidence.sessions};
      }));
    }
    if (state.research) researchEvidence(view,state.research);
    if (closed.length) {
      title(view,'Archivio esperimenti');
      const older = node('div','stack');
      view.append(older);
      for (const b of closed) append(older,b);
    }
  }

  function diary() {
    if (!state.reports.length) return empty(view,'Ancora nessun giro','I prossimi aggiornamenti dell’agente appariranno qui e nella chat Telegram.');
    const list = node('div','stack');
    view.append(list);
    for (const [i,row] of state.reports.entries()) {
      const data = reportBody(row);
      const body = disclosure(list,'report-'+row.id,kinds[row.kind] || row.kind,when(row.at),i === 0 ? pill('Ultimo','blue') : null,i === 0);
      body.append(node('p','brief',data.brief || 'Nessuna nota per questo giro.'));
      for (const [name,text] of Object.entries(data.analysts || {})) {
        const details = node('details','line-item');
        const summary = node('summary','row');
        summary.append(node('strong','',name),node('span','chevron','›'));
        const key = 'role-'+row.id+'-'+name;
        details.open = expanded.get(key) || false;
        summary.addEventListener('click',()=>expanded.set(key,!details.open));
        details.append(summary,node('p','brief',text));
        body.append(details);
      }
      if (data.news?.length) {
        const details = node('details','line-item'), summary = node('summary','row'), items = node('ul','sources');
        summary.append(node('strong','','Fonti'),node('span','chevron','›'));
        const key = 'sources-'+row.id;
        details.open = expanded.get(key) || false;
        summary.addEventListener('click',()=>expanded.set(key,!details.open));
        for (const entry of data.news.slice(0,8)) {
          const item = node('li');
          item.append(node('span','source-name',entry.source));
          try {
            const link = new URL(entry.url);
            if (link.protocol !== 'https:') throw new Error();
            const a = node('a','',entry.title); a.href = link.href; a.target = '_blank'; a.rel = 'noopener noreferrer'; item.append(a);
          } catch { item.append(node('span','',entry.title)); }
          items.append(item);
        }
        details.append(summary,items);
        body.append(details);
      }
    }
    jump(view,'Vedi tutti i risvegli','wakes');
  }

  function wakes() {
    const upcoming = scheduled(), previous = state.wakes.filter(w=>!upcoming.includes(w)).sort((a,b)=>b.due-a.due);
    const allow = Boolean(tg?.initData && cancelWake);
    const wakeRow = (dest,w) => {
      const item = card(dest), top = node('div','card-top'), tone = w.status === 'awaiting_price' ? 'amber' : w.status === 'failed' ? 'red' : '';
      top.append(node('h3','',kinds[w.kind] || w.kind),pill(wakeLabels[w.status] || w.status,tone));
      item.append(top,node('p','muted',moment(w.due)));
      if (w.symbol) item.append(node('p','brief',w.symbol + ' sopra ' + usd(w.trigger)));
      if (w.kind === 'followup') item.append(node('p','brief',w.reason));
      if (allow && ['pending','awaiting_price'].includes(w.status)) {
        const waiting = pending.has(w.id);
        const control = node('div','row thin');
        const hint = node('span','muted',waiting ? 'In attesa della conferma' : '');
        const action = button(waiting ? 'Inviato' : 'Annulla','cancel',async () => {
          if (!await confirmCancel()) return;
          pending.set(w.id,now());
          action.disabled = true;
          hint.textContent = 'Invio in corso…';
          try {
            await cancelWake(w.id);
            hint.textContent = 'In attesa della conferma';
            feedback.textContent = 'Richiesta di annullamento inviata.';
          } catch {
            pending.delete(w.id);
            action.disabled = false;
            hint.textContent = 'Connessione non disponibile. Riprova.';
          }
        });
        if (waiting) action.disabled = true;
        control.append(hint,action);
        item.append(control);
      }
    };
    const next = node('div','stack');
    view.append(next);
    for (const w of upcoming.slice(0,15)) wakeRow(next,w);
    if (!upcoming.length) empty(next,'Nessun risveglio in coda','Vedrai qui sia i giri fissi sia i controlli fissati dall’agente.');
    if (previous.length) {
      title(view,'Storico');
      const log = node('div','stack');
      view.append(log);
      for (const w of previous.slice(0,18)) wakeRow(log,w);
    }
  }

  function draw() {
    for (const b of nav.children) {
      if (b.dataset.page === screen) b.setAttribute('aria-current','page');
      else b.removeAttribute('aria-current');
    }
    if (!state) return;
    view.replaceChildren();
    if (screen === 'today') {
      page('Oggi','Azioni USA',fullDay.format(Date.now()));
      today();
    }
    if (screen === 'base') { page('Base'); basePage(); }
    if (screen === 'lab') { page('Lab','Strategie in prova'); lab(); }
    if (screen === 'diary') { page('Diario','La voce dell’agente','Giri, decisioni e fonti.'); diary(); }
    if (screen === 'wakes') {
      view.append(button('‹  Oggi','back',()=>show('today')));
      page('Risvegli','Agenda del desk','Prossimi controlli e storico, in ora italiana.');
      wakes();
    }
    status();
  }
  function show(to) {
    if (!state || screen === to) return;
    screen = to;
    draw(); window.scrollTo(0,0);
    view.querySelector('h1')?.focus({preventScroll:true});
    tg?.HapticFeedback?.selectionChanged?.();
  }
  for (const [key,icon,label] of pages) {
    const b = button(undefined,'tab',()=>show(key));
    b.dataset.page = key;
    const sign = node('span','tab-icon',icon); sign.setAttribute('aria-hidden','true');
    b.append(sign,node('span','',label)); nav.append(b);
  }
  document.getElementById('schedule-link').onclick = () => show('wakes');
  draw();

  function status() {
    if (!state) return;
    const age = now()-state.relay_at;
    const phase = state.state?.market;
    const lag = fallback || age > 125;
    market.textContent = lag ? 'Dati · ' + clock.format(state.relay_at*1000) : phases[phase] || 'In preparazione';
    market.title = 'Ultimo aggiornamento ' + when(state.relay_at) + ' · ' + (state.state?.feed || 'feed sconosciuto').toUpperCase();
    market.previousElementSibling.className = 'market-dot' + (lag || ['data_error','no_fresh_quotes'].includes(phase) ? ' warn' : phase === 'open' ? ' open' : '');
    const connection = fallback ? 'Canale di riserva' : lag ? 'Dati in attesa di aggiornamento' : 'Dati ricevuti';
    for (const el of view.querySelectorAll('[data-desk-network]')) {
      el.textContent = connection + ' · ' + when(state.relay_at);
      el.classList.toggle('connection-lag',lag);
    }
  }
  window.EquityUI = {
    receive(next, reserve, action) {
      if (!next?.paper || !Array.isArray(next.books) || !Array.isArray(next.positions) ||
          !Array.isArray(next.fills) || !Array.isArray(next.wakes) || !Array.isArray(next.reports) || !next.evidence) return;
      const equal = state && JSON.stringify({...state,relay_at:0}) === JSON.stringify({...next,relay_at:0});
      const changeControls = !!cancelWake !== !!action;
      state = next; fallback = reserve; cancelWake = action;
      let updated = false;
      for (const [id,at] of pending) {
        const wake = state.wakes.find(w=>w.id === id);
        if (wake?.status === 'cancelled') feedback.textContent = 'Risveglio annullato.';
        if (wake && !['pending','awaiting_price'].includes(wake.status) || now()-at >= 70) {
          pending.delete(id); updated = true;
        }
      }
      if (!equal || changeControls || updated) draw();
      else status();
    },
    controls(action) {
      const changed = Boolean(cancelWake) !== Boolean(action);
      cancelWake = action;
      if (changed && screen === 'wakes') draw();
    },
    connecting(message, showBot = false) {
      if (state) return;
      const text = document.getElementById('connection');
      if (text) text.textContent = message;
      document.getElementById('open-bot').hidden = !showBot;
    },
    status,
  };
})();
