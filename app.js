(() => {
  const tg = window.Telegram?.WebApp;
  const view = document.getElementById('view');
  const market = document.getElementById('market-state');
  const nav = document.querySelector('.tabs');
  const feedback = document.getElementById('feedback');
  const pages = [['today','⌂','Oggi'], ['base','▤','Base'], ['lab','⊞','Lab'], ['diary','≡','Diario']];
  const numbers = new Intl.NumberFormat('it-IT', {minimumFractionDigits:2, maximumFractionDigits:2});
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
  let state, fallback = false, screen = 'today', cancelWake;
  const expanded = new Map(), pending = new Map();
  const now = () => Math.floor(Date.now()/1000);
  const fmt = value => Number.isFinite(value) ? numbers.format(value) : '—';
  const usd = value => Number.isFinite(value) ? fmt(value) + ' USD' : '—';
  const pct = value => Number.isFinite(value) ? percent.format(value/100) : '—';
  const count = value => Number.isFinite(value) ? quantity.format(value) : '—';
  const drawdownPct = value => Number.isFinite(value) ? pct(-Math.abs(value)) : '—';
  const tint = value => value > 0 ? 'positive' : value < 0 ? 'negative' : 'neutral';
  const isInactive = entry => entry.active === 0 || entry.active === false;
  const usesTrail = value => value === 'trailing' || value === 'dynamic';
  const feedLabel = name => typeof name === 'string' ? name.toUpperCase() : '';
  const daySpan = (first, last) => first && last && first !== last ? first + ' → ' + last : first || last;
  const when = ts => ts ? date.format(ts*1000) + ' · ' + clock.format(ts*1000) : '—';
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
    section.append(node('p','eyebrow',kicker),h,node('p','subtitle',description));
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

  const scheduled = () => (state.wakes || []).filter(w => ['pending','awaiting_price','running'].includes(w.status))
    .sort((a,b) => a.due-b.due);
  const bookLabel = id => state.books.find(b=>b.id === id)?.label || id;
  const confirmCancel = () => new Promise(resolve => {
    try {
      if (tg?.showConfirm) { tg.showConfirm('Annullare questo risveglio?',resolve); return; }
    } catch {}
    resolve(window.confirm('Annullare questo risveglio?'));
  });

  function positions(parent, items, compact = false) {
    if (!items.length) return empty(parent,'Nessuna posizione aperta','Le prossime operazioni simulate appariranno qui.');
    const panel = card(parent);
    for (const [i,p] of items.entries()) {
      const row = node('div',i ? 'line-item' : '');
      const head = node('div','row');
      head.append(node('strong','asset',p.symbol));
      if (p.overnight) head.append(pill(state.state?.market === 'closed' ? 'Overnight' : 'Può restare overnight','amber'));
      row.append(head);
      if (compact) row.append(node('p','muted',bookLabel(p.book)));
      const metrics = node('div','position-data');
      const trailing = usesTrail(p.stop_kind);
      const stats = [['Azioni',count(p.quantity)],['Ingresso',usd(p.price)],
        [trailing ? 'Stop dinamico' : 'Stop',usd(p.stop)]];
      if (trailing && Number.isFinite(p.peak)) stats.push(['Massimo',usd(p.peak)]);
      for (const [label,value] of stats) {
        const detail = node('span','',label + ' ');
        detail.append(node('b','num',value));
        metrics.append(detail);
      }
      row.append(metrics);
      if (p.thesis) row.append(node('p','brief thin',p.thesis));
      panel.append(row);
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
    const panel = node('div','home-grid');
    const hero = card(panel,'hero');
    const label = node('div','card-top');
    label.append(node('span','eyebrow-tag','Ultimo giro'), node('span','meta',when(latest?.at)));
    hero.append(label,node('h2','',latest ? (kinds[latest.kind] || latest.kind) : 'Il diario è in attesa'));
    hero.append(node('p','brief',text ? draft(text,240) : 'Il primo aggiornamento dell’agente apparirà qui dopo un risveglio.'));
    jump(hero,'Leggi il diario','diary');
    const quick = node('div','two');
    panel.append(quick);
    const nightCount = state.positions.filter(p=>p.overnight).length;
    const change = state.evidence[base?.id]?.net_return_pct;
    const tiles = [
      ['Portafoglio Base',usd(base?.equity),Number.isFinite(change) ? pct(change) + ' dal via' : 'Rendimento in attesa','base'],
      ['Prossimo risveglio',next ? (next.status === 'running' ? 'In corso' : moment(next.due)) : 'Nessuno',next ? kinds[next.kind] || next.kind : 'Apri il calendario','wakes'],
    ];
    for (const [label,value,hint,to] of tiles) {
      const tile = button(undefined,'card quick',() => show(to));
      const heading = node('span','quick-label',label);
      heading.append(node('span','chevron','↗'));
      tile.append(heading,node('div','quick-value num' + (to === 'wakes' ? ' quick-time' : ''),value),node('div','quick-caption',hint));
      quick.append(tile);
    }
    view.append(panel);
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
    const row = node('div','row section-title');
    row.append(node('h2','','Posizioni aperte'));
    if (nightCount) row.append(pill(nightCount + (state.state?.market === 'closed' ? ' overnight' : ' con overnight'), 'amber'));
    view.append(row);
    positions(view,state.positions,true);
  }

  function tradeList(parent, fills) {
    if (!fills.length) { parent.append(node('p','muted','Nessun eseguito registrato.')); return; }
    for (const f of fills.slice(0,12)) {
      const item = node('div','line-item'), heading = node('div','row');
      heading.append(node('strong','','' + f.symbol + ' · ' + (f.side === 'buy' ? 'Acquisto' : 'Vendita')),
        node('span','num ' + tint(f.pnl),f.pnl == null ? usd(f.price) : (f.pnl > 0 ? '+' : '') + usd(f.pnl)));
      item.append(heading,node('p','muted',when(f.at) + ' · ' + quantity.format(f.quantity) + ' azioni a ' + usd(f.price)),
        node('p','brief',f.why));
      parent.append(item);
    }
  }

  function basePage() {
    const b = state.books.find(x=>x.id === 'base');
    if (!b) return empty(view,'Base non disponibile','Attendi il prossimo aggiornamento dei portafogli.');
    const e = state.evidence[b.id] || {};
    const money = card(view,'hero');
    money.append(node('span','eyebrow-tag','Valore virtuale'));
    const amount = node('p','book-amount num',fmt(b.equity));
    amount.append(node('span','coin','USD'));
    money.append(amount,node('p','change ' + tint(e.net_return_pct),pct(e.net_return_pct) + ' dall’avvio'));
    const metrics = node('div','book-extra thin');
    const allCash = b.cash === b.equity && b.positions === 0;
    metrics.append(node('p','muted',allCash ? 'Tutto in liquidità' : 'Liquidità ' + usd(b.cash)),
      node('p','muted',b.positions === 1 ? '1 posizione aperta' : b.positions + ' posizioni aperte'));
    money.append(metrics);
    if (b.kind === 'base') money.append(node('p','brief thin','Le strategie entrano qui dopo la valutazione nel Lab.'));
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
    const holdings = state.positions.filter(p=>p.book === 'base');
    if (holdings.length) { title(view,'Posizioni Base'); positions(view,holdings); }
    title(view,'Registro operazioni');
    tradeList(disclosure(view,'base-fills','Ultimi eseguiti','Paper trading'),state.fills.filter(f=>f.book === 'base'));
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
    if (day && overnight) comparison(wrapper,day,overnight);
    const list = node('div','stack');
    wrapper.append(list);
    const append = (dest,b) => {
      const e = state.evidence[b.id] || {};
      const body = disclosure(dest,'book-'+b.id,b.label,
        usd(b.equity) + ' · ' + (b.positions === 1 ? '1 posizione' : b.positions + ' posizioni'),
        node('span','change ' + tint(e.net_return_pct),pct(e.net_return_pct)));
      body.append(node('p','muted','Liquidità ' + usd(b.cash) + ' · calo dal picco ' + drawdownPct(e.drawdown_pct)));
      if (usesTrail(b.stop_kind)) body.append(node('p','muted','Le posizioni usano uno stop dinamico.'));
      const holdings = state.positions.filter(p=>p.book === b.id);
      if (holdings.length) { title(body,'Posizioni'); positions(body,holdings); }
      title(body,'Ultime operazioni');
      tradeList(body,state.fills.filter(f=>f.book === b.id));
    };
    for (const b of active) append(list,b);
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
      page('Oggi','Azioni USA',fullDay.format(Date.now()) + ' · Agg. ' + clock.format(state.relay_at * 1000));
      today();
    }
    if (screen === 'base') { page('Base','Portafoglio principale','Qui entrano le strategie validate.'); basePage(); }
    if (screen === 'lab') { page('Lab','Strategie in prova','Portafogli separati, tutti su carta.'); lab(); }
    if (screen === 'diary') { page('Diario','La voce dell’agente','Giri, decisioni e fonti.'); diary(); }
    if (screen === 'wakes') {
      view.append(button('‹  Oggi','back',()=>show('today')));
      page('Risvegli','Agenda del desk','Prossimi controlli e storico, in ora italiana.');
      wakes();
    }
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
      status();
      if (!equal || changeControls || updated) draw();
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
