// Tiny in-browser stand-in for Express: routers, params, middleware, json responses.
function compile(p) { const keys = []; const src = p.replace(/\/+$/, '').replace(/[.*+?^${}()|[\]\\]/g, m => (m === ':' ? m : '\\' + m)).replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }); return { re: new RegExp('^' + src + '/?$'), keys }; }
function Router() {
  const stack = [];
  function handle(req, res, done) {
    let i = 0; const basePath = req.path, baseUrl = req.baseUrl || '';
    const next = err => {
      if (err) { req.path = basePath; req.baseUrl = baseUrl; return done ? done(err) : res.status(500).json({ error: String(err.message || err) }); }
      const l = stack[i++];
      if (!l) { req.path = basePath; req.baseUrl = baseUrl; return done && done(); }
      let params = null;
      if (l.type === 'route') { if (l.method !== req.method) return next(); const m = l.c.re.exec(req.path); if (!m) return next(); params = {}; l.c.keys.forEach((k, n) => params[k] = decodeURIComponent(m[n + 1])); }
      else if (l.prefix) { if (!(req.path === l.prefix || req.path.startsWith(l.prefix + '/'))) return next(); }
      if (params) req.params = Object.assign({}, req.params, params);
      const fns = l.fns.slice(); let k = 0;
      const run = e => {
        if (e) return next(e);
        const f = fns[k++]; if (!f) return l.type === 'use' && l.prefix ? (req.path = basePath, req.baseUrl = baseUrl, next()) : next();
        try {
          if (l.type === 'use' && l.prefix && k === 1) { req.baseUrl = baseUrl + l.prefix; req.path = req.path.slice(l.prefix.length) || '/'; }
          const r = f(req, res, run); if (r && r.catch) r.catch(er => { console.error(er); if (!res.done) res.status(500).json({ error: String(er && er.message || er) }); });
        } catch (er) { console.error(er); if (!res.done) res.status(500).json({ error: String(er && er.message || er) }); }
      };
      run();
    };
    next();
  }
  const r = (req, res, next) => handle(req, res, next);
  r.stack = stack; r.handle = handle;
  r.use = function (a, ...fns) { if (typeof a === 'function') stack.push({ type: 'use', prefix: '', fns: [a, ...fns] }); else stack.push({ type: 'use', prefix: a.replace(/\/+$/, ''), fns }); return r; };
  ['get', 'post', 'put', 'patch', 'delete'].forEach(m => { r[m] = (p, ...fns) => { stack.push({ type: 'route', method: m.toUpperCase(), c: compile(p), fns: fns.flat() }); return r; }; });
  return r;
}
function express() { return Router(); }
express.Router = Router;
express.json = () => (req, res, next) => next();
express.static = () => (req, res, next) => next();
// dispatch(app, method, url, body, headers) -> Promise<{status, headers, body}>
express.dispatch = function (app, method, url, body, headers) {
  return new Promise(resolve => {
    const u = new URL(url, 'http://x'); const q = {}; u.searchParams.forEach((v, k) => q[k] = v);
    const hs = {}; Object.keys(headers || {}).forEach(k => hs[k.toLowerCase()] = headers[k]);
    const req = { method: method.toUpperCase(), path: u.pathname, url: u.pathname + u.search, query: q, params: {}, body: body === undefined ? {} : body, headers: hs, baseUrl: '', get: n => hs[String(n).toLowerCase()] };
    const out = { status: 200, headers: {} };
    const res = { done: false, status(c) { out.status = c; return res; }, set(k, v) { out.headers[String(k).toLowerCase()] = v; return res; }, type(t) { out.headers['content-type'] = t === 'html' ? 'text/html' : t; return res; },
      json(o) { out.headers['content-type'] = 'application/json'; return res.send(JSON.stringify(o)); },
      send(x) { if (res.done) return res; res.done = true; if (x && typeof x === 'object') { out.headers['content-type'] = 'application/json'; x = JSON.stringify(x); } out.body = String(x == null ? '' : x); resolve(out); return res; }, end() { return res.send(''); } };
    app(req, res, () => { if (!res.done) { res.status(404).json({ ok: false, error: 'Not found: ' + req.path }); } });
  });
};
module.exports = express;
