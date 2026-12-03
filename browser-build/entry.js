require('./shims/buffer.js');
const fs = require('./shims/fs.js');
fs.preload('/app/hidden/bugs.json', JSON.stringify(require('../hidden/bugs.json')));
const express = require('./shims/express.js');
require('../server/server.js');
const wss = globalThis.__wss;
class FakeWS {
  constructor() { this.readyState = 0; wss.clients.add(this); setTimeout(() => { this.readyState = 1; if (this.onopen) this.onopen({}); globalThis.__onConnect(this); }, 0); }
  send(s) { setTimeout(() => { if (this.onmessage) this.onmessage({ data: s }); }, 0); }
  close() { this.readyState = 3; wss.clients.delete(this); }
}
window.WebSocket = FakeWS;
const realFetch = window.fetch.bind(window);
window.fetch = async function (input, init) {
  const url = typeof input === 'string' ? input : (input && input.url) || String(input), o = init || {};
  const path = url.replace(/^https?:\/\/[^/]+/, '');
  if (/^\/(api|finova-api)(\/|\?|$)/.test(path)) {
    let body; if (typeof o.body === 'string') { try { body = JSON.parse(o.body); } catch (e) { body = {}; } }
    let hs = o.headers || {}; if (typeof Headers !== 'undefined' && hs instanceof Headers) { const t = {}; hs.forEach((v, k) => t[k] = v); hs = t; }
    const r = await express.dispatch(globalThis.__app, o.method || 'GET', path, body, hs);
    return new Response(r.body, { status: r.status, headers: r.headers });
  }
  return realFetch(input, init);
};
