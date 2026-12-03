// WikiPad, PeopleDesk, Drive, Notes, Finova Web, Coach
(function () {
  const md = t => { let h = esc(t).replace(/^### (.*)$/gm, '<h4>$1</h4>').replace(/^## (.*)$/gm, '<h3>$1</h3>').replace(/^# (.*)$/gm, '<h2>$1</h2>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');
    const lines = h.split('\n'), out = []; let tbl = [], ul = false;
    const flushT = () => { if (tbl.length) { const rows = tbl.filter(r => !/^\|[-| ]+\|$/.test(r)); out.push('<table>' + rows.map((r, i) => '<tr>' + r.split('|').slice(1, -1).map(c => `<${i ? 'td' : 'th'}>${c.trim()}</${i ? 'td' : 'th'}>`).join('') + '</tr>').join('') + '</table>'); tbl = []; } };
    lines.forEach(l => { if (/^\|.*\|$/.test(l.trim())) { tbl.push(l.trim()); return; } flushT(); if (/^- /.test(l)) { if (!ul) { out.push('<ul>'); ul = true; } out.push('<li>' + l.slice(2) + '</li>'); return; } if (ul) { out.push('</ul>'); ul = false; } out.push(/^<h/.test(l) ? l : l ? '<p style="margin:4px 0">' + l + '</p>' : ''); });
    flushT(); if (ul) out.push('</ul>'); return out.join('\n'); };

  const wiki = { id: 'wiki', title: 'WikiPad (Confluence)', label: 'Wiki', icon: 'W', color: '#0ea5e9', pages: [], sel: 'overview' };
  A.register(wiki);
  wiki.mount = el => { el.innerHTML = '<div class="pane"><div class="side" id="wL"></div><div class="content"><div class="card" id="wB" style="max-width:860px"></div></div></div>'; };
  wiki.show = async o => { if (!wiki.pages.length) wiki.pages = (await fetch('/api/wiki').then(r => r.json())).pages; paintW(); };
  function paintW() { $('#wL', wiki.el).innerHTML = '<div style="padding:12px"><b>Finova space</b></div>' + wiki.pages.map(p => `<div class="li ${p.id === wiki.sel ? 'on' : ''}" data-p="${p.id}">${esc(p.title)}</div>`).join(''); $$('.li', wiki.el).forEach(d => d.onclick = () => { wiki.sel = d.dataset.p; paintW(); });
    const p = wiki.pages.find(x => x.id === wiki.sel); $('#wB', wiki.el).innerHTML = md(p.body); }

  const pd = { id: 'people', title: 'PeopleDesk (HR & IT portal)', label: 'People', icon: 'HR', color: '#f59e0b', tab: 'onb' };
  A.register(pd);
  pd.mount = el => { el.innerHTML = '<div class="content" id="pdB"></div>'; };
  pd.show = () => paintP();
  async function paintP() {
    const b = await fetch('/api/boot').then(r => r.json()), t = (await fetch('/api/tickets').then(r => r.json())).tickets, el = $('#pdB', pd.el);
    const done = b.onboarding.filter(x => x.done).length;
    el.innerHTML = `<div class="tabs"><div data-t="onb">Onboarding</div><div data-t="it">IT helpdesk</div><div data-t="dir">Directory</div><div data-t="ann">Announcements</div></div><div id="pdT"></div>`;
    $$('.tabs div', el).forEach(d => { d.classList.toggle('on', d.dataset.t === pd.tab); d.onclick = () => { pd.tab = d.dataset.t; paintP(); }; });
    const T = $('#pdT', el);
    if (pd.tab === 'onb') { T.innerHTML = `<div class="card"><div class="row"><h3 style="margin:0">Joining checklist</h3><span class="grow"></span><b>${done}/${b.onboarding.length}</b></div><div class="bar" style="margin:8px 0 12px"><i style="width:${done / b.onboarding.length * 100}%"></i></div>${b.onboarding.map(i => `<label style="display:flex;gap:8px;align-items:center;font-size:14px;color:var(--ink);margin:6px 0"><input type="checkbox" style="width:auto" data-o="${i.id}" ${i.done ? 'checked' : ''}> ${esc(i.label)}</label>`).join('')}<p class="mu">Tick items as you complete them. HR (Pooja) follows up on the asset form and policies.</p></div>`;
      $$('[data-o]', T).forEach(c => c.onchange = async () => { await api('POST', '/onboarding/' + c.dataset.o); paintP(); }); }
    if (pd.tab === 'it') { T.innerHTML = `<div class="card"><h3 style="margin-top:0">Raise a ticket</h3><div class="grid2"><input id="tT" placeholder="Title, e.g. VPN not connecting"><input id="tD" placeholder="Details"></div><button id="tGo" style="margin-top:8px">Submit ticket</button></div><div class="card" style="margin-top:10px"><h3 style="margin-top:0">My tickets</h3>${t.map(x => `<div class="cm"><b>${x.id}</b> ${esc(x.title)} <span class="tag">${x.status}</span>${x.replies.map(r => `<div class="mailbody"><b>${esc(person(r.by).name)}:</b> ${esc(r.text)}</div>`).join('')}</div>`).join('') || '<span class="mu">No tickets.</span>'}</div>`;
      $('#tGo', T).onclick = async () => { const r = await api('POST', '/tickets', { title: $('#tT', T).value, detail: $('#tD', T).value }); if (!r.ok) return toast('Ticket', r.error); paintP(); }; }
    if (pd.tab === 'dir') T.innerHTML = `<div class="card"><table><tr><th></th><th>Name</th><th>Role</th><th>Slack</th><th>Status</th></tr>${A.users.map(u => `<tr><td>${avatar(u.id)}</td><td><b>${esc(u.name)}</b></td><td>${esc(u.role)}</td><td>@${esc(u.handle)}</td><td>${esc(A.presence[u.id] || 'offline')}</td></tr>`).join('')}</table></div>`;
    if (pd.tab === 'ann') T.innerHTML = `<div class="card"><h3 style="margin-top:0">Announcements</h3><div class="cm"><b>Release 1.0 launch: 15 Dec 2026</b><div>Code freeze 11 Dec. All hands demo on launch day.</div></div><div class="cm"><b>Timesheets due Friday</b><div>Please fill your timesheets in the portal.</div></div><div class="cm"><b>Security reminder</b><div>Never share OTPs or credentials in chat. Use the password manager.</div></div></div>`;
  }

  const dr = { id: 'drive', title: 'Drive (shared files)', label: 'Drive', icon: 'D', color: '#16a34a', sel: null };
  A.register(dr);
  dr.mount = el => { el.innerHTML = '<div class="pane"><div class="side" id="dL"></div><div class="content"><div class="card" id="dB"><span class="mu">Select a file.</span></div></div></div>'; };
  dr.show = async () => { const f = (await fetch('/api/drive').then(r => r.json())).files; $('#dL', dr.el).innerHTML = '<div style="padding:12px"><b>Shared drive</b></div>' + f.map(x => `<div class="li ${dr.sel === x.id ? 'on' : ''}" data-f="${x.id}">${esc(x.name)}<small>${esc(x.kind)}</small></div>`).join('');
    $$('.li', dr.el).forEach(d => d.onclick = () => { dr.sel = d.dataset.f; const x = f.find(y => y.id === dr.sel); $('#dB', dr.el).innerHTML = `<h3 style="margin-top:0">${esc(x.name)}</h3><pre style="white-space:pre-wrap">${esc(x.body)}</pre><button class="sec sm" id="dCopy">Copy</button>`; $('#dCopy', dr.el).onclick = () => navigator.clipboard && navigator.clipboard.writeText(x.body); $$('.li', dr.el).forEach(z => z.classList.toggle('on', z === d)); }); };

  const nt = { id: 'notes', title: 'Notes & Tasks', label: 'Notes', icon: '✎', color: '#a855f7', todos: [] };
  A.register(nt);
  nt.mount = el => { el.innerHTML = '<div class="content"><div class="grid2"><div><h3 style="margin-top:0">My notes</h3><textarea id="nN" style="min-height:420px" placeholder="Meeting notes, questions for Sneha, test ideas…"></textarea></div><div><h3 style="margin-top:0">To-do</h3><div class="row"><input id="nT" placeholder="Add a task and press Enter"></div><div id="nL" style="margin-top:8px"></div></div></div></div>'; let tm; $('#nN', el).oninput = () => { clearTimeout(tm); tm = setTimeout(save, 600); }; $('#nT', el).onkeydown = e => { if (e.key === 'Enter' && e.target.value.trim()) { nt.todos.push({ t: e.target.value.trim(), done: false }); e.target.value = ''; save(); paintN(); } }; };
  nt.show = async () => { const r = await fetch('/api/notes').then(r => r.json()); $('#nN', nt.el).value = r.notes || ''; nt.todos = r.todos || []; paintN(); };
  const save = () => api('PUT', '/notes', { notes: $('#nN', nt.el).value, todos: nt.todos });
  function paintN() { $('#nL', nt.el).innerHTML = nt.todos.map((t, i) => `<label style="display:flex;gap:8px;align-items:center;color:var(--ink);font-size:14px"><input type="checkbox" style="width:auto" data-i="${i}" ${t.done ? 'checked' : ''}><span style="${t.done ? 'text-decoration:line-through;color:var(--mu)' : ''}">${esc(t.t)}</span><button class="ghost sm" data-d="${i}" style="margin-left:auto">✕</button></label>`).join('') || '<span class="mu">Nothing yet.</span>';
    $$('[data-i]', nt.el).forEach(c => c.onchange = () => { nt.todos[c.dataset.i].done = c.checked; save(); paintN(); }); $$('[data-d]', nt.el).forEach(c => c.onclick = () => { nt.todos.splice(c.dataset.d, 1); save(); paintN(); }); }

  const fw = { id: 'finova', title: 'Finova Web (the app under test)', label: 'Finova', icon: '₹', color: '#0f766e', w: 'mobile' };
  A.register(fw);
  fw.mount = el => { el.innerHTML = '<div style="width:100%;display:flex;flex-direction:column"><div class="row" style="padding:8px 14px;background:#fff;border-bottom:1px solid var(--line)"><b>Finova Web · staging</b><span class="mu">This is the application you test.</span><span class="grow"></span><button class="sec sm" data-w="mobile">📱 375px</button><button class="sec sm" data-w="tablet">768px</button><button class="sec sm" data-w="full">🖥 Full</button><button class="sec sm" id="fOut">New tab ↗</button><button class="sec sm" id="fAdm">Admin ↗</button><button class="sec sm" id="fSw">Swagger ↗</button><button class="sec sm" id="fRl">Reload</button></div><div style="flex:1;display:grid;place-items:start center;overflow:auto;background:#cbd5e1;padding:10px"><iframe id="fF" src="/finova/" style="border:0;background:#fff;height:100%;min-height:600px;box-shadow:0 8px 30px #0003;border-radius:8px"></iframe></div></div>';
    const set = w => { fw.w = w; $('#fF', el).style.width = { mobile: '375px', tablet: '768px', full: '100%' }[w]; }; set('mobile');
    $$('[data-w]', el).forEach(b => b.onclick = () => set(b.dataset.w)); $('#fOut', el).onclick = () => window.open('/finova/'); $('#fAdm', el).onclick = () => window.open('/finova/admin.html'); $('#fSw', el).onclick = () => window.open('/finova-api/swagger'); $('#fRl', el).onclick = () => { $('#fF', el).src = '/finova/'; }; };
  fw.onEvent = ev => { if (ev.type === 'build' && A.cur === 'finova') { toast('New build deployed', 'Reload Finova Web to get build #' + ev.n); } };

  // ---------------- Coach
  const co = { id: 'coach', title: 'Coach', icon: 'C', color: '#2563eb' };
  A.register(co);
  co.mount = el => { el.innerHTML = '<div class="content" id="coB" style="max-width:980px"></div>'; };
  co.show = () => paintC();
  async function paintC() {
    const [p, ai] = await Promise.all([fetch('/api/coach/progress').then(r => r.json()), fetch('/api/ai').then(r => r.json())]); const g = p.progress, el = $('#coB', co.el);
    el.innerHTML = `<div class="row"><h2 style="margin:0">Coach</h2><span class="mu">Outside the company. Only you see this.</span><span class="grow"></span><button class="sec" onclick="A.open('chat')">← Back to work</button></div>
    <div class="card" style="margin-top:10px"><div class="metric"><b>${g.bugsReported}</b><span>Bugs raised</span></div><div class="metric"><b>${g.validFound}</b><span>Valid defects found</span></div><div class="metric"><b>${g.rejected}</b><span>Rejected</span></div><div class="metric"><b>${g.avgQuality}</b><span>Avg bug quality /100</span></div><div class="metric"><b>${g.testCases}</b><span>Test cases</span></div><div class="metric"><b>${g.eodDays}</b><span>EOD mails</span></div><div class="metric"><b>${g.missedActive + g.missedSlipped}</b><span>Defects still hidden</span></div>
      <table><tr><th>Severity</th><th>Found</th><th>Existing (builds seen so far)</th></tr>${Object.entries(g.bySeverity).map(([k, v]) => `<tr><td><span class="tag sev-${k}">${k}</span></td><td>${v.found}</td><td>${v.total}</td></tr>`).join('')}</table></div>
    <div class="grid2" style="margin-top:12px"><div class="card"><h3 style="margin-top:0">Tools</h3><div class="row" style="flex-wrap:wrap"><button id="cF">/feedback</button><button class="sec" id="cH">/hint</button><button class="sec" id="cI">/interview</button><a href="/api/coach/export"><button class="sec">/export portfolio</button></a><button class="sec" id="cV">/reveal bugs</button><button class="danger" id="cR">/reset</button></div><div id="cOut" class="mailbody" style="margin-top:10px"></div></div>
    <div class="card"><h3 style="margin-top:0">Settings</h3><label>Difficulty</label><select id="sD">${['easy', 'realistic', 'hard'].map(d => `<option ${A.settings.difficulty === d ? 'selected' : ''}>${d}</option>`).join('')}</select><label>Bot mode</label><select id="sB">${['mixed', 'live', 'scripted'].map(d => `<option ${A.settings.botMode === d ? 'selected' : ''}>${d}</option>`).join('')}</select><label><input type="checkbox" id="sS" style="width:auto" ${A.settings.sound ? 'checked' : ''}> Notification sounds</label>
      <div class="mu" style="margin-top:8px">Live AI: ${ai.hasKey ? '<b style="color:var(--grn)">connected</b> · ' + ai.calls + ' calls · est. $' + ai.approxUSD : 'not connected (scripted replies). Add ANTHROPIC_API_KEY to the .env file and restart.'}${ai.lastError ? '<br>Last AI error: ' + esc(ai.lastError) : ''}</div></div></div>`;
    const out = $('#cOut', el);
    $('#cF', el).onclick = async () => { out.textContent = 'Reviewing your work…'; out.textContent = (await api('POST', '/coach/feedback')).text; };
    $('#cH', el).onclick = async () => { out.textContent = (await api('POST', '/coach/hint')).text; };
    $('#cV', el).onclick = async () => { if (!confirm('This reveals every hidden defect. Continue?')) return; const r = await api('POST', '/coach/reveal'); out.innerHTML = `<table><tr><th>ID</th><th>Defect</th><th>Sev</th><th>Builds</th><th>You</th></tr>${r.bugs.map(b => `<tr><td>${b.id}</td><td>${esc(b.title)}<br><small class="mu">${esc(b.steps)}</small></td><td>${b.severity}</td><td>from #${b.introducedInBuild}${b.fixedInBuild ? ', fixed #' + b.fixedInBuild : ', not fixed'}${b.reintroducedInBuild ? ', back in #' + b.reintroducedInBuild : ''}</td><td>${b.foundByYou ? '✔' : '✘'}</td></tr>`).join('')}</table>`; };
    $('#cR', el).onclick = async () => { if (confirm('Reset the whole company to Day 1? All your work is deleted.')) { await api('POST', '/reset'); } };
    $('#cI', el).onclick = async () => { const r = await fetch('/api/coach/interview').then(r => r.json()); out.innerHTML = r.questions.map((q, i) => `<div class="cm"><b>Q${i + 1}.</b> ${esc(q.q)}<textarea data-q="${i}" placeholder="Answer as you would in an interview (situation, what you did, result)"></textarea><button class="sm" data-a="${i}">Rate my answer</button><div class="mailbody" id="ia${i}"></div></div>`).join('');
      $$('[data-a]', out).forEach(b => b.onclick = async () => { const i = b.dataset.a, ans = $('[data-q="' + i + '"]', out).value; if (ans.trim().length < 10) return; $('#ia' + i, out).textContent = 'Rating…'; $('#ia' + i, out).textContent = (await api('POST', '/coach/interview', { q: r.questions[i].q, answer: ans })).text; }); };
    $('#sD', el).onchange = async e => { A.settings.difficulty = e.target.value; await api('POST', '/settings', { difficulty: e.target.value }); };
    $('#sB', el).onchange = async e => { A.settings.botMode = e.target.value; await api('POST', '/settings', { botMode: e.target.value }); };
    $('#sS', el).onchange = async e => { A.settings.sound = e.target.checked; await api('POST', '/settings', { sound: e.target.checked }); };
  }
})();
