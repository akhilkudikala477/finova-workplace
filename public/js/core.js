// Core: state, helpers, websocket, dock, clock, toasts
const A = { me: null, users: [], channels: [], by: {}, settings: {}, clock: {}, presence: {}, apps: {}, order: [], cur: null, badge: {}, build: 1, deployed: 0, ai: {}, ws: null };
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const H = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
async function api(method, path, body) {
  try { const r = await fetch('/api' + path, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); return await r.json(); }
  catch (e) { return { ok: false, error: 'Server not reachable. Is "npm start" still running?' }; }
}
const fmtMin = m => { m = Math.floor(m); const h = Math.floor(m / 60), mm = m % 60; return ((h + 11) % 12 + 1) + ':' + String(mm).padStart(2, '0') + ' ' + (h >= 12 ? 'PM' : 'AM'); };
const simTxt = s => s ? 'Day ' + s.day + ' · ' + fmtMin(s.minute) : '';
const person = id => A.by[id] || { id, name: id, role: '', color: '#64748b', handle: id };
const initials = n => n.replace(/["(),]/g, '').split(/\s+/).filter(w => !/^(Dr\.|Dev)$/.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
const avatar = (id, sm, dot) => { const p = person(id); return `<span class="avatar ${sm ? 'sm' : ''}" style="background:${p.color}" title="${esc(p.name)}">${esc(initials(p.name))}${dot ? '<i class="dot ' + (A.presence[id] || 'offline') + '"></i>' : ''}</span>`; };
const mentions = t => esc(t).replace(/@([a-z.]+)/gi, '<span class="mention">@$1</span>');
function toast(title, text, action) {
  const t = H(`<div class="toast"><b>${esc(title)}</b><span>${esc(text || '')}</span></div>`);
  t.onclick = () => { t.remove(); if (action && action.app) A.open(action.app, action); };
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), 9000); if ($('#toasts').children.length > 4) $('#toasts').firstChild.remove();
  beep();
}
let actx; function beep() { if (!A.settings.sound) return; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 740; g.gain.value = .04; o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + .09); } catch (e) {} }
function modal(html, wide) { const m = H(`<div class="modal"><div class="mbox" ${wide ? 'style="width:min(980px,100%)"' : ''}>${html}</div></div>`); m.addEventListener('mousedown', e => { if (e.target === m) m.remove(); }); $('#overlay').appendChild(m); return m; }
function closeModals() { $('#overlay').innerHTML = ''; }
function fileToUpload(file) { return new Promise(res => { const r = new FileReader(); r.onload = async () => res(await api('POST', '/upload', { name: file.name, data: r.result })); r.readAsDataURL(file); }); }

A.register = app => { A.apps[app.id] = app; A.order.push(app.id); };
A.open = (id, opts) => {
  if (!A.apps[id]) return; A.cur = id; A.badge[id] = 0;
  $$('#stage .app').forEach(e => e.classList.toggle('on', e.dataset.app === id));
  $$('#dock .dk').forEach(e => e.classList.toggle('on', e.dataset.app === id));
  const app = A.apps[id]; if (app.show) app.show(opts || {}); A.paintDock();
};
A.paintDock = () => $$('#dock .dk').forEach(e => { const b = A.badge[e.dataset.app] || 0; let x = $('.bdg', e); if (b && A.cur !== e.dataset.app) { if (!x) { x = H('<i class="bdg"></i>'); e.appendChild(x); } x.textContent = b > 9 ? '9+' : b; } else if (x) x.remove(); });
A.bump = id => { if (A.cur !== id) { A.badge[id] = (A.badge[id] || 0) + 1; A.paintDock(); } };

function paintClock() {
  const c = A.clock; if (!c.label) return;
  $('#clkDay').textContent = 'Day ' + c.day + ' · ' + c.label.replace(/^(\w+),?\s*/, '$1 ').replace(/ 2026$/, '');
  $('#clkTime').textContent = c.time; $('#clkPlay').textContent = c.running ? '❚❚' : '▶'; { const sp = $('#clkSpeed'), v = String(A.settings.speed || 10); if (![...sp.options].some(o => o.value === v)) { const o = document.createElement('option'); o.value = v; o.textContent = v + '×'; sp.appendChild(o); } sp.value = v; }
  $('#clkNext').disabled = c.ended; $('#clkNext').style.opacity = c.ended ? .4 : 1;
  $('#clkDayBtn').className = c.ended ? '' : 'sec';
  const o = $('#envStat'); const dep = A.deployed;
  o.textContent = !dep ? 'Staging: no build yet' : A.outage ? 'Staging DOWN' : 'Staging · build #' + A.build; o.className = 'pill ' + (!dep ? '' : A.outage ? 'bad' : 'ok');
}
function onWS(ev) {
  switch (ev.type) {
    case 'hello': case 'clock': A.clock = ev.clock; A.build = ev.clock.build; A.deployed = ev.clock.deployed; A.outage = ev.clock.outage; if (ev.presence) { A.presence = ev.presence; } paintClock(); break;
    case 'toast': toast(ev.title, ev.text, ev.action); break;
    case 'build': A.bump('ci'); break;
    case 'mail': if (ev.mail.folder === 'inbox') A.bump('mail'); break;
    case 'issue': A.bump('board'); break;
    case 'reset': location.reload(); return;
  }
  Object.values(A.apps).forEach(a => a.onEvent && a.onEvent(ev));
}
function connect() {
  const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'); A.ws = ws;
  ws.onmessage = e => { try { onWS(JSON.parse(e.data)); } catch (err) { console.error(err); } };
  ws.onclose = () => setTimeout(connect, 1500);
}
A.call = async ids => { const r = await api('POST', '/call/start', { with: ids }); if (!r.ok) toast('Cannot start the call', r.error || 'Try again in a moment.'); };
A.start = async function () {
  const b = await fetch('/api/boot').then(r => r.json()).catch(() => null);
  if (!b) { document.body.innerHTML = '<p style="padding:30px;font:16px system-ui">Cannot reach the server. Run <code>npm start</code> and open http://localhost:3000</p>'; return; }
  A.me = b.me; A.users = b.users; A.channels = b.channels; A.users.forEach(u => A.by[u.id] = u); A.settings = b.settings; A.clock = b.clock; A.presence = b.presence; A.build = b.build; A.deployed = b.deployed; A.outage = b.outage; A.ai = b.ai; A.onboarding = b.onboarding;
  const dock = $('#dock'), stage = $('#stage');
  const groups = [['chat', 'mail', 'calendar'], ['board', 'tests', 'wiki', 'code'], ['finova', 'ci', 'api', 'data', 'logs'], ['people', 'drive', 'notes']];
  groups.forEach((g, gi) => { if (gi) dock.appendChild(H('<div class="sepd"></div>')); g.forEach(id => { const a = A.apps[id]; if (!a) return;
    const d = H(`<div class="dk" data-app="${id}" title="${esc(a.title)}"><i style="background:${a.color}">${esc(a.icon)}</i><span>${esc(a.label || a.title)}</span></div>`); d.onclick = () => A.open(id); dock.appendChild(d);
    const el = H(`<div class="app" data-app="${id}"></div>`); stage.appendChild(el); a.el = el; a.mount && a.mount(el); }); });
  A.order.filter(id => !groups.flat().includes(id)).forEach(id => { const a = A.apps[id]; const el = H(`<div class="app" data-app="${id}"></div>`); stage.appendChild(el); a.el = el; a.mount && a.mount(el); });
  $('#clkPlay').onclick = () => api('POST', '/clock', { action: A.clock.running ? 'pause' : 'play' });
  $('#clkNext').onclick = () => api('POST', '/clock', { action: 'next' });
  $('#clkDayBtn').onclick = async () => { if (!A.clock.ended && !confirm('Day ' + A.clock.day + ' is not over yet. Skip to the next day? Unfinished events will be missed.')) return; await api('POST', '/clock', { action: 'nextday' }); };
  $('#clkSpeed').onchange = e => { api('POST', '/clock', { action: 'speed', value: e.target.value }); A.settings.speed = Number(e.target.value); };
  $('#coachBtn').onclick = () => A.open('coach');
  paintClock(); connect(); A.open('chat');
  if (!localStorage.getItem('fw_welcome')) A.welcome();
};
A.welcome = function () {
  const m = modal(`<h3>Welcome to Finova Technologies, Akhil 👋</h3>
  <p>This is your first day as a QA Engineer. Everything here works like a real software company: your team talks to you in chat, sends mails, invites you to meetings and ships builds. The team members are AI bots, each with their own personality.</p>
  <p><b>Your first 10 minutes</b></p>
  <ol><li>Open <b>Mail</b>. Pooja sent your welcome mail. Read it and follow the Day 1 schedule.</li>
  <li>Open <b>People</b> (HR/IT) and complete the onboarding checklist.</li>
  <li>When a meeting starts you will get a notification. Open <b>Calendar</b> and press <b>Join</b>. You can also <b>Schedule meeting</b> yourself: pick teammates, day, time and agenda. Ask questions, the team answers.</li>
  <li>Test the <b>Finova Web</b> app, raise bugs in <b>Board</b>, write test cases in <b>Tests</b>.</li>
  <li>At the end of each day send an EOD status mail to Meera.</li></ol>
  <p class="mu">Time moves by itself (see the clock on top). Use <b>Next event</b> to skip waiting and <b>Next day</b> when a day is over. The <b>Coach</b> button gives hints and feedback. Working remotely? Read the <b>Remote Work Playbook</b> in Wiki.</p>
  <div class="row"><span class="grow"></span><button id="wgo">Start Day 1</button></div>`);
  $('#wgo', m).onclick = () => { localStorage.setItem('fw_welcome', '1'); m.remove(); };
};
