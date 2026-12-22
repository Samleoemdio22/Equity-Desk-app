// Riceve i dati cifrati e manda i comandi firmati da Telegram. La chiave sta solo nel pulsante del bot.
(() => {
'use strict';
const tg = window.Telegram?.WebApp, p = new URLSearchParams(location.hash.slice(1)), t = p.get('t'), k = p.get('k'), enc = new TextEncoder();
const A = enc.encode('equity-desk:v3:stato'), B = enc.encode('equity-desk:v3:comando');
let aes, client, canale, ultimo = 0;
const d64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), (c) => c.charCodeAt(0));
async function arriva(b) {
  if (b.byteLength < 28 || b.byteLength > 400000) return;
  try {
    const chiaro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), additionalData: A }, aes, b.slice(12));
    const s = JSON.parse(await new Response(new Blob([chiaro]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
    if (s.v !== 3 || !s.paper || !(s.relay_at <= Date.now() / 1000 + 90) || s.relay_at < ultimo) return;
    ultimo = s.relay_at; Desk.ricevi(s);
    try { localStorage.setItem('desk', JSON.stringify({ canale, s })); } catch {}  // la prossima volta l'app si apre subito, e intanto si aggiorna
  } catch {}
}
async function comando(azione, nome) {
  // la firma di Telegram vale un'ora dall'apertura dell'app: oltre, il desk scarterebbe il comando in silenzio
  if (!client?.connected || !tg?.initData || Date.now() / 1000 - (tg.initDataUnsafe?.auth_date ?? 0) > 3300) throw new Error();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: B }, aes, enc.encode(JSON.stringify({ azione, nome, scade: Math.floor(Date.now() / 1000) + 60, init: tg.initData }))));
  const m = new Uint8Array(12 + c.length); m.set(iv); m.set(c, 12);
  return new Promise((ok, no) => client.publish(canale + '/comando', m, { qos: 1 }, (e) => e ? no(e) : ok()));
}
async function parti() {
  if (!/^[a-f0-9]{48}$/.test(t ?? '') || !/^[A-Za-z0-9_-]{43}$/.test(k ?? '')) return Desk.avviso('Apri Equity Desk dal pulsante nella chat del bot.');
  if (!crypto?.subtle || !window.DecompressionStream || !window.mqtt) return Desk.avviso('Questa versione di Telegram è troppo vecchia: aggiornala e riprova.');
  aes = await crypto.subtle.importKey('raw', d64(k), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(t + ':mqtt')));
  canale = 'ed/' + Array.from(h.slice(0, 16), (x) => x.toString(16).padStart(2, '0')).join('');
  try { const x = JSON.parse(localStorage.getItem('desk')); if (x?.canale === canale && x.s.v === 3 && x.s.mercato) Desk.ricevi(x.s, true); } catch {}
  client = mqtt.connect('wss://public.cloud.shiftr.io:443/', { username: 'public', password: 'public', reconnectPeriod: 5000, connectTimeout: 10000 });
  client.on('connect', () => { client.subscribe(canale + '/stato', { qos: 1 }); Desk.comandi(tg?.initData ? comando : null); });
  client.on('message', (n, b) => arriva(b));
  client.on('close', () => Desk.comandi(null));
  client.on('error', () => {});
  setTimeout(() => Desk.avviso('Non arrivano dati: il desk non risponde, o la rete è lenta.', true), 20000);
}
parti().catch(() => Desk.avviso('Non riesco ad aprire il desk. Chiudi e riapri l’app dal bot.'));
})();
