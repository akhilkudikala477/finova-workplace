const esbuild = require('esbuild'), fs = require('fs'), path = require('path');
const SRC = path.resolve(__dirname, '..'), SH = p => path.join(__dirname, 'shims', p);
function must(s, a, b, label) { if (!s.includes(a)) throw new Error('patch target missing: ' + label); return s.replace(a, () => b); }
const plugin = {
  name: 'browser-port', setup(b) {
    b.onResolve({ filter: /^(express|fs|path|crypto)$/ }, a => ({ path: SH(a.path + '.js') }));
    b.onResolve({ filter: /^(http|ws)$/ }, a => ({ path: SH('empty.js') }));
    b.onResolve({ filter: /^\.\/ai$/ }, () => ({ path: SH('ai.js') }));
    b.onLoad({ filter: /server[\\/]server\.js$/ }, a => {
      let s = fs.readFileSync(a.path, 'utf8');
      s = must(s, "const http = require('http');", '', 'http');
      s = must(s, "const { WebSocketServer } = require('ws');", '', 'ws');
      const u0 = s.indexOf("const safe = Date.now()"), u1 = s.indexOf("ok(res, { url: '/uploads/'");
      if (u0 < 0 || u1 < 0) throw new Error('upload patch');
      const u2 = s.indexOf('\n', u1); s = s.slice(0, u0) + "ok(res, { url: data, name: name || 'file', type: m[1] });" + s.slice(u2);
      const t0 = s.indexOf('// ---------- ws + loop'); if (t0 < 0) throw new Error('tail');
      s = s.slice(0, t0) + `const wss = { clients: new Set() }; hub.set(wss); globalThis.__wss = wss; globalThis.__app = app;
globalThis.__onConnect = ws => ws.send(JSON.stringify({ type: 'hello', clock: world.clockPayload(), presence: world.presenceMap() }));
setInterval(() => { try { world.tick(); } catch (e) { console.error('tick', e.message); } }, 1000);\n`;
      return { contents: s, loader: 'js', resolveDir: path.dirname(a.path) };
    });
  }
};
(async () => {
  fs.writeFileSync(SH('empty.js'), 'module.exports={};');
  await esbuild.build({ entryPoints: [path.join(__dirname, 'entry.js')], bundle: true, format: 'iife', platform: 'browser', outfile: path.join(__dirname, 'dist/server.bundle.js'), plugins: [plugin], define: { __dirname: '"/app/server"', 'process.env.NODE_ENV': '"production"' }, logLevel: 'warning', minify: false, loader: { '.json': 'json' } });
  console.log('server bundle', fs.statSync(path.join(__dirname, 'dist/server.bundle.js')).size);
})().catch(e => { console.error(e.message); process.exit(1); });
