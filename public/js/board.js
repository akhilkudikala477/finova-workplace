// TrackBoard (Jira-like) and TestVault (test case management)
(function () {
  const STAT = ['To Do', 'In Progress', 'In QA', 'Done'], SEV = ['Critical', 'High', 'Medium', 'Low'], STORIES = ['PROJ-101', 'PROJ-102', 'PROJ-103', 'PROJ-104'];
  const app = { id: 'board', title: 'TrackBoard (Jira)', label: 'Board', icon: 'J', color: '#2563eb', tab: 'board', filter: 'all', issues: [] };
  A.register(app);
  const sevTag = s => s ? `<span class="tag sev-${s}">${s}</span>` : '';
  app.mount = el => { el.innerHTML = `<div class="content"><div class="row"><h3 style="margin:0">Finova · Sprint 1 <span class="mu" style="font-weight:400;font-size:13px">19 Nov – 2 Dec · launch 15 Dec</span></h3><span class="grow"></span><button id="bNew">+ Create</button></div>
    <div class="tabs" style="margin-top:10px" id="bTabs"><div data-t="board" class="on">Board</div><div data-t="backlog">Backlog</div><div data-t="bugs">My bugs</div><div data-t="dash">Dashboard</div></div>
    <div class="row" id="bFil" style="margin-bottom:10px"></div><div id="bBody"></div></div>`;
    $$('#bTabs div', el).forEach(t => t.onclick = () => { app.tab = t.dataset.t; $$('#bTabs div', el).forEach(x => x.classList.toggle('on', x === t)); paint(); });
    $('#bNew', el).onclick = () => create(); };
  app.show = async o => { await load(); if (o && o.issue) openIssue(o.issue); };
  async function load() { const r = await fetch('/api/issues').then(r => r.json()); app.issues = r.issues; paint(); }
  function card(i) { return `<div class="ic" data-i="${i.id}"><div class="row"><span class="tag ${i.type}">${i.type}</span><b>${i.id}</b><span class="grow"></span>${i.type === 'bug' ? sevTag(i.severity) : `<span class="tag">${i.points || '-'} SP</span>`}</div><div style="margin:4px 0">${esc(i.title)}</div><div class="row">${i.assignee ? avatar(i.assignee, true) : ''}<small>${i.assignee ? esc(person(i.assignee).name.split(' ')[0]) : 'Unassigned'}</small>${i.resolution ? `<span class="tag" style="margin-left:auto">${esc(i.resolution)}</span>` : ''}</div></div>`; }
  function paint() {
    const body = $('#bBody', app.el); if (!body) return; const fil = $('#bFil', app.el);
    fil.innerHTML = app.tab === 'board' || app.tab === 'backlog' ? ['all', 'mine', 'bug', 'story'].map(f => `<button class="${app.filter === f ? '' : 'sec'} sm" data-f="${f}">${{ all: 'All', mine: 'My issues', bug: 'Bugs', story: 'Stories' }[f]}</button>`).join('') : '';
    $$('[data-f]', fil).forEach(b => b.onclick = () => { app.filter = b.dataset.f; paint(); });
    let list = app.issues.filter(i => app.filter === 'all' || (app.filter === 'mine' && (i.assignee === 'akhil' || i.reporter === 'akhil')) || i.type === app.filter);
    if (app.tab === 'board') body.innerHTML = '<div class="cols">' + STAT.map(s => `<div class="col"><h4>${s} (${list.filter(i => i.status === s).length})</h4>${list.filter(i => i.status === s).map(card).join('')}</div>`).join('') + '</div>';
    else if (app.tab === 'backlog') body.innerHTML = `<div class="card"><table><tr><th>Key</th><th>Type</th><th>Summary</th><th>Priority</th><th>SP</th><th>Assignee</th><th>Status</th></tr>${list.map(i => `<tr data-i="${i.id}" style="cursor:pointer"><td><b>${i.id}</b></td><td><span class="tag ${i.type}">${i.type}</span></td><td>${esc(i.title)}</td><td>${esc(i.priority || '')}</td><td>${i.points || ''}</td><td>${i.assignee ? esc(person(i.assignee).name) : ''}</td><td>${esc(i.status)}${i.resolution ? ' · ' + esc(i.resolution) : ''}</td></tr>`).join('')}</table></div>`;
    else if (app.tab === 'bugs') { const bugs = app.issues.filter(i => i.type === 'bug' && i.reporter === 'akhil'); body.innerHTML = bugs.length ? `<div class="card"><table><tr><th>Key</th><th>Summary</th><th>Severity</th><th>Build</th><th>Assignee</th><th>Status</th><th>Quality</th></tr>${bugs.map(i => `<tr data-i="${i.id}" style="cursor:pointer"><td><b>${i.id}</b></td><td>${esc(i.title)}</td><td>${sevTag(i.severity)}</td><td>#${i.build}</td><td>${i.assignee ? esc(person(i.assignee).name) : ''}</td><td>${esc(i.status)}${i.resolution ? ' · <b>' + esc(i.resolution) + '</b>' : ''}</td><td>${i.quality != null ? i.quality + '/100' : ''}</td></tr>`).join('')}</table></div>` : '<div class="card mu">You have not raised any bugs yet. Test Finova Web or the API, then press <b>+ Create</b> → Bug.</div>'; }
    else dash(body);
    $$('[data-i]', body).forEach(d => d.onclick = () => openIssue(d.dataset.i));
  }
  function dash(body) {
    const bugs = app.issues.filter(i => i.type === 'bug' && i.reporter === 'akhil'), open = bugs.filter(b => b.status !== 'Done'), by = k => SEV.map(s => `<div class="row" style="margin:4px 0"><span style="width:70px">${s}</span><div class="bar grow"><i style="width:${bugs.length ? bugs.filter(b => b[k] === s || (k === 'x' && 0)).length / bugs.length * 100 : 0}%"></i></div><b>${bugs.filter(b => b.severity === s).length}</b></div>`).join('');
    const sp = app.issues.filter(i => i.type !== 'bug'), done = sp.filter(i => i.status === 'Done').reduce((a, i) => a + (i.points || 0), 0), tot = sp.reduce((a, i) => a + (i.points || 0), 0);
    body.innerHTML = `<div class="card"><div class="metric"><b>${bugs.length}</b><span>Bugs raised</span></div><div class="metric"><b>${open.length}</b><span>Open</span></div><div class="metric"><b>${bugs.filter(b => b.status === 'In QA').length}</b><span>Waiting for your retest</span></div><div class="metric"><b>${done}/${tot}</b><span>Story points done</span></div></div>
    <div class="grid2" style="margin-top:12px"><div class="card"><h3>Bugs by severity</h3>${by('severity')}</div><div class="card"><h3>Status</h3>${STAT.map(s => `<div class="row" style="margin:4px 0"><span style="width:90px">${s}</span><div class="bar grow"><i style="width:${app.issues.length ? app.issues.filter(i => i.status === s).length / app.issues.length * 100 : 0}%"></i></div><b>${app.issues.filter(i => i.status === s).length}</b></div>`).join('')}</div></div>`;
  }
  async function openIssue(id) {
    const r = await fetch('/api/issues/' + id).then(r => r.json()); const i = r.issue; if (!i) return;
    const isBug = i.type === 'bug', mine = i.reporter === 'akhil';
    const m = modal(`<div class="row"><span class="tag ${i.type}">${i.type}</span><b>${i.id}</b>${isBug ? sevTag(i.severity) : ''}<span class="grow"></span><button class="ghost" id="iX">✕</button></div><h3>${esc(i.title)}</h3>
      <div class="grid2"><div><label>Status</label><select id="iSt">${STAT.map(s => `<option ${s === i.status ? 'selected' : ''}>${s}</option>`).join('')}</select></div><div><label>Resolution / assignee</label><div style="padding:7px 0">${i.resolution ? '<b>' + esc(i.resolution) + '</b> · ' : ''}${i.assignee ? esc(person(i.assignee).name) : 'Unassigned'} · reporter ${esc(person(i.reporter).name)}</div></div></div>
      ${isBug && mine ? `<div class="grid2"><div><label>Severity</label><select id="iSev">${SEV.map(s => `<option ${s === i.severity ? 'selected' : ''}>${s}</option>`).join('')}</select></div><div><label>Environment / build</label><input id="iEnv" value="${esc(i.env || '')}"></div></div>` : ''}
      ${i.description ? `<label>Description</label><div class="mailbody">${esc(i.description)}</div>` : ''}${i.ac && i.ac.length ? `<label>Acceptance criteria</label><ol>${i.ac.map(a => `<li>${esc(a)}</li>`).join('')}</ol>` : ''}
      ${isBug ? `<label>Steps</label><div class="mailbody">${esc(i.steps)}</div><div class="grid2"><div><label>Expected</label><div class="mailbody">${esc(i.expected)}</div></div><div><label>Actual</label><div class="mailbody">${esc(i.actual)}</div></div></div>${(i.attachments || []).map(a => `<div><a href="${esc(a.url)}" target="_blank">📎 ${esc(a.name)}</a></div>`).join('')}${mine && i.quality != null ? `<div class="mu" style="margin-top:6px">Report quality: <b>${i.quality}/100</b>${i.missing && i.missing.length ? ' · could be improved: ' + esc(i.missing.join(', ')) : ''}</div>` : ''}` : ''}
      <label>Comments</label>${i.comments.map(c => `<div class="cm"><b>${esc(person(c.by).name)}</b> <span class="mu">${esc(simTxt(c.sim))}</span><div class="mailbody">${esc(c.text)}</div></div>`).join('') || '<div class="mu">No comments yet.</div>'}
      <textarea id="iCm" placeholder="Add a comment (evidence, retest result, question)…"></textarea><div class="row" style="margin-top:8px"><button id="iCmB">Comment</button>${isBug && mine ? '<button class="sec" id="iSave">Save changes</button>' : ''}<span class="grow"></span><details><summary class="mu" style="cursor:pointer">History</summary>${i.history.map(h => `<div class="mu" style="font-size:12px">${esc(simTxt(h.at))} · ${esc(h.by)} · ${esc(h.change)}</div>`).join('')}</details></div>`, true);
    $('#iX', m).onclick = () => m.remove();
    $('#iSt', m).onchange = async e => { await api('PATCH', '/issues/' + id, { status: e.target.value }); m.remove(); load(); setTimeout(() => openIssue(id), 400); };
    $('#iCmB', m).onclick = async () => { const t = $('#iCm', m).value.trim(); if (!t) return; await api('POST', '/issues/' + id + '/comment', { text: t }); m.remove(); await load(); openIssue(id); };
    const sv = $('#iSave', m); if (sv) sv.onclick = async () => { await api('PATCH', '/issues/' + id, { severity: $('#iSev', m).value, env: $('#iEnv', m).value }); m.remove(); load(); toast('Saved', id + ' updated'); };
  }
  function create() {
    let att = []; const m = modal(`<h3>Create issue</h3><div class="grid2"><div><label>Type</label><select id="cT"><option value="bug">Bug</option><option value="task">Task</option></select></div><div><label>Linked story</label><select id="cSt">${STORIES.map(s => `<option>${s}</option>`).join('')}</select></div></div>
      <label>Title (be specific: [Area] what fails)</label><input id="cTi" placeholder="e.g. [Transfer] ₹2,00,000 exactly is rejected although it is the allowed maximum">
      <div id="bugF"><div class="grid2"><div><label>Severity</label><select id="cSv">${SEV.map(s => `<option ${s === 'Medium' ? 'selected' : ''}>${s}</option>`).join('')}</select></div><div><label>Priority</label><select id="cPr"><option>P0</option><option selected>P1</option><option>P2</option><option>P3</option></select></div></div>
      <label>Environment / build</label><input id="cEn" value="staging, build ${A.build}, Chrome"><label>Steps to reproduce</label><textarea id="cSp" placeholder="1. ...&#10;2. ...&#10;3. ..."></textarea>
      <div class="grid2"><div><label>Expected result (cite the AC)</label><textarea id="cEx"></textarea></div><div><label>Actual result</label><textarea id="cAc"></textarea></div></div>
      <label>Evidence (screenshot, response, log line). You can also paste the request/response into the Actual result.</label><input type="file" id="cFl"><div id="cAt" class="mu"></div></div>
      <div id="taskF" class="hide"><label>Description</label><textarea id="cDs"></textarea></div><div id="cEr" style="color:var(--red)"></div><div class="row" style="margin-top:8px"><span class="grow"></span><button class="sec" id="cX">Cancel</button><button id="cOk">Create</button></div>`, true);
    $('#cT', m).onchange = e => { $('#bugF', m).classList.toggle('hide', e.target.value !== 'bug'); $('#taskF', m).classList.toggle('hide', e.target.value === 'bug'); };
    $('#cX', m).onclick = () => m.remove();
    $('#cFl', m).onchange = async e => { const f = e.target.files[0]; if (!f) return; const r = await fileToUpload(f); if (r.ok) { att.push({ name: r.name, url: r.url }); $('#cAt', m).textContent = 'Attached: ' + att.map(a => a.name).join(', '); } };
    $('#cOk', m).onclick = async () => { const bug = $('#cT', m).value === 'bug'; const body = bug ? { type: 'bug', title: $('#cTi', m).value, story: $('#cSt', m).value, severity: $('#cSv', m).value, priority: $('#cPr', m).value, env: $('#cEn', m).value, steps: $('#cSp', m).value, expected: $('#cEx', m).value, actual: $('#cAc', m).value, attachments: att } : { type: 'task', title: $('#cTi', m).value, description: $('#cDs', m).value };
      const r = await api('POST', '/issues', body); if (!r.ok) return $('#cEr', m).textContent = r.error; m.remove(); await load(); toast(r.issue.id + ' created', bug ? 'The assigned developer will respond soon.' : 'Task added.'); };
  }
  app.onEvent = ev => { if (ev.type === 'issue' && A.cur === 'board') load(); };

  // ---------------- TestVault
  const tv = { id: 'tests', title: 'TestVault (test cases)', label: 'Tests', icon: 'T', color: '#0d9488', story: 'PROJ-101', tests: [], bugs: [] };
  A.register(tv);
  tv.mount = el => { el.innerHTML = '<div class="content" id="tvB"></div>'; };
  tv.show = async () => { tv.tests = (await fetch('/api/tests').then(r => r.json())).tests; tv.bugs = (await fetch('/api/issues').then(r => r.json())).issues.filter(i => i.type === 'bug' && i.reporter === 'akhil'); paintT(); };
  const TYPES = ['Functional', 'Negative', 'Boundary', 'Security', 'Usability', 'Performance', 'API', 'Regression'];
  function paintT() {
    const el = $('#tvB', tv.el), all = tv.tests, mine = all.filter(t => t.story === tv.story);
    const pass = all.filter(t => t.result === 'Pass').length, fail = all.filter(t => t.result === 'Fail').length;
    el.innerHTML = `<div class="row"><h3 style="margin:0">Test cases</h3><span class="grow"></span><span class="mu">Total ${all.length} · Pass ${pass} · Fail ${fail} · Not run ${all.filter(t => !t.result).length}</span></div>
    <div class="tabs" style="margin-top:10px">${STORIES.map(s => `<div data-s="${s}" class="${s === tv.story ? 'on' : ''}">${s} (${all.filter(t => t.story === s).length})</div>`).join('')}</div>
    <div class="card"><h3 style="margin-top:0">Add test case for ${tv.story}</h3><div class="grid2"><div><label>Title</label><input id="tT" placeholder="Verify … when …"></div><div class="row"><div class="grow"><label>Type</label><select id="tTy">${TYPES.map(t => `<option>${t}</option>`).join('')}</select></div><div class="grow"><label>Priority</label><select id="tP"><option>P0</option><option selected>P1</option><option>P2</option></select></div></div></div>
    <div class="grid2"><div><label>Steps</label><textarea id="tS" placeholder="1. ...&#10;2. ..."></textarea></div><div><label>Expected result (one verifiable outcome)</label><textarea id="tE"></textarea></div></div><div class="row" style="margin-top:6px"><button id="tAdd">Add</button><button class="sec" id="tRev">Request review from Meera</button><span id="tMsg" class="mu"></span></div></div>
    <div class="card" style="margin-top:12px"><table><tr><th>ID</th><th>Title</th><th>Type</th><th>Pri</th><th>Result</th><th>Bug</th><th></th></tr>${mine.map(t => `<tr><td><b>${t.code}</b></td><td>${esc(t.title)}<br><small class="mu">${esc(t.expected)}</small></td><td>${esc(t.type)}</td><td>${esc(t.priority)}</td><td><span class="tag" style="background:${t.result === 'Pass' ? '#dcfce7' : t.result === 'Fail' ? '#fee2e2' : t.result === 'Blocked' ? '#fef9c3' : '#e2e8f0'}">${t.result || 'Not run'}</span>${t.runBuild ? ' <small class="mu">#' + t.runBuild + '</small>' : ''}</td>
      <td><select data-bug="${t.id}" style="width:110px"><option value="">-</option>${tv.bugs.map(b => `<option ${t.bug === b.id ? 'selected' : ''}>${b.id}</option>`).join('')}</select></td><td style="white-space:nowrap"><button class="sec sm" data-r="Pass" data-id="${t.id}">Pass</button> <button class="sec sm" data-r="Fail" data-id="${t.id}">Fail</button> <button class="sec sm" data-r="Blocked" data-id="${t.id}">Blk</button> <button class="ghost sm" data-del="${t.id}">🗑</button></td></tr>`).join('') || '<tr><td colspan="7" class="mu">No test cases for this story yet.</td></tr>'}</table></div>
    <div class="card" style="margin-top:12px"><h3 style="margin-top:0">Traceability</h3><table><tr><th>Story</th><th>Cases</th><th>Executed</th><th>Passed</th><th>Failed</th><th>Types covered</th></tr>${STORIES.map(s => { const x = all.filter(t => t.story === s); return `<tr><td><b>${s}</b></td><td>${x.length}</td><td>${x.filter(t => t.result).length}</td><td>${x.filter(t => t.result === 'Pass').length}</td><td>${x.filter(t => t.result === 'Fail').length}</td><td>${[...new Set(x.map(t => t.type))].join(', ') || '-'}</td></tr>`; }).join('')}</table></div>`;
    $$('.tabs div', el).forEach(t => t.onclick = () => { tv.story = t.dataset.s; paintT(); });
    $('#tAdd', el).onclick = async () => { const r = await api('POST', '/tests', { story: tv.story, title: $('#tT', el).value, type: $('#tTy', el).value, priority: $('#tP', el).value, steps: $('#tS', el).value, expected: $('#tE', el).value }); if (!r.ok) return $('#tMsg', el).textContent = r.error; tv.show(); };
    $('#tRev', el).onclick = async () => { await api('POST', '/tests/review', { story: tv.story }); };
    $$('[data-r]', el).forEach(b => b.onclick = async () => { await api('PATCH', '/tests/' + b.dataset.id, { result: b.dataset.r }); tv.show(); });
    $$('[data-del]', el).forEach(b => b.onclick = async () => { if (confirm('Delete this test case?')) { await api('DELETE', '/tests/' + b.dataset.del); tv.show(); } });
    $$('[data-bug]', el).forEach(s => s.onchange = async () => { await api('PATCH', '/tests/' + s.dataset.bug, { bug: s.value || null }); });
  }
})();
