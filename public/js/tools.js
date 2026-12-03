// BuildBot CI, CodeHub, ApiPad (Postman-like), DataPeek (DB), LogScope (logs)
(function () {
  // ---------------- CI
  const ci = { id: 'ci', title: 'BuildBot CI (Jenkins)', label: 'CI', icon: 'CI', color: '#ea580c', sel: null };
  A.register(ci);
  ci.mount = el => { el.innerHTML = '<div class="content" id="ciB"></div>'; };
  ci.show = async () => {
    const r = await fetch('/api/builds').then(r => r.json()), el = $('#ciB', ci.el); const sel = r.builds.find(b => b.n === ci.sel) || r.builds[0];
    el.innerHTML = `<div class="row"><h3 style="margin:0">Finova · develop → staging</h3><span class="grow"></span><span class="mu">${r.next ? 'Next build #' + r.next.n + ' planned Day ' + r.next.day + ' ~' + r.next.time : 'No more builds planned'}</span><button class="sec" id="ciAsk">Ask Sri about the next build</button></div>
    <div class="pane" style="margin-top:12px;gap:12px"><div class="card" style="width:300px;flex:none;padding:0">${r.builds.map(b => `<div class="li ${sel && sel.n === b.n ? 'on' : ''}" data-n="${b.n}"><b>#${b.n}</b> <span class="tag" style="background:#dcfce7;color:#166534">${b.status}</span>${b.n === r.current ? ' <span class="tag">deployed</span>' : ''}<small>${esc(simTxt(b.sim))} · ${esc(b.sha)}</small></div>`).join('') || '<p class="mu" style="padding:14px">No builds yet. The first build lands on Day 1 afternoon.</p>'}</div>
    <div class="card grow">${sel ? `<h3 style="margin-top:0">Build #${sel.n} <span class="mu" style="font-weight:400">(${esc(sel.branch)} @ ${esc(sel.sha)})</span></h3><b>Release notes</b><ul>${sel.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul><b>Commits</b><pre>${esc(sel.commits.join('\n'))}</pre><b>Console output</b><pre>[Pipeline] checkout develop\n[Pipeline] mvn -B clean verify\nTests run: 214, Failures: 0, Errors: 0, Skipped: 3\n[Sonar] Quality gate: PASSED\n[Pipeline] docker build finova-api:${sel.n}\n[Pipeline] deploy to staging (EKS)\nFinished: SUCCESS</pre><div class="mu">Always smoke-test a new build first, then retest the bugs marked "In QA".</div>` : '<p class="mu">Select a build.</p>'}</div></div>`;
    $$('.li', el).forEach(d => d.onclick = () => { ci.sel = Number(d.dataset.n); ci.show(); }); $('#ciAsk', el).onclick = async () => { await api('POST', '/builds/ask'); toast('Message sent', 'Sri will reply in your DM.', { app: 'chat', ch: 'dm:sri' }); };
  };
  ci.onEvent = ev => { if (ev.type === 'build' && A.cur === 'ci') ci.show(); };

  // ---------------- CodeHub
  const code = { id: 'code', title: 'CodeHub (GitHub)', label: 'Code', icon: '</>', color: '#334155', prs: [] };
  A.register(code);
  const SAMPLE = `import { test, expect } from '@playwright/test';\n\ntest.describe('Finova transfer', () => {\n  test('rejects an amount above the per-transaction limit', async ({ page }) => {\n    await page.goto('/finova/');\n    await page.getByPlaceholder('Mobile number').fill(process.env.FIN_MOBILE);\n    await page.getByPlaceholder('Password').fill(process.env.FIN_PASSWORD);\n    await page.getByRole('button', { name: 'Login' }).click();\n    await page.getByRole('button', { name: 'Send money' }).first().click();\n    await page.getByPlaceholder('Recipient mobile number').fill('9000000001');\n    await page.getByPlaceholder('Amount (₹)').fill('200001');\n    await page.getByPlaceholder('Enter PIN to confirm').fill(process.env.FIN_PIN);\n    await page.getByRole('button', { name: 'Send money' }).last().click();\n    await expect(page.locator('.err')).toContainText('Maximum ₹2,00,000');\n  });\n});`;
  code.mount = el => { el.innerHTML = '<div class="content" id="cdB"></div>'; };
  code.show = async o => { code.prs = (await fetch('/api/prs').then(r => r.json())).prs; paintC(o && o.pr); };
  function paintC(openId) {
    const el = $('#cdB', code.el);
    el.innerHTML = `<div class="row"><h3 style="margin:0">finova-technologies / <b>finova-qa-automation</b></h3><span class="grow"></span><button id="cdNew">+ New pull request</button></div>
    <div class="grid2" style="margin-top:12px"><div class="card"><h3 style="margin-top:0">Repositories</h3>${['finova-api (Spring Boot)', 'finova-web (React)', 'finova-mobile (Flutter)', 'finova-qa-automation'].map(r => `<div class="li" style="cursor:default"><b>${r}</b><small>default branch: develop</small></div>`).join('')}<p class="mu">Your automation repo. Every PR needs one review from Ravi.</p></div>
    <div class="card"><h3 style="margin-top:0">Pull requests</h3>${code.prs.slice().reverse().map(p => `<div class="li" data-p="${p.id}"><b>#${p.id} ${esc(p.title)}</b> <span class="tag" style="background:${p.status === 'Approved' || p.status === 'Merged' ? '#dcfce7' : p.status === 'Changes requested' ? '#ffedd5' : '#e2e8f0'}">${esc(p.status)}</span><small>${esc(p.branch)} · ${esc(simTxt(p.createdSim))}</small></div>`).join('') || '<p class="mu">No pull requests yet. Write an automation script and open one.</p>'}</div></div>`;
    $('#cdNew', el).onclick = newPr; $$('[data-p]', el).forEach(d => d.onclick = () => viewPr(Number(d.dataset.p)));
    if (openId) viewPr(openId);
  }
  function viewPr(id) {
    const p = code.prs.find(x => x.id === id); if (!p) return;
    const m = modal(`<div class="row"><h3 style="margin:0">#${p.id} ${esc(p.title)}</h3><span class="grow"></span><span class="tag">${esc(p.status)}</span></div><p>${esc(p.description)}</p><pre>${esc(p.code)}</pre><b>Reviews</b>${p.reviews.map(r => `<div class="cm"><b>${esc(person(r.by).name)}</b> · ${esc(r.verdict)}<ul>${r.comments.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>`).join('') || '<div class="mu">Waiting for review…</div>'}
      ${p.status === 'Changes requested' ? '<label>Updated code</label><textarea id="pUp" style="min-height:160px"></textarea><button id="pPush">Push update</button>' : ''}${p.status === 'Approved' ? '<button id="pMerge">Merge pull request</button>' : ''}`, true);
    if ($('#pUp', m)) { $('#pUp', m).value = p.code; $('#pPush', m).onclick = async () => { await api('POST', '/prs/' + id + '/update', { code: $('#pUp', m).value }); m.remove(); toast('Update pushed', 'Ravi will re-review.'); setTimeout(() => code.show(), 300); }; }
    if ($('#pMerge', m)) $('#pMerge', m).onclick = async () => { const r = await api('POST', '/prs/' + id + '/merge'); m.remove(); toast(r.ok ? 'Merged' : 'Cannot merge', r.error || 'Nice work.'); code.show(); };
  }
  function newPr() {
    const m = modal(`<h3>Open pull request</h3><label>Title</label><input id="pT" placeholder="Add Playwright test for transfer limits"><label>Description</label><textarea id="pD" style="min-height:60px" placeholder="What does it cover? Which story?"></textarea>
      <label>Code (your automation script)</label><textarea id="pC" style="min-height:240px;font-family:monospace"></textarea><div class="row" style="margin-top:8px"><button class="sec sm" id="pS">Insert sample Playwright test</button><span class="grow"></span><button class="sec" id="pX">Cancel</button><button id="pOk">Create PR</button></div><div id="pE" style="color:var(--red)"></div>`, true);
    $('#pS', m).onclick = () => $('#pC', m).value = SAMPLE; $('#pX', m).onclick = () => m.remove();
    $('#pOk', m).onclick = async () => { const r = await api('POST', '/prs', { title: $('#pT', m).value, description: $('#pD', m).value, code: $('#pC', m).value }); if (!r.ok) return $('#pE', m).textContent = r.error; m.remove(); toast('PR created', 'Ravi will review it soon.'); code.show(); };
  }
  code.onEvent = ev => { if (ev.type === 'pr' && A.cur === 'code') code.show(); };

  // ---------------- ApiPad
  const api_ = { id: 'api', title: 'ApiPad (Postman)', label: 'API', icon: '⇄', color: '#f97316', vars: { token: '' }, sel: 0 };
  A.register(api_);
  const COLL = [
    ['GET Health', 'GET', '/finova-api/health', '', false], ['GET SMS inbox (OTPs)', 'GET', '/finova-api/dev/sms', '', false],
    ['POST Register - send OTP', 'POST', '/finova-api/v1/register/otp', '{\n  "mobile": "9876543210"\n}', false], ['POST Register - verify', 'POST', '/finova-api/v1/register/verify', '{\n  "mobile": "9876543210",\n  "otp": "123456",\n  "password": "Abcdef1@",\n  "pin": "1234"\n}', false],
    ['POST Login (9000000001)', 'POST', '/finova-api/v1/login', '{\n  "mobile": "9000000001",\n  "password": "Test@1234"\n}', false], ['POST Login (9000000002)', 'POST', '/finova-api/v1/login', '{\n  "mobile": "9000000002",\n  "password": "Test@1234"\n}', false],
    ['GET Dashboard', 'GET', '/finova-api/v1/dashboard', '', true], ['GET Transactions', 'GET', '/finova-api/v1/transactions', '', true], ['GET Balance (by user id)', 'GET', '/finova-api/v1/accounts/U1001/balance', '', true],
    ['POST Transfer', 'POST', '/finova-api/v1/transfer', '{\n  "toMobile": "9000000001",\n  "amount": 100,\n  "note": "Lunch",\n  "pin": "4321"\n}', true], ['POST UPI collect', 'POST', '/finova-api/v1/upi/collect', '{\n  "payerMobile": "9000000001",\n  "amount": 500,\n  "note": "Split"\n}', true],
    ['GET Receipt', 'GET', '/finova-api/v1/receipts/T5001', '', true], ['POST Time shift (+6 min)', 'POST', '/finova-api/dev/time-shift', '{\n  "minutes": 6\n}', false], ['POST Time reset', 'POST', '/finova-api/dev/time-reset', '{}', false]];
  api_.mount = el => {
    el.innerHTML = `<div class="pane"><div class="side" style="width:260px"><div style="padding:10px"><b>Finova API</b><div class="mu" style="font-size:12px">Collection · Variables: <code>{{token}}</code> is set automatically after login. <a href="/finova-api/swagger" target="_blank">Swagger</a></div></div>${COLL.map((c, i) => `<div class="li" data-i="${i}"><b style="color:${{ GET: '#16a34a', POST: '#d97706' }[c[1]]}">${c[1]}</b> ${esc(c[0].replace(/^(GET|POST) /, ''))}</div>`).join('')}</div>
      <div class="content"><div class="row"><select id="aM" style="width:90px"><option>GET</option><option>POST</option><option>PUT</option><option>PATCH</option><option>DELETE</option></select><input id="aU" value="/finova-api/health"><button id="aGo">Send</button></div>
      <label>Headers (one per line)</label><textarea id="aH" style="min-height:56px;font-family:monospace">Content-Type: application/json</textarea><label>Body (JSON)</label><textarea id="aB" style="min-height:120px;font-family:monospace"></textarea>
      <div class="row" style="margin:10px 0"><b>Response</b><span id="aS" class="tag"></span><span id="aT" class="mu"></span><span class="grow"></span><span class="mu" id="aTok"></span></div><pre id="aR" style="min-height:140px">Press Send.</pre></div></div>`;
    $$('.li', el).forEach(d => d.onclick = () => { const c = COLL[Number(d.dataset.i)]; $('#aM', el).value = c[1]; $('#aU', el).value = c[2]; $('#aB', el).value = c[3]; $('#aH', el).value = 'Content-Type: application/json' + (c[4] ? '\nAuthorization: Bearer {{token}}' : ''); });
    $('#aGo', el).onclick = send;
  };
  api_.show = () => { $('#aTok', api_.el).textContent = api_.vars.token ? 'token set ✓' : 'no token yet (run a Login request)'; };
  async function send() {
    const el = api_.el, sub = s => s.replace(/\{\{token\}\}/g, api_.vars.token || ''), method = $('#aM', el).value, headers = {};
    sub($('#aH', el).value).split('\n').forEach(l => { const i = l.indexOf(':'); if (i > 0) headers[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
    const body = sub($('#aB', el).value).trim(); const t0 = performance.now(); $('#aR', el).textContent = 'Sending…';
    try { const r = await fetch(sub($('#aU', el).value), { method, headers, body: ['GET', 'HEAD'].includes(method) || !body ? undefined : body }); const txt = await r.text(); let out = txt; try { const j = JSON.parse(txt); out = JSON.stringify(j, null, 2); if (j.token) { api_.vars.token = j.token; $('#aTok', el).textContent = 'token set ✓'; } } catch (e) {}
      $('#aS', el).textContent = r.status + ' ' + r.statusText; $('#aS', el).style.background = r.ok ? '#dcfce7' : '#fee2e2'; $('#aT', el).textContent = Math.round(performance.now() - t0) + ' ms'; $('#aR', el).textContent = out; }
    catch (e) { $('#aS', el).textContent = 'Error'; $('#aR', el).textContent = String(e); }
  }

  // ---------------- DataPeek
  const dp = { id: 'data', title: 'DataPeek (DB console)', label: 'DB', icon: 'DB', color: '#0369a1' };
  A.register(dp);
  dp.mount = el => { el.innerHTML = `<div class="content"><h3 style="margin-top:0">Staging database (read-only)</h3><div class="mu">Tables: <code>users</code>, <code>transactions</code>, <code>otps</code>, <code>upi_requests</code>, <code>audit_log</code>. Supports <code>SELECT cols FROM table [WHERE a = 1 AND b = 'x'] [ORDER BY col DESC] [LIMIT n]</code>.</div>
    <textarea id="dQ" style="min-height:70px;font-family:monospace;margin-top:8px">SELECT * FROM users</textarea><div class="row" style="margin:8px 0"><button id="dGo">Run</button><button class="sec sm" data-q="SELECT * FROM transactions ORDER BY created_at DESC LIMIT 20">Latest txns</button><button class="sec sm" data-q="SELECT mobile, balance, locked, failed_pins FROM users">Balances</button><button class="sec sm" data-q="SELECT * FROM otps ORDER BY created_at DESC LIMIT 10">OTPs</button><span id="dMsg" class="mu"></span></div><div class="card" style="overflow:auto"><div id="dR" class="mu">Run a query.</div></div></div>`;
    $('#dGo', el).onclick = run; $$('[data-q]', el).forEach(b => b.onclick = () => { $('#dQ', el).value = b.dataset.q; run(); }); };
  async function run() { const r = await api('POST', '/sql', { sql: $('#dQ', dp.el).value }), out = $('#dR', dp.el); if (r.error) { out.innerHTML = '<span style="color:var(--red)">' + esc(r.error) + '</span>'; return; }
    $('#dMsg', dp.el).textContent = r.rows.length + ' row(s)'; out.innerHTML = `<table><tr>${r.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${r.rows.map(x => `<tr>${r.columns.map(c => `<td>${esc(x[c])}</td>`).join('')}</tr>`).join('')}</table>`; }

  // ---------------- LogScope
  const lg = { id: 'logs', title: 'LogScope (application logs)', label: 'Logs', icon: '≣', color: '#475569', level: 'ALL' };
  A.register(lg);
  lg.mount = el => { el.innerHTML = `<div class="content"><div class="row"><h3 style="margin:0">finova-api · staging logs</h3><span class="grow"></span><select id="lL" style="width:100px"><option>ALL</option><option>INFO</option><option>WARN</option><option>ERROR</option></select><input id="lS" placeholder="search" style="width:180px"><button id="lR" class="sec">Refresh</button></div><pre id="lB" style="margin-top:10px;min-height:300px">Loading…</pre></div>`;
    $('#lR', el).onclick = lg.show; $('#lL', el).onchange = lg.show; $('#lS', el).oninput = lg.show; };
  lg.show = async () => { const r = await fetch('/api/logs').then(r => r.json()), q = ($('#lS', lg.el).value || '').toLowerCase(), lv = $('#lL', lg.el).value;
    const rows = r.logs.filter(l => (lv === 'ALL' || l.level === lv) && (!q || l.msg.toLowerCase().includes(q))); $('#lB', lg.el).textContent = rows.map(l => l.ts + ' ' + l.level.padEnd(5) + ' ' + l.msg).join('\n') || 'No log lines.'; };
})();
