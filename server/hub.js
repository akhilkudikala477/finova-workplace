// WebSocket broadcast holder (set by server.js)
let wss = null;
module.exports = {
  set(w) { wss = w; },
  broadcast(obj) {
    if (!wss) return;
    const s = JSON.stringify(obj);
    wss.clients.forEach(c => { if (c.readyState === 1) c.send(s); });
  }
};
