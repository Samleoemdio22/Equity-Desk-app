/* Equity Desk, copia dell'app nuova: le parole.
   Sono quelle di prototipi/dati-equity.js (le scritte oneste dell'app di oggi), senza i dati finti: qui non c'è nessun numero del conto.
   I tempi scritti a mano (eta, fermi, vecchi, guasto) restano come nel prototipo: li riscrive il guscio dall'età vera dei dati.
   Le frasi che dipendono dallo stato vero (cosa aspetta una strategia, il semaforo, i giri) le scrive traduttore.js con le parole dell'app vera.
   Va caricato dopo motore.js: usa Proto.num per scrivere i numeri all'italiana. */
window.PAROLE = {
  parole: {
    app: 'Equity Desk', conto: 'Il conto', contoVale: 'Il conto vale', tu: 'Tu', tutto: 'Tutto il conto',
    attivo: 'titolo', attivi: 'titoli', Attivi: 'Titoli', iSeguiti: 'i titoli seguiti',
    senzaGemello: "Non ha un gemello: il suo metro è l'S&P 500, cioè gli stessi soldi messi lì dallo stesso giorno.",
    rif: 'S&P 500', rifArt: "Con gli stessi soldi, l'S&P 500",   /* nel prototipo era «L'S&P 500»: con i soldi veri il confronto conta anche quando sono stati versati */
    rifNota: "La linea tratteggiata è l'S&P 500: gli stessi soldi messi lì.",
    gruppi: { conto: 'Nel conto', prova: 'In prova' },
    gruppoNota: { prova: 'Ogni strategia in prova ha un conto suo da 10.000 € finti, separato dal conto.' },
    altreStrategie: 'Tutte le strategie, anche quelle in prova',
    nessunaProvata: 'Nessuna è dimostrata: sono tutte prove con soldi finti.',
    qta: p => Proto.num(p.q, p.q % 1 ? 2 : 0) + (p.q === 1 ? ' azione' : ' azioni'),
    /* il prezzo di un'azione è in euro: è quello con cui il desk conta i soldi. I prezzi in dollari stanno scritti a parole nella pagina del titolo */
    prezzo: v => Proto.eur(v), sprezzo: v => Proto.seur(v),
    /* «A che punto è la prova»: la frase vera la prepara il traduttore (st.passo). Per un'AI in prova resta la scritta onesta di sempre */
    provaFrase: st => { const n = st.quanteChiuse ?? st.chiuse.length; return st.passo || `Prova tecnica: ${st.sedute} sedute su 20 e ${n} ${n === 1 ? 'operazione' : 'operazioni'} su 15. Dice che funziona, non che è brava.`; },
    passi: st => st.barre || [['Sedute', st.sedute, 20], ['Operazioni chiuse', st.quanteChiuse ?? st.chiuse.length, 15]],
    esitoNota: 'È un esame sugli anni passati, non una promessa.',
    eta: 'aggiornato alle 18:03', fermi: 'dati fermi alle 14:05', fermiBreve: 'alle 14:05',
    vecchi: ['Dati fermi alle 14:05.', 'Hanno quattro ore: i numeri qui sotto sono di allora.'],
    guasto: ['Il desk non risponde', 'Non riesco a leggere i dati. Qui sotto vedi gli ultimi arrivati, delle 14:05.'],
    riprova: 'Ho riprovato: il desk non risponde ancora.',
    cassa: { nome: 'Fondo S&P 500', in: 'sul fondo S&P 500', breve: 'sul fondo', libera: 'Resto sul fondo S&P 500', sim: 'S&P', pronta: 'i posti vuoti di questa strategia', tutta: 'tutti i soldi di questa strategia', di: 'i posti vuoti di questa strategia', tutte: 'posti vuoti e resto',
      nota: 'Qui non ci sono contanti fermi: i soldi non investiti stanno su un fondo che segue l\'S&P 500.' },
    rifDi: "dell'S&P 500", rifSu: "sull'S&P 500",
    niente: "Niente da decidere oggi. Se una strategia passa l'esame o il conto si ferma, te lo scrivo su Telegram.",
    collego: 'mi collego…', staccata: 'non collegata',
    mai: ['Non sono ancora arrivati dati', 'Il desk non ha mai risposto da questo telefono.', 'Appena risponde, qui trovi il conto, le strategie e cosa hanno dentro.'],
    /* «Spegni»: l'app vera lo mostra solo su una strategia del conto, partita e accesa (st.accesa). Il comando vero è «blocca nome».
       Senza il bot (st.comandi falso) non c'è il pulsante: c'è la frase da scrivere in chat, come nell'app di oggi */
    spegni: st => !st.accesa ? null : st.comandi
      ? { testo: 'Vuoi toglierla dal conto? Vende tutto e i soldi vanno sull\'S&P 500.', bottone: 'Spegni', conferma: 'Sì, spegnila', esito: `Mandato: «blocca ${st.nome}». Aspetto la risposta del desk.`, azione: 'blocca', cosa: st.nome }
      : { testo: `Vuoi toglierla dal conto? Vende tutto e i soldi vanno sull'S&P 500. Puoi scriverlo al bot: «blocca ${Proto.esc(st.nome)}».`, azione: 'blocca', cosa: st.nome },
    fermo: { testo: '<b>Il conto è fermo.</b> Ha perso il 20% dal suo massimo: non compra più niente finché non lo fai ripartire.', bottone: 'Riparti', conferma: 'Sì, riparti', esito: 'Mandato: «riparti». Aspetto la risposta del desk.' },
  },
  /* i testi fissi delle schermate, gli stessi del prototipo */
  voce: 'Abbonamento',
  limiti: { titolo: 15, settore: 35 },   /* i limiti del Guardiano: nell'app di oggi sono scritti fissi */
  mercato: { nota: 'La linea tratteggiata è la sua media degli ultimi 200 giorni.' },
  freno: { testo: (avviso, fermo) => `Se il conto scende del ${avviso}% sotto il suo massimo arriva un avviso. Al ${fermo}% si ferma tutto, e riparte solo con il tuo ok.`,
    adesso: p => p < .05 ? 'Adesso è al suo massimo.' : `Adesso è ${p.toLocaleString('it-IT', { maximumFractionDigits: 1 })}% sotto il suo massimo.` },
  tasca: { fermo: 'Tutto fermo sul fondo', nota: 'Quello che resterebbe vendendo tutto oggi, tolte le tasse sui guadagni e i costi degli ordini. Il conto delle tasse non c\'è ancora: finché non arriva il posto resta vuoto, qui non si stima.' },
  strada: "Un posto si libera se una strategia perde il 20% contro il mercato, o se non passa l'esame per due domeniche e un'altra lo merita.",
  guardia: { testo: "Prossimo giro dell'AI fra {fra}", sotto: 'Tocca per vedere la squadra.' },
  squadra: { cosa: "Prossimo giro dell'AI", breve: 'Giro AI fra', subito: 'Se un titolo in mano si muove di oltre il 6%, parte subito.', quota: 'Quota Claude usata', pausa: "Se finisce, l'AI va in pausa: stop, limiti e strategie a regole vanno avanti lo stesso.", scalable: 'Quando scade, i prezzi si fermano: si rinnova dal bot, in chat.' },
  chi: {
    capo: { nome: 'Capo', tipo: 'AI', cosa: 'Legge le notizie, decide cosa fare e vota le sue previsioni. Nel conto può solo chiudere: per comprare di testa sua ha il suo portafoglio in prova.' },
    guardiano: { nome: 'Guardiano', tipo: 'Regole', cosa: 'A Borsa aperta controlla stop e limiti ogni pochi secondi, e ti scrive se vende. Nessuno lo può spegnere, nemmeno il Capo.' },
    officina: { nome: 'Officina', tipo: 'Regole', cosa: 'Prova ogni idea nuova su dieci anni di Borsa e contro mille strategie inutili. Passa solo chi le batte quasi tutte.', nota: '«Barava» vuol dire che funzionava solo perché conosceva già il futuro.' },
    consigliere: { tipo: 'AI', cosa: 'Dà consigli prima di un acquisto. Non ha soldi suoi: si confrontano due portafogli uguali, uno lo ascolta e uno no.' },
  },
};
