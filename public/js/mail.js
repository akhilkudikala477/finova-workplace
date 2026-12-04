// MailBox - Gmail-like mail, and Calendar
(function () {
  const app = { id: 'mail', title: 'MailBox (Gmail)', label: 'Mail', icon: '✉', color: '#dc2626', folder: 'inbox', mails: [], sel: null };
  A.register(app);
  const sender = m => m.fromName || person(m.from).name;
  app.mount = el => { el.innerHTML = `<div class="pane"><div class="side" style="width:340px"><div style="padding:10px"><button id="mCompose" style="width:100%">✎ Compose</button></div>
    <div class="tabs" style="padding:0 10px"><div data-f="inbox" class="on">Inbox</div><div data-f="sent">Sent</div></div><div id="mList"></div></div><div class="content" id="mRead"><p class="mu">Select a mail to read.</p></div></div>`;
    $('#mCompose', el).onclick = () => compose(); $$('.tabs div', el).forEach(t => t.onclick = () => { app.folder = t.dataset.f; $$('.tabs div', el).forEach(x => x.classList.toggle('on', x === t)); app.sel = null; list(); $('#mRead', el).innerHTML = '<p class="mu">Select a mail to read.</p>'; }); load(); };
  app.show = () => load();
  async function load() { app.mails = (await fetch('/api/mails').then(r => r.json())).mails; list(); }
  function list() {
    const items = app.mails.filter(m => m.folder === app.folder); const el = $('#mList', app.el);
    el.innerHTML = items.map(m => `<div class="li ${m.read ? '' : 'unread'} ${app.sel === m.id ? 'on' : ''}" data-id="${m.id}"><b>${esc(app.folder === 'sent' ? 'To: ' + m.to.map(x => person(x).name).join(', ') : sender(m))}</b><div>${m.read ? '' : '● '}${esc(m.subject)}</div><small>${esc(simTxt(m.sim))}</small></div>`).join('') || '<p class="mu" style="padding:14px">Empty</p>';
    $$('.li', el).forEach(d => d.onclick = () => open(Number(d.dataset.id)));
  }
  function open(id) {
    const m = app.mails.find(x => x.id === id); app.sel = id; if (!m.read) { m.read = true; api('POST', '/mails/' + id + '/read'); } list();
    $('#mRead', app.el).innerHTML = `<div class="card"><h3 style="margin:0 0 6px">${esc(m.subject)}</h3><div class="row">${m.external ? '<span class="tag" style="background:#fee2e2">External</span>' : avatar(m.from, false, false)}<div><b>${esc(sender(m))}</b><div class="mu" style="font-size:12px">to ${m.to.map(x => esc(person(x).name)).join(', ')}${m.cc && m.cc.length ? ' · cc ' + m.cc.map(x => esc(person(x).name)).join(', ') : ''} · ${esc(simTxt(m.sim))}</div></div></div><hr style="border:0;border-top:1px solid var(--line);margin:12px 0"><div class="mailbody">${esc(m.body)}</div>
      ${(m.attach || []).map(a => `<div><a href="${esc(a.url)}" target="_blank">📎 ${esc(a.name)}</a></div>`).join('')}<div class="sp8"></div>${m.folder === 'inbox' ? '<button id="mReply">Reply</button> <button class="sec" id="mFwd">Reply all</button>' : ''}</div>`;
    const rb = $('#mReply', app.el); if (rb) { rb.onclick = () => compose({ to: [m.from], subject: 'Re: ' + m.subject.replace(/^re:\s*/i, ''), body: '\n\n--- ' + sender(m) + ' wrote ---\n' + m.body.split('\n').map(l => '> ' + l).join('\n') }); $('#mFwd', app.el).onclick = () => compose({ to: [m.from], cc: m.to.filter(x => x !== 'akhil'), subject: 'Re: ' + m.subject.replace(/^re:\s*/i, ''), body: '' }); }
  }
  async function compose(pre) {
    pre = pre || {}; let attach = [];
    const opts = A.users.filter(u => !u.me).map(u => `<option value="${u.id}">${esc(u.name)} (${esc(u.role)})</option>`).join('');
    const m = modal(`<h3>New mail</h3><div class="grid2"><div><label>To</label><select id="cTo" multiple size="5">${opts}</select></div><div><label>Cc</label><select id="cCc" multiple size="5">${opts}</select></div></div>
      <label>Subject</label><input id="cSub"><label>Message</label><textarea id="cBody" style="min-height:200px"></textarea>
      <div class="row" style="margin-top:6px"><input type="file" id="cFile" style="width:auto"><button class="sec sm" id="cEod">Insert EOD template</button><span class="grow"></span><button class="sec" id="cX">Cancel</button><button id="cSend">Send</button></div><div id="cAt" class="mu"></div><div id="cErr" style="color:var(--red)"></div>`);
    $$('#cTo option', m).forEach(o => o.selected = (pre.to || []).includes(o.value)); $$('#cCc option', m).forEach(o => o.selected = (pre.cc || []).includes(o.value));
    $('#cSub', m).value = pre.subject || ''; $('#cBody', m).value = pre.body || '';
    $('#cX', m).onclick = () => m.remove();
    $('#cEod', m).onclick = () => { $('#cSub', m).value = 'EOD Status - Day ' + A.clock.day; $('#cBody', m).value = 'Hi Meera,\n\nDone:\n- \n\nIn progress:\n- \n\nBlockers / risks:\n- \n\nPlan for tomorrow:\n- \n\nRegards,\nAkhil'; $$('#cTo option', m).forEach(o => o.selected = o.value === 'meera'); };
    $('#cFile', m).onchange = async e => { const f = e.target.files[0]; if (!f) return; const r = await fileToUpload(f); if (r.ok) { attach.push({ name: r.name, url: r.url }); $('#cAt', m).textContent = 'Attached: ' + attach.map(a => a.name).join(', '); } };
    $('#cSend', m).onclick = async () => {
      const to = $$('#cTo option', m).filter(o => o.selected).map(o => o.value), cc = $$('#cCc option', m).filter(o => o.selected).map(o => o.value);
      const r = await api('POST', '/mails', { to, cc, subject: $('#cSub', m).value, body: $('#cBody', m).value, attach }); if (r.ok) { m.remove(); toast('Mail sent', 'Replies arrive after a short delay.'); app.folder = 'sent'; $$('.tabs div', app.el).forEach(x => x.classList.toggle('on', x.dataset.f === 'sent')); load(); } else $('#cErr', m).textContent = r.error; };
  }
  app.onEvent = ev => { if (ev.type === 'mail') { app.mails.unshift(ev.mail); if (A.cur === 'mail') list(); if (ev.mail.folder === 'inbox' && A.cur !== 'mail') toast('New mail · ' + sender(ev.mail), ev.mail.subject, { app: 'mail' }); } };

  // ---------------- Calendar
  const cal = { id: 'calendar', title: 'Calendar', label: 'Calendar', icon: '▦', color: '#2563eb', day: 1, events: [] };
  A.register(cal);
  cal.mount = el => { setTimeout(() => { const b = $('#calNew', el); if (b) b.onclick = () => schedForm(); }, 0); el.innerHTML = '<div class="content"><div class="row"><h3 style="margin:0">Calendar</h3><span class="grow"></span><span class="mu">Meetings appear here with a Join button when they start.</span><button id="calNew">＋ Schedule meeting</button></div><div class="tabs" id="calTabs" style="margin-top:10px"></div><div id="calList"></div></div>'; };
  cal.show = () => { cal.day = A.clock.day; calLoad(); };
  async function calLoad() { const r = await fetch('/api/calendar').then(r => r.json()); cal.events = r.events; calPaint(); }
  function calPaint() {
    const days = [...new Set(cal.events.map(e => e.day))].sort((a, b) => a - b);
    $('#calTabs', cal.el).innerHTML = days.map(d => `<div data-d="${d}" class="${d === cal.day ? 'on' : ''}">Day ${d}${d === A.clock.day ? ' ●' : ''}</div>`).join('');
    $$('#calTabs div', cal.el).forEach(t => t.onclick = () => { cal.day = Number(t.dataset.d); calPaint(); });
    const ev = cal.events.filter(e => e.day === cal.day).sort((a, b) => a.min - b.min);
    $('#calList', cal.el).innerHTML = ev.map(e => `<div class="card" style="margin-bottom:10px;border-left:4px solid ${e.status === 'live' ? '#16a34a' : e.status === 'missed' ? '#dc2626' : e.status === 'attended' ? '#64748b' : '#2563eb'}"><div class="row"><b>${fmtMin(e.min)} – ${fmtMin(e.min + e.dur)}</b><span class="tag">${esc(e.title)}</span><span class="tag" style="background:${e.status === 'live' ? '#dcfce7' : e.status === 'missed' ? '#fee2e2' : '#e2e8f0'}">${e.status}</span><span class="grow"></span>
      ${e.status === 'live' || (e.status === 'upcoming' && e.day === A.clock.day && Math.abs(A.clock.minute - e.min) < 10) ? `<button data-join="${e.id}">Join</button>` : ''}${e.status === 'missed' ? `<button class="sec sm" data-join="${e.id}">Join late</button>` : ''}</div>
      ${e.user ? userExtra(e) : `<div class="mu" style="margin-top:4px">With: ${e.with.map(w => esc(person(w).name)).join(', ')}</div>`}
      ${!e.user && (e.status === 'upcoming' || e.status === 'live') ? `<div class="row" style="margin-top:6px"><button class="sec sm" data-rsvp="${e.id}" data-s="yes">${e.rsvp === 'yes' ? '✔ ' : ''}Accept</button><button class="sec sm" data-rsvp="${e.id}" data-s="no">${e.rsvp === 'no' ? '✔ ' : ''}Decline</button></div>` : ''}</div>`).join('') || '<p class="mu">No meetings.</p>';
    $$('[data-join]', cal.el).forEach(b => b.onclick = async () => { const r = await api('POST', '/meeting/start', { eventId: b.dataset.join }); if (!r.ok) toast('Cannot join', r.error); });
    $$('[data-cancel]', cal.el).forEach(b => b.onclick = async () => { if (await askOk('Cancel this meeting? Invitees will be told.')) { await api('POST', '/calendar/cancel', { id: b.dataset.cancel }); calLoad(); } });
    $$('[data-rsvp]', cal.el).forEach(b => b.onclick = async () => { await api('POST', '/rsvp', { id: b.dataset.rsvp, status: b.dataset.s }); calLoad(); });
  }
  const first = id => person(id).name.split(' ')[0].replace('"', '');
  function userExtra(e) {
    const chips = e.with.map(w => { const r = e.rsvps && e.rsvps[w]; const bg = r ? (r.st === 'yes' ? '#dcfce7' : r.st === 'no' ? '#fee2e2' : '#fef9c3') : '#e2e8f0'; return `<span class="tag" style="background:${bg}">${esc(first(w))} ${r ? (r.st === 'yes' ? '✔' : r.st === 'no' ? '✖' : '?') : '…'}</span>`; }).join(' ');
    const why = e.with.filter(w => e.rsvps && e.rsvps[w] && e.rsvps[w].st !== 'yes').map(w => `<div class="mu" style="font-size:12px">${esc(first(w))}: ${esc(e.rsvps[w].text)}</div>`).join('');
    const ag = (e.agenda && e.agenda.length) ? `<ol style="margin:6px 0 0 18px;padding:0">${e.agenda.map(a => `<li>${esc(a)}</li>`).join('')}</ol>` : '<div class="mu" style="font-size:12px">No agenda.</div>';
    return `<div style="margin-top:6px">${chips}</div>${why}${ag}${e.status === 'upcoming' ? `<div class="row" style="margin-top:6px"><button class="ghost sm" data-cancel="${e.id}">Cancel meeting</button></div>` : ''}`;
  }
  async function schedForm() {
    const d = await fetch('/api/meeting-types').then(r => r.json()); const now = Math.floor(A.clock.minute);
    const tm = []; for (let m = Math.max(9 * 60 + 20, Math.ceil((now + 3) / 5) * 5); m <= 18 * 60; m += 5) tm.push(m);
    const m = modal(`<h3 style="margin-top:0">Schedule a meeting</h3>
      <label>Type of meeting</label><select id="smT">${d.types.map(t => `<option value="${t.id}">${esc(t.label)} (${t.dur} min)</option>`).join('')}</select><div class="mu" id="smTip" style="font-size:12px;margin-top:3px"></div>
      <label>Title</label><input id="smN" maxlength="80">
      <div class="grid2"><div><label>Day</label><select id="smD">${[0, 1, 2, 3, 4].map(i => `<option value="${A.clock.day + i}">Day ${A.clock.day + i}${i === 0 ? ' (today)' : ''}</option>`).join('')}</select></div>
      <div><label>Start time</label><select id="smM">${tm.map(x => `<option value="${x}">${fmtMin(x)}</option>`).join('')}</select></div></div>
      <label>Duration (minutes)</label><input id="smU" type="number" min="10" max="180" step="5">
      <label>Invite teammates</label><div id="smP" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:4px">${d.people.map(p => `<label style="display:flex;gap:6px;align-items:center;margin:0;color:var(--ink);font-weight:400"><input type="checkbox" style="width:auto" value="${p.id}"> ${esc(p.name)} <span class="mu" style="font-size:11px">${esc(p.role)}</span></label>`).join('')}</div>
      <label>Agenda (one item per line)</label><textarea id="smA" style="min-height:96px"></textarea>
      <div class="row" style="margin-top:10px"><span class="mu" id="smE" style="color:var(--red)"></span><span class="grow"></span><button class="sec" id="smX">Cancel</button><button id="smOK">Send invites</button></div>`, true);
    const fill = () => { const t = d.types.find(x => x.id === $('#smT', m).value); $('#smTip', m).textContent = t.tip; $('#smN', m).value = t.id === 'custom' ? '' : t.label; $('#smU', m).value = t.dur; $('#smA', m).value = t.agenda.join('\n'); $$('#smP input', m).forEach(c => c.checked = t.with.includes(c.value)); };
    $('#smT', m).onchange = fill; fill();
    $('#smX', m).onclick = () => m.remove();
    $('#smOK', m).onclick = async () => {
      const r = await api('POST', '/calendar/schedule', { type: $('#smT', m).value, title: $('#smN', m).value, day: Number($('#smD', m).value), min: Number($('#smM', m).value), dur: Number($('#smU', m).value), with: $$('#smP input:checked', m).map(c => c.value), agenda: $('#smA', m).value });
      if (!r.ok) { $('#smE', m).textContent = r.error; return; }
      m.remove(); toast('Invitations sent', 'Replies will arrive shortly. Check Calendar.'); cal.day = r.meeting.day; calLoad();
    };
  }
  cal.onEvent = ev => { if (ev.type === 'calendar' && A.cur === 'calendar') calLoad(); if (ev.type === 'toast' && /Meeting starting/.test(ev.title)) { A.bump('calendar'); if (A.cur === 'calendar') calLoad(); } if (ev.type === 'meetEnd') setTimeout(() => A.cur === 'calendar' && calLoad(), 800); };
})();
