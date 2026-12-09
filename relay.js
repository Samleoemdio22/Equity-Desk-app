(() => {
  const tg = window.Telegram?.WebApp;
  const ui = window.EquityUI;
  const params = new URLSearchParams(location.hash.slice(1));
  const topic = params.get('t'), encodedKey = params.get('k');
  const encoder = new TextEncoder();
  const stateAAD = encoder.encode('equity-desk:v1:state');
  const controlAAD = encoder.encode('equity-desk:v1:control');
  let latest = 0, reserve = false, client, channel, aes;
  try {
    tg?.ready();
    tg?.expand();
    tg?.setHeaderColor?.('#10141c');
    tg?.setBackgroundColor?.('#10141c');
  } catch {}

  function decode64(encoded) {
    const value = encoded.replace(/-/g,'+').replace(/_/g,'/');
    return Uint8Array.from(atob(value.padEnd(Math.ceil(value.length/4)*4,'=')),ch=>ch.charCodeAt(0));
  }
  const action = () => client?.connected ? cancelWake : undefined;
  async function ingest(packet, fallback) {
    if (packet.byteLength < 28 || packet.byteLength > 262144) return;
    try {
      const raw = await crypto.subtle.decrypt({name:'AES-GCM',iv:packet.slice(0,12),additionalData:stateAAD},
        aes,packet.slice(12));
      const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'));
      const next = JSON.parse(await new Response(stream).text());
      if (!next.paper || !Number.isFinite(next.relay_at) || next.relay_at > Date.now()/1000+90 ||
          next.relay_at < latest || (fallback && !reserve && next.relay_at === latest)) return;
      latest = next.relay_at; reserve = fallback;
      ui.receive(next,fallback,action());
    } catch {}
  }
  async function cancelWake(id) {
    if (!client?.connected || !tg?.initData) throw new Error();
    const nonce = crypto.getRandomValues(new Uint8Array(12));
    const raw = encoder.encode(JSON.stringify({action:'cancel',id,expires:Math.floor(Date.now()/1000)+60,init:tg.initData}));
    const sealed = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce,additionalData:controlAAD},aes,raw));
    const packet = new Uint8Array(nonce.length+sealed.length);
    packet.set(nonce); packet.set(sealed,nonce.length);
    return new Promise((ok,fail)=>client.publish(channel+'/control',packet,{qos:1},err=>err ? fail(err) : ok()));
  }
  async function pollFallback() {
    if (latest && !reserve && Date.now()/1000-latest < 110) return;
    try {
      const response = await fetch('https://ntfy.sh/eq-'+topic+'/json?poll=1&since=1h',
        {cache:'no-store',signal:AbortSignal.timeout?.(9000)});
      if (!response.ok) return;
      for (const line of (await response.text()).trim().split('\n').reverse()) {
        if (!line) continue;
        const event = JSON.parse(line);
        if (event.event === 'message' && event.message.startsWith('eq1.')) {
          await ingest(decode64(event.message.slice(4)),true); break;
        }
      }
    } catch {}
  }
  async function start() {
    if (!topic || !/^[a-f0-9]{48}$/.test(topic) || !encodedKey || !/^[A-Za-z0-9_-]{43}$/.test(encodedKey)) {
      ui.connecting('Per vedere i tuoi dati, apri Equity Desk dal pulsante nella chat del bot.',true); return;
    }
    if (!window.crypto?.subtle || !window.DecompressionStream) {
      ui.connecting('Aggiorna Telegram o apri il collegamento in una versione recente di Safari.'); return;
    }
    aes = await crypto.subtle.importKey('raw',decode64(encodedKey),'AES-GCM',false,['encrypt','decrypt']);
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(topic+':mqtt')));
    channel = 'ed/' + Array.from(digest.slice(0,16),byte=>byte.toString(16).padStart(2,'0')).join('');
    ui.connecting('In attesa del primo aggiornamento cifrato.');
    if (window.mqtt) {
      client = mqtt.connect('wss://public.cloud.shiftr.io:443/',{username:'public',password:'public',
        reconnectPeriod:5000,connectTimeout:10000});
      client.on('connect',() => { client.subscribe(channel+'/state',{qos:1}); ui.controls(action()); });
      client.on('message',(name,bytes) => {if (name === channel+'/state') ingest(bytes,false);});
      client.on('close',() => ui.controls(undefined));
      client.on('error',() => {});
    }
    setInterval(pollFallback,45000);
    setTimeout(() => {
      ui.connecting('Connessione in corso. Controllo anche il canale di riserva.');
      pollFallback();
    },15000);
    setInterval(ui.status,30000);
    document.addEventListener('visibilitychange',() => {
      if (!document.hidden) { ui.status(); pollFallback(); }
    });
  }
  start().catch(() => ui.connecting('Impossibile aprire il desk. Riapri la Mini App da Telegram.',true));
})();
