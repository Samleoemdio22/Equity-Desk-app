/* Equity Desk, app nuova: prende il posto di app.js. relay.js resta quello di oggi, senza una riga cambiata, e parla con questo file
   dalla stessa porta di sempre:  Desk.ricevi(stato, cache)   Desk.comandi(manda)   Desk.avviso(testo, riprova).
   Lo stato del desk lo traduce traduttore.js (Traduci). Qui si decide solo: quando ridisegnare, di quando sono i dati, come partono i comandi.
   I comandi sono gli stessi di oggi e partono allo stesso modo: manda(azione, nome), con azione blocca | sblocca | riparti, dopo due tocchi. */
(() => {
  'use strict';
  const P = Proto, S = P.S, e = P.esc, tg = window.Telegram && window.Telegram.WebApp;
  const CFG = { modello: 'oggetti', corsie: true,
    marchio: '<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M2 18h22"/><path d="M5.5 18a7.5 7.5 0 0 1 15 0"/><circle cx="13" cy="6" r="1.6" fill="#f2a93b" stroke="none"/></svg>' };
  const SCHEDE = ['oggi', 'portafoglio', 'strategie', 'mercato', 'diario'], LOGHI = 'logos/', VECCHI = 5;   /* minuti: oltre, il desk non sta calcolando (come oggi) */
  const W0 = { app: 'Equity Desk', collego: 'cerco i dati…', staccata: 'non collegata', attesa: 'Cerco l’ultimo aggiornamento…', riprova: '', mai: ['', '', ''] }, RICARICO = 'Ricarico…';
  const MANDATO = '<p class="esito" role="status">Mandato, aspetto la risposta…</p>';
  let stato = null, cache = false, impronta = '', manda = null, visto = null, nota = '', sospeso = false, dito = false; const attesa = {};

  const minuti = () => Math.max(1, Math.round((Date.now() / 1000 - Math.min(stato.relay_at, stato.letto_at ?? stato.relay_at)) / 60));
  /* dati salvati sul telefono e ancora nessuna risposta dopo venti secondi, oppure il desk non calcola da cinque minuti */
  const fermi = () => cache ? performance.now() > 20000 : minuti() >= VECCHI;
  const occupato = () => dito || !!document.querySelector('details[open], [data-pronto]');
  /* fermo: l'indirizzo della pagina non cambia mai, perché porta la chiave che relay.js legge: così «Riprova» (che ricarica) la ritrova */
  const vuota = () => { const a = P.attesa(W0, SCHEDE, CFG); a.loghi = LOGHI; a.vera = a.fermo = true; a.subito = () => location.reload(); return a; };
  /* fuori da Telegram (una prova nel browser) l'avviso si scrive in cima alla schermata invece che in una finestra */
  const avvisa = t => tg && tg.initData && tg.showAlert ? tg.showAlert(t) : (nota = t, stato && (mostra(), scrollTo(0, 0)));
  function ferma(m, riprova = false) { W0.mai = m; W0.riprova = riprova ? RICARICO : ''; S.stato = 'mai'; P.cambia(vuota()); }

  function dopo() {
    try { tg && tg.BackButton && tg.BackButton[SCHEDE.includes(S.schermo) ? 'hide' : 'show'](); } catch {}
    /* un comando mandato e ancora senza risposta: al posto del bottone c'è scritto, anche se cambi schermata */
    for (const b of document.querySelectorAll('#app button[data-cmd]')) if (attesa[b.dataset.cmd + b.dataset.cosa] > Date.now()) b.closest('[data-azioni]').innerHTML = MANDATO;
  }
  async function invia(azione, nome, posto) {
    const k = azione + nome; attesa[k] = Date.now() + 60000; posto.innerHTML = MANDATO; P.di('Mandato, aspetto la risposta');
    try { await manda(azione, nome); } catch { delete attesa[k]; mostra(); return avvisa('Non è partito. Chiudi e riapri l’app dal bot, poi riprova.'); }
    setTimeout(() => {   /* l'esito arriva coi dati (ricevi); se dopo un minuto non c'è, lo si dice invece di far finta di niente */
      if (!attesa[k]) return;
      delete attesa[k]; impronta = ''; mostra(); avvisa('Il desk non ha risposto: non so se il comando è arrivato. Controlla se la strategia è cambiata, altrimenti riprova.');
    }, 60000);
  }
  function mostra() {
    let a, D;
    try { D = Traduci(stato, { collegato: !!manda });
      const min = minuti(), fa = min < 90 ? min + ' min' : min < 2160 ? Math.round(min / 60) + ' ore' : Math.round(min / 1440) + ' giorni';
      /* di quando sono i dati lo scrive sempre questo file, dall'ora vera (D.letto): nelle parole non resta nessun orario fisso */
      const alle = new Date(D.letto * 1000).toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' });
      Object.assign(D.parole, { riprova: RICARICO, eta: cache ? 'aggiorno…' : 'aggiornato alle ' + alle, fermi: `dati di ${fa} fa`, fermiBreve: fa + ' fa',
        vecchi: [`Dati di ${fa} fa.`, 'Il desk non sta mandando aggiornamenti.'], guasto: [`Dati di ${fa} fa`, 'Il desk non sta mandando aggiornamenti. Qui sotto vedi gli ultimi arrivati.'] });
      a = P.app(D, CFG);
    } catch (x) { console.error(x); return ferma(['Dati incompleti', `Dal desk è arrivato uno stato che non riesco a leggere per intero (${e(x.message)}). Non mostro numeri a metà.`, 'Riprovo da sola al prossimo arrivo.']); }
    const avvisi = a.avvisi; a.avvisi = () => (nota ? `<p class="vecchi" role="alert"><span><b>${e(nota)}</b></span></p>` : '') + avvisi();
    Object.assign(a, { vera: true, fermo: true, loghi: LOGHI, manda: manda ? invia : null, subito: () => location.reload(), dopo });
    S.stato = fermi() ? 'guasto' : 'ok'; sospeso = false; P.cambia(a);
  }

  window.Desk = {
    ricevi(s, c = false) {
      const f = JSON.stringify({ ...s, relay_at: 0, letto_at: 0, visto: 0 }), era = cache; let detto = ''; stato = s; cache = c;
      if (!c) {   /* com'è finito il comando mandato da qui: lo dice il desk, una volta sola */
        const q = s.esito?.q ?? 0, mio = visto !== null && q > visto && Object.keys(attesa).length; visto = q;
        if (mio) { for (const k in attesa) delete attesa[k]; impronta = ''; detto = s.esito.t; }
      }
      if (f === impronta && !sospeso && era === c) return;   /* niente di nuovo */
      impronta = f; nota = ''; occupato() ? sospeso = true : mostra();   /* con un foglio aperto, una conferma a metà o il dito sullo schermo si aspetta */
      if (detto) avvisa(detto);   /* dopo aver ridisegnato: fuori da Telegram l'esito è una riga in cima, e ridisegnare prima la cancellerebbe */
    },
    comandi(f) { const c = !manda !== !f; manda = f; if (c && stato && !occupato()) mostra(); },
    avviso(t, riprova = false) {
      if (stato) return;   /* ci sono già i dati salvati sul telefono: l'intestazione dice di quando sono */
      /* sono tutti casi in cui non c'è niente da aspettare (manca la chiave, Telegram troppo vecchio, i dati non arrivano):
         un blocco fermo che lo dice, non una schermata che sembra caricare. «Riprova» c'è solo dove ricaricare può servire. */
      ferma([e(t), '', ''], riprova);
    },
  };
  /* l'età dei dati cambia anche se non arriva niente: ogni mezzo minuto si guarda se sono diventati vecchi */
  setInterval(() => { if (stato && !S.subito && !occupato() && (sospeso || fermi() || S.stato !== 'ok')) mostra(); }, 30000);   /* S.subito: sono in corso le misure automatiche */
  addEventListener('pointerdown', () => { dito = true; }, { passive: true });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { dito = false; }, { passive: true });
  document.addEventListener('click', ev => { if (tg && tg.initData && ev.target.closest('a, button, summary')) try { tg.HapticFeedback.selectionChanged(); } catch {} });

  if (tg) try { tg.ready(); tg.expand(); tg.setHeaderColor('#05090a'); tg.setBackgroundColor('#0c1315'); tg.BackButton.onClick(() => { const b = document.querySelector('[data-indietro]'); if (b) b.click(); });
    if (tg.isVersionAtLeast && tg.isVersionAtLeast('7.10')) { tg.disableVerticalSwipes(); tg.setBottomBarColor('#0c1315'); }   /* scorrere un grafico non deve chiudere l'app */
  } catch {}
  if (document.querySelector('#app')) { S.stato = 'carico'; P.avvia(vuota()); }
})();
