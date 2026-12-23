/* Equity Desk, copia dell'app nuova: il traduttore.
   Traduci(stato, opz) prende lo stato così come lo manda il desk (quello che oggi arriva a Desk.ricevi) e restituisce i dati (D)
   nella forma che legge pezzi.js con Proto.app(D, { modello: 'oggetti', corsie: true }). A ogni chiamata D è nuovo; lo stato non viene toccato.
   opz.comandi (oppure opz.collegato): true se l'app può mandare comandi al bot. Va caricato dopo motore.js e parole.js.
   Regole di questo file:
   - niente è stimato: quello che il desk non manda resta null (o vuoto) e lo dice LEGGIMI.md;
   - i soldi sono quelli del desk, in euro. pezzi.js conta i soldi dai prezzi, quindi qui il prezzo di un titolo è in euro: quanto vale un'azione per il desk
     (valore diviso azioni) e quanto è costata (valore meno guadagno, diviso azioni). I prezzi in dollari restano scritti a parole, come nell'app di oggi;
   - la riga del fondo (st.resaVera) e quella dei soldi di nessuna strategia (D.resaLiberi) sono contate per differenza: il totale del desk meno le altre righe,
     come fa l'app di oggi per i «Soldi non assegnati». Così ogni totale è quello del desk, al centesimo;
   - le frasi sono quelle dell'app di oggi (app.js), con «conto» al posto di «Base» e «in prova» al posto di «Lab», come nel prototipo. */
(() => {
  const { ar, num, eur, pct, esc } = Proto;
  const MESE = 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' '), MESI = 'gen feb mar apr mag giu lug ago set ott nov dic'.split(' '), SETT = 'domenica lunedì martedì mercoledì giovedì venerdì sabato'.split(' ');
  const PC = ['oggi', 'sett', 'tutto'], due = n => String(n).padStart(2, '0');
  const Dt = g => new Date(g.length > 10 ? g : g + 'T12:00:00'), sec = g => Math.round(new Date(g).getTime() / 1000);   /* le date, lette come le legge l'app di oggi */
  const maius = t => t ? t[0].toUpperCase() + t.slice(1) : '', minus = t => t ? t[0].toLowerCase() + t.slice(1) : '', quante = (n, uno, tanti) => n + ' ' + (n === 1 ? uno : tanti);
  const il = g => { const d = Dt(g); return (d.getDate() === 1 ? '1°' : d.getDate()) + ' ' + MESE[d.getMonth()]; };   /* «11 dicembre» */
  const breve = g => { const d = Dt(g); return d.getDate() + ' ' + MESI[d.getMonth()]; };                              /* «11 dic» */
  const dopoIl = g => il(g).replace(/^(8|11) /, 'giorno $1 ');   /* per le frasi che scrivono «il» o «dal» davanti alla data: «dal giorno 11 dicembre», non «dal 11» */
  const conGiorno = g => SETT[Dt(g).getDay()] + ' ' + il(g);                                                           /* «venerdì 11 dicembre» */
  const ore = q => { const d = Dt(q); return due(d.getHours()) + ':' + due(d.getMinutes()); };
  const slug = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');   /* gli indirizzi dell'app: solo lettere, cifre, trattini */
  const dentro = (k, gg) => k === 'tutto' || (k === 'oggi' ? gg === 0 : gg < 7);   /* la stessa regola di pezzi.js: un fatto di gg giorni fa cade nel periodo k? */
  const tot = (v, f) => v.reduce((s, x) => s + (f(x) ?? 0), 0), ultimo = v => v[v.length - 1];
  const GIRI = { mattina: 'Riassunto del mattino', piano: "Acquisti, prima dell'apertura", chiusura: 'Controllo della sera', domenica: 'Esame delle strategie', sveglia: "Sveglia messa dall'AI" };
  const TIPI = { mattina: 'Mattina', piano: 'Prima della Borsa', chiusura: 'Sera', sveglia: 'Sveglia', domenica: 'Domenica', ricerca: 'Allenamento' };

  window.Traduci = (stato, opz = {}) => {
    const S = stato, b = S && S.base, F = window.PAROLE, W = F.parole;
    if (!b || !b.serie || !b.serie.length || !S.mercato || !Array.isArray(S.lab)) throw new Error('Stato del desk incompleto: mancano il conto, il mercato o le strategie in prova.');
    const comandi = !!(opz.comandi ?? opz.collegato), adesso = Date.now(), dubbi = [];
    /* quando il desk ha fatto i conti: come nell'app di oggi il più vecchio fra calcolo e spedizione; l'esempio ha solo «visto» */
    const letto = Math.min(S.relay_at ?? Infinity, S.letto_at ?? S.relay_at ?? Infinity), ora = Number.isFinite(letto) ? letto : S.visto ?? Math.round(adesso / 1000);
    const mezzo = t => new Date(t).setHours(12, 0, 0, 0), fa = g => Math.max(0, Math.round((mezzo(ora * 1000) - mezzo(Dt(g))) / 864e5));   /* quanti giorni fa, contati da quando sono i dati */
    const giornoDi = q => { const n = Math.round((mezzo(Dt(q)) - mezzo(adesso)) / 864e5); return n === 0 ? 'oggi' : n === 1 ? 'domani' : SETT[Dt(q).getDay()]; };

    /* ---- le tre finestre del desk (oggi, 7 giorni, dall'inizio) e quanto ha fatto un conto in ognuna: le stesse regole di app.js (punti, corto, euro, nelPeriodo).
       Una differenza voluta: app.js per i 7 giorni prende la linea di oggi quando ha più punti di quella della settimana, e la sera mostra così i numeri di oggi. Qui la settimana resta la settimana ---- */
    const finestre = x => { const o = (x.oggi && x.oggi.linea) || [], w = (x.settimana || []).length > 1 ? x.settimana : o, nato = (x.serie.find(r => /^\d/.test(r[0])) || [])[0] || (x.oggi && x.oggi.giorno);
      const corto = !!nato && Dt(nato) > ora * 1000 - 7 * 864e5;   /* partita da meno di 7 giorni: «7 giorni» vuol dire dall'inizio */
      return { oggi: o.length ? o : x.serie, sett: corto || !w.length ? x.serie : w, tutto: x.serie, corto, nato }; };
    /* i soldi aggiunti a una strategia dopo la partenza (aumenti) non sono guadagno. Il desk riscrive la storia in scala, giusta in percentuale ma non in euro.
       Qui ogni punto torna in euro con la regola di euro() in app.js: «quanto vale adesso, meno quanto ha guadagnato da allora». Vale anche per l'S&P 500: gli stessi soldi, messi lì negli stessi giorni.
       Così il numero, la linea e il confronto parlano dello stesso periodo e degli stessi soldi. st.perc resta la percentuale del desk, che non conta i versamenti */
    const dopo = (x, q, inMezzo) => { const g = q === 'apertura' || /^\d\d:/.test(q) ? x.oggi.giorno : q.slice(0, 10);   /* in mezzo a una linea, un punto del giorno stesso dell'aggiunta viene dopo: la Borsa era già aperta */
      return q === 'adesso' ? [] : (x.aumenti || []).filter(([a]) => q === 'inizio' || (q.length === 10 || (inMezzo && q !== 'apertura') ? g < a : g <= a)); };
    const inEuro = (v, au) => v / au.reduce((s, a) => s * a[2], 1) + au.reduce((s, a) => s + a[1], 0);
    const periodo = (x, v) => { const [q, da, metro] = v[0], au = dopo(x, q);
      return { g: ar(x.vale - inEuro(da, au)), perc: (x.vale / da - 1) * 100, rif: (ultimo(x.serie)[2] / inEuro(metro, au) - 1) * 100 }; };
    const periodi = (x, f) => { const p = Object.fromEntries(PC.map(k => [k, periodo(x, f[k])])); p.tutto.g = ar(x.vale - x.soldi); return p; };
    /* le righe di una finestra [quando, conto, metro] diventano [secondi, conto, metro]; l'ultimo punto è il valore di adesso, come nell'app di oggi.
       shortcut: le ore del desk sono lette come ore del telefono, e nessun punto va oltre l'ora dei dati. Con il telefono su un altro fuso l'asse del giorno si sposta: servirà l'ora di Roma */
    const tempo = (q, x) => q === 'adesso' ? ora : Math.min(ora - 1, /^\d\d:\d\d$/.test(q) ? sec(x.oggi.giorno + 'T' + q) : q.length > 10 ? sec(q) : sec(q + 'T22:00'));
    const righe = (v, x) => { const t = v.map(([q]) => q === 'inizio' || q === 'apertura' ? null : tempo(q, x)), r = v.map((p, i) => { const au = dopo(x, p[0], i > 0); return [t[i] ?? (t[i + 1] ?? ora) - (p[0] === 'apertura' ? 300 : 86400), inEuro(p[1], au), inEuro(p[2], au)]; });
      if (ultimo(v)[0] === 'adesso') ultimo(r)[1] = x.vale; else r.push([Math.max(ora, ultimo(r)[0] + 1), x.vale, ultimo(x.serie)[2]]);
      return r; };
    const curve = (x, f) => ({ oggi: righe(f.oggi, x), sette: righe(f.sett, x), tutto: righe(f.tutto, x) });

    /* ---- il mercato: l'S&P 500 contro la sua media di 200 giorni. La linea del desk ha un punto ogni quattro sedute circa, per un anno ---- */
    const m = S.mercato, linea = [...(m.linea || []), ['adesso', m.ora, m.media]], su = m.ora > m.media;
    const semaforo = S.mercato_sale ? "<b>Via libera: il mercato sale.</b> L'S&P 500 è sopra la sua media di 200 giorni: le strategie che seguono la corsa possono comprare."
      : su ? "<b>Compra quando il mercato risale.</b> L'S&P 500 ha appena ripassato la sua media di 200 giorni. Se chiude sopra, domani si ricomincia a comprare."
      : `<b>Compra quando il mercato risale.</b> L'S&P 500 è sotto la sua media di 200 giorni. Quando risale di un altro ${num((m.media / m.ora - 1) * 100, 1)}%, ricomincia a comprare. Intanto quei soldi stanno sull'S&P 500.`;
    /* un mese, tre mesi, un anno: si parte dal punto della linea più vicino a quella data, se non dista più di quattro giorni; altrimenti il periodo resta vuoto */
    const daGiorni = n => { const t0 = ora * 1000 - n * 864e5; let i = -1, vicino = 4 * 864e5; (m.linea || []).forEach((r, j) => { const d = Math.abs(Dt(r[0]) - t0); if (d <= vicino) { vicino = d; i = j; } }); return i < 0 ? null : linea.slice(i); };
    const indice = { n: 'S&P 500', tipo: 'Indice', p: m.ora, c: [S.spy_oggi ?? null, null, null, null, null], manca: true, indice: true, serie: {} }, medie = {};
    [['m', 30], ['t', 91], ['a', 365]].forEach(([k, n], i) => { const v = daGiorni(n); if (v && v.length > 1) { indice.c[i + 2] = (m.ora / v[0][1] - 1) * 100; indice.serie[k] = v.map(r => r[1]); medie[k] = v.map(r => r[2]); } });
    /* oggi e 7 giorni: il metro del conto (gli stessi soldi sull'S&P 500) si muove come l'indice, punto per punto. Oggi dà anche la linea: in giornata la media di 200 giorni è un numero solo.
       Per i 7 giorni c'è solo il numero: la media giorno per giorno il desk non la manda, e senza quella la schermata «Mercato» di pezzi.js ne disegnerebbe una inventata */
    const fb = finestre(b), metro = ultimo(b.serie)[2], og = b.oggi && b.oggi.linea;
    if (og && og.length > 1) { indice.c[0] ??= (metro / og[0][2] - 1) * 100; indice.serie.g = [...og.map(p => m.ora * p[2] / metro), m.ora]; medie.g = indice.serie.g.map(() => m.media); }
    if (!fb.corto && (b.settimana || []).length > 1) indice.c[1] = (metro / fb.sett[0][2] - 1) * 100;

    /* ---- le strategie: quelle del conto che sono partite, poi quelle in prova. Chi deve ancora entrare nel conto sta fra le decisioni (daTe) ---- */
    const base = b.strategie || [], idDi = x => (x.gruppo === 'base' ? 'c-' : 'p-') + slug(x.nome);
    const fonte = [...base.filter(x => x.partita), ...S.lab.filter(x => { const ok = x.serie && x.serie.length && x.vale > 0 && x.soldi > 0; if (!ok) dubbi.push(`«${x.nome}» in prova non ha ancora un conto: non è nell'elenco.`); return ok; })];
    const prossimi = (S.prossimi || []).filter(x => Dt(x.q) > adesso), giro = prossimi[0];

    /* ---- i titoli in mano: prezzo in euro per azione (lo dà la posizione più grande, che è la più precisa). Dei titoli venduti il desk non manda più il prezzo ---- */
    const A = { SPY: indice }, tre = tr => tr && tr.length > 1 ? (ultimo(tr) / tr[0] - 1) * 100 : null, inMano = fonte.flatMap(x => x.titoli || []);
    for (const t of [...inMano].sort((p, q) => q.q - p.q)) A[t.s] ||= { n: t.n, tipo: t.settore || 'Settore non mandato', p: t.v / t.q, manca: true, c: [null, null, null, null, null],
      /* le mosse in dollari (cu, fatto come c): tr sono 28 prezzi in dollari sulle ultime 63 sedute, dal più vecchio; tr[27] è adesso, tr[25] cinque sedute fa, tr[18] ventuno, tr[0] sessantatré.
         Valgono solo con 28 punti. Un anno non arriva. Restano fuori da c, che è in euro e serve ai conti */
      ...(t.tr && t.tr.length === 28 ? { cu: [null, (t.tr[27] / t.tr[25] - 1) * 100, (t.tr[27] / t.tr[18] - 1) * 100, (t.tr[27] / t.tr[0] - 1) * 100, null] } : {}),
      ...(t.conti ? { conti: 'circa ' + il(t.conti) } : {}), ...(t.prev ? { prev: esc(t.prev) } : {}),
      azienda: [['Prezzo in dollari', num(t.ora, 2) + ' $'], ...(tre(t.tr) == null ? [] : [['Negli ultimi 3 mesi, in dollari', pct(tre(t.tr))]]),
        ...(t.b && t.b.ricavi_pct != null ? [['Vendite, su un anno fa', pct(t.b.ricavi_pct)]] : []), ...(t.b && t.b.utile_sorpresa != null ? [['Utile', t.b.utile_sorpresa > 1 ? 'Molto sopra il solito' : t.b.utile_sorpresa > 0 ? 'Sopra il solito' : 'Sotto il solito']] : [])] };
    /* la mossa da ieri, come la scrive l'app di oggi: guadagno di oggi sul valore di ieri. La dà la posizione comprata da più tempo */
    for (const t of [...inMano].sort((p, q) => fa(q.dal) - fa(p.dal))) if (A[t.s].c[0] == null && t.oggi != null && t.v - t.oggi) A[t.s].c[0] = t.oggi / (t.v - t.oggi) * 100;
    for (const t of inMano) if (Math.abs(t.q * A[t.s].p - t.v) > .011) dubbi.push(`${t.s}: il desk conta la stessa azione a prezzi diversi in due portafogli (${eur(t.v / t.q)} e ${eur(A[t.s].p)}).`);
    for (const x of fonte) for (const c of x.chiuse || []) A[c.s] ||= { n: c.n, tipo: 'Venduto', p: null, manca: true, c: [null, null, null, null, null] };
    /* quello che pezzi.js conterà per una posizione, con le sue stesse regole (gu, in conti): così il fondo, contato per differenza, fa tornare ogni totale */
    const guadagno = (p, k) => { const a = A[p.s]; return ar(p.q * (a.p - (dentro(k, p.gg) ? p.pm : k === 'oggi' ? a.p / (1 + (a.c[0] ?? 0) / 100) : a.p))); };

    const strategia = x => {
      const conto = x.gruppo === 'base', f = finestre(x), per = periodi(x, f), pausa = x.vuole_salita && !S.mercato_sale, cons = (S.consiglieri || []).find(c => c.conto === x.id), e = x.esame && x.esame.voto != null ? x.esame : null, pa = x.passato;
      const posizioni = (x.titoli || []).map(t => ({ s: t.s, q: t.q, pm: (t.v - t.g) / t.q, gg: fa(t.dal),
        perche: `${t.perche ? t.perche + ' ' : ''}Prezzo pagato ${num(t.usd, 2)} $, adesso ${num(t.ora, 2)} $.${t.stop ? ` Si vende da sola a ${num(t.stop, 2)} $.` : ''}` }));
      const chiuse = (x.chiuse || []).map(c => ({ s: c.s, g: c.g, gg: fa(c.al), perche: c.perche, perc: c.p }));
      if (x.quante_chiuse != null && Math.min(x.quante_chiuse, 30) !== chiuse.length) /* il desk manda solo le ultime 30 chiuse, ma le conta tutte */ dubbi.push(`«${x.nome}»: il desk conta ${x.quante_chiuse} operazioni chiuse ma ne manda ${chiuse.length}.`);
      /* il fondo, per differenza: il totale del desk meno i titoli e le chiuse. resaNo dice dove la riga da sola non si può leggere:
         oggi con titoli in mano (il loro «oggi» è senza cambio euro-dollaro, la differenza finisce qui), 7 giorni con titoli più vecchi (il desk non manda quanto hanno fatto in 7 giorni) o chiusure nella settimana */
      const resaVera = Object.fromEntries(PC.map(k => [k, ar(per[k].g - tot(posizioni, p => guadagno(p, k)) - tot(chiuse.filter(c => dentro(k, c.gg)), c => c.g))]));
      const resaNo = { oggi: posizioni.length > 0 || chiuse.some(c => c.gg === 0), sett: !f.corto && (posizioni.some(p => p.gg >= 7) || chiuse.some(c => c.gg < 7)) };
      /* la riga del fondo è contata per differenza, quindi dentro ci sono anche i dividendi pagati dalle azioni (risposta di chi tiene il desk, 23/12): si dice sotto l'elenco. Solo se la differenza è negativa resta un dubbio */
      const dividendi = x.fondo_g != null ? ar(resaVera.tutto - x.fondo_g) : 0;
      if (dividendi < -.05) dubbi.push(`«${x.nome}» (${conto ? 'conto' : 'prova'}): il fondo per differenza ha reso ${eur(resaVera.tutto)}, il desk scrive ${eur(x.fondo_g)}.`);
      const curva = curve(x, f), unite = [...new Map([...curva.tutto, ...curva.sette, ...curva.oggi].map(r => [r[0], r])).values()].sort((p, q) => p[0] - q[0]);

      const stato = x.stato === 'spenta' ? 'Spenta: ha perso troppo rispetto al mercato' : x.stato === 'fermata' ? 'Spenta' : x.stato === 'guasta' ? 'Spenta: la regola è stata modificata' : !x.partita ? `Parte ${conGiorno(x.dal)}`
        : pausa ? 'In attesa che il mercato risalga' : posizioni.length ? '' : x.sedute ? `${quante(x.sedute, 'seduta', 'sedute')}, aspetta l'occasione` : "Accesa oggi, aspetta l'occasione";
      const passo = conto ? `È nel conto. Partita ${conGiorno(x.dal)}.` : base.some(y => y.nome === x.nome) ? 'Nel conto lavora con le stesse regole e meno soldi. Qui resta per confronto.' : x.stato !== 'attiva' ? 'Non compra più.'
        : cons ? `Prova un aiutante: ${cons.finiti} consigli valutati su 20.` : x.genere === 'AI' ? '' /* resta la scritta onesta: «Prova tecnica: N sedute su 20…» */
        : { BASE: 'Ha il voto per il conto: aspetta un posto libero.', LAB: 'Buona per la prova, il voto non basta ancora per il conto.', SCARTATA: "All'ultimo esame non ha passato tutte le prove: si riprova domenica." }[x.esame && x.esame.verdetto] || 'Si giudica dal vivo: il passato che abbiamo è troppo corto.';
      const barre = x.genere === 'AI' && !e ? [x.sedute < 20 ? ['Sedute', x.sedute, 20] : ['Sedute', x.sedute], x.quante_chiuse < 15 ? ['Operazioni chiuse', x.quante_chiuse, 15] : ['Operazioni chiuse', x.quante_chiuse]]
        : [['Sedute', x.sedute ?? 0], ['Chiuse bene', x.quante_chiuse ? `${x.bene} su ${x.quante_chiuse}` : '–'], ['Calo massimo', (x.calo < -.05 ? '−' : '') + num(Math.abs(x.calo || 0), 1) + '%']];

      /* i pezzi in più della pagina, scritti come li legge pezzi.js (B) */
      const elenco = v => v && v.length ? esc(v.join(', ')) : 'niente', prima = [], dopo = [], gemella = fonte.find(y => y.nome === x.nome && y.id !== x.id);
      /* il gemello di chi prova un consigliere: lo stesso portafoglio senza di lui. Si misura qui solo se sono partiti nello stesso momento (stessi soldi, stesso S&P 500 da allora) */
      const gem = cons && fonte.find(y => y.id === cons.gemello), insieme = gem && gem.soldi === x.soldi && Math.abs(ultimo(gem.serie)[2] - ultimo(x.serie)[2]) < .02;
      if (dividendi > .05) prima.push(['nota', `Dall'inizio, nella riga del fondo ci sono anche circa ${eur(dividendi)} di dividendi pagati dalle azioni.`]);
      if (x.farebbe) prima.push(['h', 'Se la Borsa chiudesse adesso'], ['kv', [['Venderebbe', elenco(x.farebbe.vende)], ['Comprerebbe', elenco(x.farebbe.compra)]]], ['nota', 'Decide la sera e compra la mattina dopo: in dieci anni, comprare subito ha reso meno.']);
      if (x.domani && x.domani.length) prima.push(['h', 'Alla prossima apertura'], ['p', esc(maius(x.domani.map(([z, n]) => `${z} ${n}`).join(', '))) + '.']);
      if (x.lista && x.lista.length) prima.push(['h', pausa ? 'Cosa comprerebbe adesso' : 'I primi in classifica', 'salita in 6 mesi'], ['kv', x.lista.map(t => [esc(t.n), t.p == null ? '–' : pct(t.p)])]);
      if (x.note && x.note.length) dopo.push(['h', 'Cosa ha deciso'], ['fatti', x.note.map(([q, t]) => [breve(q), esc(t)])]);
      if (gemella) dopo.push(['h', conto ? 'La stessa strategia in prova' : 'La stessa strategia nel conto'], ['nota', 'Stesse regole, soldi diversi. Nel conto compra meno azioni e solo intere, quindi i numeri non sono uguali.'],
        ['vai', 'strategia-' + idDi(gemella), conto ? 'Vedila in prova: 10.000 € finti per provarla' : `Vedila nel conto: ${num(gemella.vale / b.vale * 100, 0)}% del conto`]);
      if (cons) dopo.push(['vai', 'chi-' + slug(cons.nome), `Con e senza ${esc(cons.nome)}: il confronto`]);
      /* il passato simulato. Con l'esame fatto lo scrive pezzi.js (st.passato); senza esame qui c'è solo la linea vera */
      const cento = j => pa.tutto.map(r => 100 + r[j]), fine = pa && pa.tutto && pa.tutto.length > 1 ? ultimo(pa.tutto) : null, anni = fine ? Math.round((Dt(fine[0]) - Dt(pa.tutto[0][0])) / 31557600000) : 0;
      if (fine && !e) dopo.push(['h', 'Come è andata in passato', 'simulazione dal ' + Dt(pa.tutto[0][0]).getFullYear()],
        ['graf', { serie: [[esc(x.nome), 'tu', 100, 100 + fine[1], 0, cento(1)], [W.rif, 'rif', 100, 100 + fine[2], 0, cento(2)]], giorni: Math.round((Dt(fine[0]) - Dt(pa.tutto[0][0])) / 864e5),
          frase: `100 € messi il ${dopoIl(pa.tutto[0][0])} ${Dt(pa.tutto[0][0]).getFullYear()}: ${num(100 + fine[1])} € con la strategia, ${num(100 + fine[2])} € con ${W.rif}.`, alt: `Simulazione dal ${Dt(pa.tutto[0][0]).getFullYear()}: 100 euro diventano ${num(100 + fine[1])} con la strategia e ${num(100 + fine[2])} con ${W.rif}.` }],
        ['nota', 'Simulazione con le stesse regole, costi compresi. Il passato non garantisce il futuro.']);

      return { id: idDi(x), nome: x.nome, breve: x.nome, gruppo: conto ? 'conto' : 'prova', soldi: x.soldi, sedute: x.sedute ?? 0, quanteChiuse: x.quante_chiuse ?? chiuse.length, ai: x.genere === 'AI',
        giorni: Math.max(1, fa(f.nato || x.dal)), dal: il(f.nato || x.dal), cosa: x.cosa || '', come: x.come && x.come.perche ? ['Quando ' + x.come.compra + '.', 'Quando ' + x.come.vende + '.', x.come.perche] : ['–', '–', '–'],
        ...(stato ? { stato: stato + (x.quando && x.partita && x.stato === 'attiva' ? `: compra quando ${x.quando}.` : '.') } : {}), passo, barre,
        ...(e ? { esito: { BASE: 'esame superato', LAB: 'buona per la prova' }[e.verdetto] || 'da rivedere', voto: num(e.voto, 0) } : {}),
        ...(e && fine ? { passato: { anno: pa.anno && pa.anno.length ? ar(ultimo(pa.anno)[1] - ultimo(pa.anno)[2], 1) : null, dieci: ar(e.tutto, 1), fine: 100 + fine[1], rif: 100 + fine[2], buoni: e.anni_buoni, su: e.anni_tot, calo: e.calo, anni, punti: [cento(1), cento(2)] } } : {}),
        ...(cons ? { gemello: { cosa: `Due portafogli uguali: questo ascolta ${cons.nome}, l'altro no. L'altro è «${gem ? gem.nome : 'la stessa strategia senza di lui'}».`, g: insieme ? (gem.vale / gem.soldi - 1) * 100 : null } } : {}),
        ...(x.vuole_salita && x.stato === 'attiva' && linea.length > 2 ? { segnale: { titolo: 'Il segnale', piccolo: 'compra solo se la Borsa sale', serie: [['S&P 500', 'tu', linea[0][1], m.ora, 0, linea.map(r => r[1])], ['Media a 200 giorni', 'rif', linea[0][2], m.media, 0, linea.map(r => r[2])]],
          giorni: Math.max(1, fa(linea[0][0])), frase: semaforo, alt: `S&P 500 e la sua media a 200 giorni: adesso l'indice è ${su ? 'sopra' : 'sotto'} la media.` } } : {}),
        ...(prima.length ? { prima } : {}), ...(dopo.length ? { dopo } : {}), posizioni, chiuse,
        /* i numeri del desk per questa strategia: guadagno del fondo, percentuali del desk (perc), S&P 500 con gli stessi soldi negli stessi periodi (rif), linee, e i totali per il controllo */
        /* la riga sotto la percentuale: dice come conta l'app. La frase sul desk è stata tolta il 23.12.2026: nei messaggi su Telegram quella percentuale non c'è.
           C'è solo per le strategie che hanno avuto soldi aggiunti dopo la partenza; il motore la mostra solo nei periodi in cui i due numeri sono diversi */
        ...((x.aumenti || []).length ? { sottoPerc: `Questa percentuale è il guadagno in euro diviso per i soldi che c'erano dentro, compresi quelli aggiunti.` } : {}),
        resaVera, resaNo, perc: Object.fromEntries(PC.map(k => [k, per[k].perc])), rif: Object.fromEntries(PC.map(k => [k, per[k].rif])), curve: curva, curva: unite,
        server: { vale: x.vale, g: Object.fromEntries(PC.map(k => [k, per[k].g])) },
        accesa: conto && !!x.partita && x.stato === 'attiva', comandi };
    };
    const strategie = fonte.map(strategia), nel = strategie.filter(s => s.gruppo === 'conto');

    /* ---- il conto: i soldi di nessuna strategia stanno sul fondo, e il loro guadagno è quello che resta del totale ---- */
    const perB = periodi(b, fb), liberi = ar(b.soldi - tot(nel, s => s.soldi)), voci = (b.spese || []).map(([g, euro]) => ({ nome: F.voce, euro, gg: fa(g) }));
    const resaLiberi = Object.fromEntries(PC.map(k => [k, ar(perB[k].g - tot(nel, s => s.server.g[k]) - tot(voci.filter(v => dentro(k, v.gg)), v => v.euro))]));
    const curveConto = curve(b, fb), r = b.rischio, giu = r && r.giu != null ? r.giu : -(b.calo || 0), punti = new Set([...linea.map(p => p[1]), ...(indice.serie.g || [])]);
    /* shortcut: il prezzo dell'indice è in dollari e la pagina del titolo di pezzi.js («Più basso», «Più alto») lo scriverebbe con «€»: i suoi numeri si riconoscono e restano senza moneta. Si toglie quando lì si usa pz al posto di usd */
    const prezzo = v => v == null ? 'non mandato' : punti.has(v) ? num(v, 2) : W.prezzo(v);

    /* ---- le decisioni, nell'ordine dell'app di oggi: Riparti, poi una per ogni strategia del conto non ancora partita. Senza il bot: la frase da scrivere ---- */
    const carta = (c, azione, cosa) => comandi ? { ...c, azione, cosa } : { testo: `${c.testo} Puoi scriverlo al bot: «${azione} ${esc(cosa)}».`, ...(c.strada ? { strada: c.strada } : {}), azione, cosa };
    const daTe = [...(b.stop_base ? [carta(W.fermo, 'riparti', 'Base')] : []), ...base.filter(x => !x.partita).map(x => { const n = esc(x.nome); return x.stato === 'fermata'
      ? carta({ testo: `<b>Hai bloccato «${n}»: non entra nel conto.</b>`, bottone: 'Falla entrare', conferma: 'Sì, falla entrare', esito: `Mandato: «sblocca ${x.nome}». Aspetto la risposta del desk.`, strada: `Hai bloccato «${n}»: entra nel conto solo se la fai entrare.` }, 'sblocca', x.nome)
      : carta({ testo: `<b>«${n}» ha superato l'esame.</b> ${maius(conGiorno(x.dal))} entra nel conto con ${eur(b.vale * b.peso, 0)}.`, bottone: "Blocca l'ingresso", conferma: 'Sì, bloccala', esito: `Mandato: «blocca ${x.nome}». Aspetto la risposta del desk.`, strada: `«${n}» ha superato l'esame: ${conGiorno(x.dal)} entra nel conto.` }, 'blocca', x.nome); })];

    /* ---- chi gira e quando ---- */
    const fra = q => Math.max(0, (Dt(q) - adesso) / 6e4), quandoGiro = x => `${giornoDi(x.q)} alle ${ore(x.q)}`, nomeGiro = x => GIRI[x.t] || esc(x.t);
    const ferma = `La quota Claude di questa settimana è quasi finita${S.quota_riparte ? `. Riparte ${giornoDi(S.quota_riparte)} alle ${ore(S.quota_riparte)}` : ''}. Stop, limiti e strategie a regole vanno avanti lo stesso.`;
    const cresce = base.find(x => x.partita && x.sale);
    const adessoT = `${S.aperta ? 'La Borsa è aperta' : 'La Borsa è chiusa'}. ${S.lavora ? "L'AI sta lavorando adesso: tra qualche minuto ti scrive cosa ha deciso." : S.freno ? `L'AI è in pausa. ${ferma}` : giro ? `Il prossimo giro dell'AI è ${quandoGiro(giro)}: ${minus(nomeGiro(giro))}.` : ''}`
      + (cresce ? ` ${maius(giornoDi(cresce.sale + 'T15:30'))} le strategie crescono: passano al ${num(b.peso * 100, 0)}% del conto a testa, come hai scelto. All'apertura comprano altre azioni dei titoli che hanno già.` : '');
    const turno = S.lavora ? 'Sta lavorando adesso' : S.freno ? 'In pausa, quota Claude quasi finita' : giro ? `Prossimo giro ${quandoGiro(giro)}` : 'Legge le notizie e decide';
    const giri = (S.giri || []).map(x => ({ gg: fa(x.q), ora: ore(x.q), testo: `${TIPI[x.t] || x.t}${x.e === 'saltato' ? ', saltato' : x.m && x.m.length ? ': ' + x.m.join(', ') : ''}`, lungo: x.e === 'saltato' ? maius((x.x || '').replace(/^Giro saltato: /, '')) : x.x || '' }));

    /* ---- la squadra: le stesse cose della scheda «Squadra» di oggi ---- */
    const B5 = S.bravura, r5 = B5 && B5.sedute && B5.sedute['5'], c5 = B5 && B5.solo_seguendo_chi_sale && B5.solo_seguendo_chi_sale['5'], p2 = n => pct(n, 2);
    const bravo = !B5 ? '' : !B5.mattine ? 'Da domani ogni mattina sceglie dieci titoli che secondo lei andranno meglio della media e dieci che andranno peggio. In prova un portafoglio compra i suoi preferiti, e qui vedi se sa scegliere.'
      : !r5 ? `${quante(B5.mattine, 'mattina raccolta', 'mattine raccolte')}. Il primo risultato arriva dopo cinque sedute di Borsa.`
      : `I titoli che preferisce hanno fatto <b>${p2(r5.distacco)}</b> rispetto a quelli che scarta, in cinque sedute.${r5.mattine < 20 ? ` È presto per fidarsi: ${r5.mattine} mattine su 20.` : ''}`;
    const giuste = r5 ? `${r5.mattine_giuste} mattine giuste su ${r5.mattine}` : '', pal = S.palestra, sfuggiti = (pal && pal.sfuggiti) || [], idee = S.idee || [], cons = S.consiglieri || [];
    const allena = !pal ? [] : [['h', 'Come si allena', 'una modifica alla volta'],
      ...(pal.aperto ? [['p', 'In prova adesso: ' + esc(pal.aperto.cosa) + '.', "Se non sceglie meglio di prima, torna com'era."], ['passi', [['Mattine di prova', pal.aperto.fatte, pal.aperto.su]]]]
        : [['p', `Cambia una cosa alla volta nel suo modo di scegliere e la tiene solo se i risultati migliorano.${pal.mattine < pal.minime ? ` Comincia dopo ${pal.minime} mattine di classifica: ne ha ${pal.mattine}.` : ''}`]]),
      ...(pal.finiti && pal.finiti.length ? [['kv', pal.finiti.map(x => [esc(maius(x.cosa)), x.esito === 'tenuto' ? 'Tenuto' : 'Tolto'])]] : []),
      ...(sfuggiti.length ? [['h', 'Movimenti che le sono sfuggiti', `${sfuggiti.filter(x => x.si_poteva).length} su ${sfuggiti.length} si potevano vedere prima`], ['fatti', sfuggiti.slice(0, 4).map(x => [esc(x.s), `${esc(x.n)} ${pct(x.mossa)}. ${esc(x.fatto || maius(x.segnale))}`, x.si_poteva ? 'Si poteva vedere' : ''])]] : [])];
    const pausaAI = S.freno && !S.lavora, squadra = { cosa: S.lavora ? "L'AI sta lavorando" : pausaAI ? "L'AI è in pausa, riparte fra" : giro ? F.squadra.cosa : 'Nessun giro in programma', breve: F.squadra.breve,
      fra: S.lavora ? 0 : pausaAI ? (S.quota_riparte ? fra(S.quota_riparte) : 0) : giro ? fra(giro.q) : 0,
      nota: S.lavora ? 'Sta leggendo notizie e prezzi. Tra qualche minuto ti scrive cosa ha deciso.' : pausaAI ? ferma : giro ? `${maius(quandoGiro(giro))}, ${minus(nomeGiro(giro))}. ${F.squadra.subito}` : '',
      ...(S.quota == null ? {} : { quota: [F.squadra.quota, Math.round(S.quota), `${S.quota_riparte ? `Si azzera ${giornoDi(S.quota_riparte)} alle ${ore(S.quota_riparte)}. ` : ''}${F.squadra.pausa}`] }),
      blocchi: [
        ...(prossimi.length > 1 ? [['h', 'I giri dopo'], ['kv', prossimi.slice(1, 3).map(x => [nomeGiro(x), `${giornoDi(x.q)}, ${ore(x.q)}`])]] : []),
        ...(bravo ? [['h', "L'AI sa scegliere?", giuste], ['p', bravo], ...(B5.mattine ? [['vai', 'chi-capo', 'Vedi cosa le riesce']] : [])] : []),
        ...allena,
        ['h', 'Chi lavora', 'AI o regole fisse'],
        ['gente', [['capo', 'Capo', 'AI', turno], ['guardiano', 'Guardiano', 'Regole', S.aperta ? 'Controlla stop e limiti ogni pochi secondi' : 'Riparte quando apre la Borsa'], ['officina', 'Officina', 'Regole', idee.length ? `Ultima idea: ${esc(idee[0].nome)}` : 'Esamina le idee nuove, ogni giorno'],
          ...cons.map(c => [slug(c.nome), esc(c.nome), 'AI', c.finiti ? `${c.finiti} consigli su 20 valutati` : 'Aspetta il primo acquisto da giudicare'])]],
        ...(S.scalable || S.scalable_bot ? [['h', 'Prezzi di Scalable'], ['p', S.scalable_vivo === false ? "L'accesso non funziona: le ultime letture dei prezzi sono fallite. Va rinnovato." : S.scalable && Dt(S.scalable) > adesso ? `Accesso valido fino a ${conGiorno(S.scalable)}, ore ${ore(S.scalable)}.` : "L'accesso è scaduto: va rinnovato."], ['nota', F.squadra.scalable]] : []),
      ] };

    /* ---- chi lavora: una pagina a testa, come oggi ---- */
    const prev = S.previsioni || { aperte: [], votate: [], giuste: 0, totali: 0 }, capo = S.capo || { interventi: [], quanti: 0, effetto: 0 }, fatti = (S.giri || []).filter(x => x.e === 'fatto'), suo = fonte.find(x => x.gruppo !== 'base' && x.nome === 'Le scelte del Capo');
    const motivi = ((B5 && B5.motivi) || []).filter(x => x.scelte > 4), lezioni = S.lezioni || [], guardiano = S.guardiano || [];
    const chi = {
      capo: { ...F.chi.capo, blocchi: [
        ...(suo ? [['vai', 'strategia-' + idDi(suo), 'Il suo portafoglio in prova']] : []),
        ...(bravo ? [['h', 'Sa scegliere?', giuste], ['p', bravo], ...(r5 ? [['kv', [['I suoi preferiti', p2(r5.su)], ['Quelli che scarta', p2(r5.giu)], ...(c5 ? [['Una regola semplice, distacco', p2(c5.distacco)]] : [])]],
          ['nota', "Tutto in confronto alla media dei 100 titoli. La regola semplice prende chi è salito di più in sei mesi: l'AI deve batterla."]] : [])] : []),
        ...(motivi.length ? [['h', 'Cosa le riesce', 'in cinque sedute'], ['kv', motivi.map(x => [esc(maius(x.motivo)), p2(x.resa), `${x.giuste} su ${x.scelte}`])]] : []),
        ['h', 'Le sue chiusure nel conto', capo.quanti ? pct(capo.effetto) : ''],
        capo.interventi && capo.interventi.length ? ['fatti', capo.interventi.map(x => [breve(x.giorno), `Ha chiuso ${esc(x.n)}`, pct(x.valore)])] : ['vuoto', 'Nessuna, per ora. Qui vedrai quanto hanno fatto risparmiare: se dopo 20 hanno fatto perdere, perde il permesso.'],
        ['h', 'Previsioni', prev.totali ? `${quante(prev.giuste, 'giusta', 'giuste')} su ${prev.totali}` : ''],
        ...(prev.votate.length || prev.aperte.length ? [['fatti', [...prev.votate.map(x => ['', `${esc(x.n)}: prevista ${pct(x.atteso)}, fatta ${pct(x.fatto)}.`, x.ok ? 'Giusta' : 'Sbagliata']),
          ...prev.aperte.map(x => [breve(x.scade), `${esc(x.n)}: prevede ${pct(x.atteso)} sul mercato, sicura al ${num(x.sic, 0)}%.${x.finora == null ? '' : ` Finora ${pct(x.finora)}.`}`, 'aperta'])]]] : [['vuoto', "Ogni acquisto dell'AI avrà qui la sua previsione, e poi il voto."]]),
        ...(!prev.votate.length && prev.aperte.length ? [['nota', `Il primo voto arriva il ${dopoIl(prev.aperte.map(x => x.scade).sort()[0])}.`]] : []),
        ['h', 'Cosa ha imparato'], lezioni.length ? ['fatti', lezioni.map(l => ['', esc(l.t), esc(maius(l.x))])] : ['vuoto', 'Ancora niente.'],
        ['h', 'Ultimi giri'], fatti.length ? ['fatti', fatti.slice(0, 5).map(x => [breve(x.q), x.m && x.m.length ? esc(maius(x.m.join(', '))) : 'Nessuna mossa'])] : ['vuoto', 'Il primo giro deve ancora partire.'],
      ] },
      guardiano: { ...F.chi.guardiano, blocchi: [['h', 'I suoi limiti'], ['kv', [['Massimo su un titolo', F.limiti.titolo + '%'], ['Massimo su un settore', F.limiti.settore + '%'], ['Avviso se il conto perde', (r ? r.avviso : 10) + '%'], ['Si ferma tutto se perde', (r ? r.fermo : 20) + '%']]],
        ['h', 'Ultimi interventi'], guardiano.length ? ['fatti', guardiano.map(x => [breve(x.giorno), esc(maius(x.cosa)), esc(x.chi)])] : ['vuoto', 'Nessuno, per ora.']] },
      officina: { nome: F.chi.officina.nome, tipo: F.chi.officina.tipo, cosa: F.chi.officina.cosa, blocchi: [['h', 'Ultime idee provate'],
        idee.length ? ['fatti', idee.map(x => [breve(x.giorno), esc(x.nome), { BASE: 'Passa', LAB: 'Va in prova', BARA: 'Barava' }[x.esito] || 'Scartata'])] : ['vuoto', 'Ancora nessuna.'], ['nota', F.chi.officina.nota]] },
    };
    /* un consigliere: i due portafogli uguali, uno lo ascolta e uno no, messi sulla stessa partenza al primo giorno in comune */
    for (const c of cons) { const a = fonte.find(x => x.id === c.conto), g = fonte.find(x => x.id === c.gemello), l = a && g ? a.serie.map(p => [p[0], p[1], (g.serie.find(q => q[0] === p[0]) || [])[1]]).filter(p => p[0] !== 'inizio' && p[2]) : [], v = l.map(p => [(p[1] / l[0][1] - 1) * 100, (p[2] / l[0][2] - 1) * 100]);
      chi[slug(c.nome)] = { nome: esc(c.nome), ...F.chi.consigliere, blocchi: [['h', 'Con e senza di lui', 'due portafogli uguali'],
        v.length > 2 ? ['graf', { serie: [['Ascoltandolo', 'tu', 0, ultimo(v)[0], 0, v.map(p => p[0])], ['Senza', 'rif', 0, ultimo(v)[1], 0, v.map(p => p[1])]], fmt: 'perc', d: 2, giorni: Math.max(1, fa(l[0][0])),
          frase: `Dal ${dopoIl(l[0][0])}: ascoltandolo ${p2(ultimo(v)[0])}, senza ${p2(ultimo(v)[1])}.`, alt: `I due portafogli dal ${dopoIl(l[0][0])}: ${p2(ultimo(v)[0])} ascoltandolo, ${p2(ultimo(v)[1])} senza.` }] : ['vuoto', 'Le due linee si separano al primo consiglio che cambia un acquisto.'],
        ['kv', [['Consigli valutati', `${c.finiti} su 20`], ['Effetto dei suoi no', c.finiti ? pct(c.effetto) : '–']]], ['h', 'La sua domanda'], ['p', '«' + esc(maius(c.domanda)) + '»'],
        ['h', 'Ultimi consigli'], c.consigli && c.consigli.length ? ['fatti', c.consigli.map(x => [breve(x.giorno), `<b>${esc(x.n)}: ${x.parere === 'si' ? 'sì' : 'no'}.</b> ${esc(x.perche)}`, x.valore == null || x.parere === 'si' ? '' : pct(x.valore)])] : ['vuoto', 'Nessuno ancora: parla quando la strategia sta per comprare.']] }; }

    /* ---- la strada per il conto: chi aspetta un posto, o chi è più vicina ---- */
    const inProva = S.lab.filter(x => !base.some(y => y.nome === x.nome)), attende = inProva.filter(x => x.esame && x.esame.verdetto === 'BASE' && x.stato === 'attiva'), vicina = inProva.filter(x => x.genere !== 'AI' && x.esame && x.esame.voto).sort((p, q) => q.esame.voto - p.esame.voto)[0];
    const frase = attende.length ? `${esc(attende.map(x => x.nome).join(' e '))} ${attende.length > 1 ? 'hanno' : 'ha'} il voto per entrare e aspetta un posto.` : `Nessun'altra ha ancora il voto per entrare.${vicina ? ` La più vicina è ${esc(vicina.nome)}, ${num(vicina.esame.voto, 1)} su 100.` : ''}`;

    const nato = fb.nato || b.oggi.giorno;
    return { vero: true, letto: ora, dubbi, parole: { ...W, prezzo }, fondo: true, partenza: b.soldi, liberi, cambio: 1, voci, resaLiberi,
      giorni: Math.max(1, fa(nato)), dal: il(nato), oggiMs: (ora - curveConto.oggi[0][0]) * 1000, curve: curveConto,
      rif: Object.fromEntries(PC.map(k => [k, perB[k].rif])), server: { vale: b.vale, g: Object.fromEntries(PC.map(k => [k, perB[k].g])) },
      aperta: !!S.aperta, adesso: adessoT, daTe, limiti: { ...F.limiti },
      mercato: { s: 'SPY', media: m.media, stato: S.aperta ? 'Borsa aperta' : 'Borsa chiusa', nota: F.mercato.nota, sopra: semaforo, sotto: semaforo, medie },
      freno: { fermo: r ? r.fermo : 20, avviso: r ? r.avviso : 10, testo: F.freno.testo(r ? r.avviso : 10, r ? r.fermo : 20) + (r && r.stop > 0 ? ` Se tutti i titoli scendessero insieme fino alla vendita automatica, il conto perderebbe altri ${eur(r.stop)}.` : ''), ora: () => giu, adesso: F.freno.adesso },
      attivi: A, strategie,
      ...(S.lavora || pausaAI || giro ? { guardia: { testo: S.lavora ? "L'AI sta lavorando adesso" : pausaAI ? "L'AI è in pausa" : F.guardia.testo, fra: giro ? fra(giro.q) : 0, sotto: (giro && !S.lavora && !pausaAI ? nomeGiro(giro) + '. ' : '') + F.guardia.sotto, vai: 'squadra' } } : {}),
      strada: { posti: [base.length, b.posti], frase, regola: F.strada }, tasca: { tu: null, fermi: null, ...F.tasca }, squadra, chi, giri };
  };
})();
