/* Live sync between phones with no server of our own.
   const net = await Net.open({room, host:true|false, onMsg(obj), onStatus(connectedCount)});
   net.send(obj)   host -> every player, player -> host. Returns false when offline.
   Needs mqtt.min.js loaded first, and https (or localhost).
   Every message goes through all brokers at once and is de-duplicated, so one broker being down is harmless.
   shortcut: public brokers give no uptime promise, move to an own broker or Cloudflare if games drop. */
globalThis.Net = {
  brokers: ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'],
  newRoom() {
    const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
    return [...crypto.getRandomValues(new Uint8Array(12))].map(b => abc[b % abc.length]).join('');
  },
  async open({ room, host, onMsg, onStatus = () => {} }) {
    const enc = new TextEncoder(), dec = new TextDecoder();
    const sha = t => crypto.subtle.digest('SHA-256', enc.encode(t));
    const key = await crypto.subtle.importKey('raw', await sha('kohoul-key:' + room), 'AES-GCM', false, ['encrypt', 'decrypt']);
    const id = [...new Uint8Array(await sha('kohoul-topic:' + room))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
    const down = `kohoul/${id}/down`, up = `kohoul/${id}/up`;
    const inbox = host ? up : down, outbox = host ? down : up;
    const seen = new Set();
    const status = () => onStatus(clients.filter(c => c.connected).length);
    const clients = Net.brokers.map(url => {
      const c = mqtt.connect(url, { reconnectPeriod: 2000, connectTimeout: 8000, keepalive: 20, clean: true });
      c.on('connect', () => { c.subscribe(inbox, { qos: 1 }); status(); });
      c.on('close', status);
      c.on('error', () => {});
      c.on('message', async (_, buf) => {
        try {
          const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12));
          const { i, m } = JSON.parse(dec.decode(plain));
          if (seen.has(i)) return;
          seen.add(i);
          if (seen.size > 500) seen.delete(seen.values().next().value);
          onMsg(m);
        } catch { /* a stranger's message on a public broker */ }
      });
      return c;
    });
    return {
      async send(m) {
        const live = clients.filter(c => c.connected);
        if (!live.length) return false;
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify({ i: crypto.randomUUID(), m }))));
        const out = new Uint8Array(12 + body.length);
        out.set(iv); out.set(body, 12);
        for (const c of live) c.publish(outbox, out, { qos: 1 });
        return true;
      },
      close() { clients.forEach(c => c.end(true)); }
    };
  }
};
