// ---- browser-build helpers (dialogs, pages, finova bridge, live AI) ----
function askOk(msg) { return new Promise(res => { const m = modal(`<h3 style="margin-top:0">Please confirm</h3><p>${esc(msg)}</p><div class="row"><span class="grow"></span><button class="sec" id="aoN">Cancel</button><button id="aoY">OK</button></div>`); $('#aoN', m).onclick = () => { m.remove(); res(false); }; $('#aoY', m).onclick = () => { m.remove(); res(true); }; }); }
A.page = function (title, html) { const m = modal(`<div class="row" style="margin-bottom:8px"><b>${esc(title)}</b><span class="grow"></span><button class="sec sm" id="pgX">Close</button></div><iframe style="width:100%;height:70vh;border:1px solid var(--line);border-radius:8px;background:#fff"></iframe>`, true); $('iframe', m).srcdoc = html; $('#pgX', m).onclick = () => m.remove(); return m; };
A.finovaHtml = admin => (admin ? window.__FIN.admin : window.__FIN.index).replace('<head>', '<head>' + window.__FIN.bridge);
A.apiDocs = async function () {
  const j = await fetch('/finova-api/openapi.json').then(r => r.json()); const rows = [];
  Object.keys(j.paths || {}).forEach(p => Object.keys(j.paths[p]).forEach(mth => { const o = j.paths[p][mth]; rows.push(`<tr><td><b>${mth.toUpperCase()}</b></td><td><code>/finova-api${esc(p)}</code></td><td>${esc(o.summary || '')}</td></tr>`); }));
  A.page('Finova API (OpenAPI)', `<style>body{font:14px system-ui;padding:14px}td,th{border-bottom:1px solid #e2e8f0;padding:6px 8px;text-align:left}table{border-collapse:collapse;width:100%}</style><h3>${esc((j.info && j.info.title) || 'Finova API')}</h3><p>Try these in the <b>API</b> app (Postman-style). Auth: Bearer token from /v1/login.</p><table>${rows.join('')}</table>`);
};
window.addEventListener('message', async e => {
  const d = e.data; if (!d || !d.fv || !e.source) return;
  try { const r = await fetch(d.u, d.o); const body = await r.text(); e.source.postMessage({ fvr: 1, id: d.id, status: r.status, body }, '*'); }
  catch (er) { e.source.postMessage({ fvr: 1, id: d.id, err: String(er && er.message || er) }, '*'); }
});
A.enableAI = async function () {
  try { const s = window.claude && claude.use ? await claude.use('sample') : null; if (!s) { toast('Live AI not available here', 'The bots stay scripted. They still talk and call.'); return false; } window.__sample = s; toast('Live AI on', 'Bots will answer with Claude when you chat. First use may ask for permission.'); return true; }
  catch (e) { return false; }
};
A.downloadText = async function (name, text) {
  try { const d = window.claude && claude.use ? await claude.use('downloads') : null; if (d) { await d.save({ filename: name, data: text }); return; } } catch (e) {}
  const m = modal(`<h3 style="margin-top:0">${esc(name)}</h3><p class="mu">Copy this text into a file.</p><textarea style="min-height:50vh;font-family:monospace" readonly></textarea><div class="row"><span class="grow"></span><button id="dtC">Copy</button></div>`, true); $('textarea', m).value = text; $('#dtC', m).onclick = () => { try { navigator.clipboard.writeText(text); toast('Copied', ''); } catch (e) { $('textarea', m).select(); } };
};
