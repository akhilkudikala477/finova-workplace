// ChatHub - Slack-like chat
const HUDDLE = { 'finova-dev': ['priya', 'rahul', 'ananya', 'sri'], 'finova-qa': ['meera', 'ravi'], standup: ['vikram', 'meera', 'ravi'], releases: ['sri', 'priya'], general: ['vikram', 'pooja'] };
(function () {
  const app = { id: 'chat', title: 'ChatHub (Slack)', label: 'Chat', icon: '#', color: '#7c3aed', cur: 'finova-dev', msgs: [], summary: {}, seen: {}, thread: null, typing: {} };
  A.register(app);
  const chName = ch => ch.startsWith('dm:') ? person(ch.slice(3)).name : '#' + ch;
  app.mount = el => {
    el.innerHTML = `<div class="chat" style="display:flex;width:100%">
      <div class="csb"><div style="padding:14px;color:#fff;font-weight:800;font-size:16px">Finova Technologies</div><div id="chList"></div></div>
      <div class="cmain"><div class="chead" id="chHead"></div><div class="msgs" id="chMsgs"></div><div class="typing" id="chTyp"></div>
        <div class="comp"><div class="mlist hide" id="chMl"></div><div class="row"><textarea id="chIn" placeholder="Message… use @name to mention. Enter to send, Shift+Enter for a new line"></textarea><button id="chSend">Send</button></div></div></div>
      <div class="thread hide" id="chThread"></div></div>`;
    $('#chSend', el).onclick = () => send(); const ta = $('#chIn', el);
    ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };
    ta.oninput = () => { const m = /@([a-z.]*)$/i.exec(ta.value); const box = $('#chMl', el); if (!m) return box.classList.add('hide'); const q = m[1].toLowerCase(); const list = A.users.filter(u => !u.me && (u.handle.includes(q) || u.name.toLowerCase().includes(q))).slice(0, 6);
      box.innerHTML = list.map(u => `<div data-h="${u.handle}">${avatar(u.id, true)} ${esc(u.name)} <span class="mu">${esc(u.role)}</span></div>`).join(''); box.classList.toggle('hide', !list.length);
      $$('div', box).forEach(d => d.onclick = () => { ta.value = ta.value.replace(/@[a-z.]*$/i, '@' + d.dataset.h + ' '); box.classList.add('hide'); ta.focus(); }); };
    refreshSummary();
  };
  app.show = async o => { if (o && o.ch) app.cur = o.ch; await select(app.cur); $('#chIn', app.el).focus(); };
  async function refreshSummary() { app.summary = await fetch('/api/channels/summary').then(r => r.json()); paintList(); }
  function unread(ch) { const s = app.summary[ch]; if (!s || !s.last) return 0; return Math.max(0, (s.count || 0) - (app.seen[ch] == null ? (ch.startsWith('dm:') || ch === 'general' ? 0 : s.count) : app.seen[ch])); }
  function paintList() {
    const el = $('#chList', app.el); if (!el) return;
    const chs = A.channels.map(c => ['#' + c.name, c.id]), dms = A.users.filter(u => !u.me).map(u => [u.name, 'dm:' + u.id]);
    const row = ([label, id]) => { const n = id === app.cur ? 0 : unread(id); const dm = id.startsWith('dm:'); return `<div class="ci ${id === app.cur ? 'on' : ''} ${n ? 'un' : ''}" data-ch="${id}">${dm ? avatar(id.slice(3), true, true) : '<span>#</span>'}<span>${esc(dm ? label : label.slice(1))}</span>${dm ? '<button class="callmini" data-call="' + id.slice(3) + '" title="Call">📞</button>' : ''}${n ? '<i class="n" style="font-style:normal">' + n + '</i>' : ''}</div>`; };
    el.innerHTML = '<h4>Channels</h4>' + chs.map(row).join('') + '<h4>Direct messages</h4>' + dms.map(row).join('');
    $$('.ci', el).forEach(d => d.onclick = () => select(d.dataset.ch)); $$('.callmini', el).forEach(b => b.onclick = e => { e.stopPropagation(); A.call([b.dataset.call]); });
    const total = Object.keys(app.summary).reduce((a, ch) => a + (ch === app.cur ? 0 : unread(ch)), 0); A.badge.chat = A.cur === 'chat' ? 0 : total; A.paintDock();
  }
  async function select(ch) {
    app.cur = ch; app.thread = null; $('#chThread', app.el).classList.add('hide');
    const r = await fetch('/api/messages?ch=' + encodeURIComponent(ch)).then(r => r.json()); app.msgs = r.messages;
    app.seen[ch] = (app.summary[ch] && app.summary[ch].count) || app.msgs.length; render(); paintList();
    const topic = ch.startsWith('dm:') ? person(ch.slice(3)).role : (A.channels.find(c => c.id === ch) || {}).topic;
    const dm = ch.startsWith('dm:'), huddle = HUDDLE[ch] || [];
    $('#chHead', app.el).innerHTML = `<b>${esc(chName(ch))}</b><small>${esc(topic || '')}</small><span class="grow"></span>${dm ? '<button class="sec sm" id="chCall" title="Voice call">📞 Call</button>' : huddle.length ? '<button class="sec sm" id="chCall" title="Start a huddle with the people in this channel">📞 Huddle</button>' : ''}`;
    const cb = $('#chCall', app.el); if (cb) cb.onclick = () => A.call(dm ? [ch.slice(3)] : huddle);
  }
  function msgHtml(m, inThread) {
    const p = person(m.from), mine = m.from === 'akhil';
    const rx = Object.entries(m.reactions || {}).map(([e, w]) => `<span class="${w.includes('akhil') ? 'me' : ''}" data-r="${esc(e)}" data-id="${m.id}">${e} ${w.length}</span>`).join('');
    const replies = inThread ? 0 : app.msgs.filter(x => x.parent === m.id).length;
    const poll = m.poll ? `<div class="poll"><b>${esc(m.poll.q)}</b>${m.poll.options.map((o, i) => `<div data-poll="${m.id}" data-o="${i}"><span>${o.votes.includes('akhil') ? '✔ ' : ''}${esc(o.t)}</span><span>${o.votes.length}</span></div>`).join('')}</div>` : '';
    return `<div class="msg" data-id="${m.id}">${avatar(m.from, false, false)}<div class="b"><span class="nm" style="color:${p.color}">${esc(p.name)}</span><span class="tm">${esc(simTxt(m.sim))}</span>
      <div class="tx">${mentions(m.text)}</div>${poll}${m.attach ? `<div><a href="${esc(m.attach.url)}" target="_blank">📎 ${esc(m.attach.name)}</a></div>` : ''}${rx ? '<div class="rx">' + rx + '</div>' : ''}
      ${replies ? `<div><button class="ghost sm" data-th="${m.id}">${replies} repl${replies > 1 ? 'ies' : 'y'}</button></div>` : ''}</div>
      <div class="mtools"><button data-react="👍" data-id="${m.id}">👍</button><button data-react="✅" data-id="${m.id}">✅</button><button data-react="😄" data-id="${m.id}">😄</button>${inThread ? '' : `<button data-th="${m.id}">Reply</button>`}</div></div>`;
  }
  function render() {
    const box = $('#chMsgs', app.el); const near = box.scrollHeight - box.scrollTop - box.clientHeight < 80 || !box.dataset.init; box.dataset.init = 1;
    const top = app.msgs.filter(m => !m.parent); box.innerHTML = top.length ? top.map(m => msgHtml(m)).join('') : '<p class="mu" style="padding:20px">No messages yet. Say hi 👋</p>';
    wire(box); if (near) box.scrollTop = box.scrollHeight; if (app.thread) renderThread();
  }
  function wire(root) {
    $$('[data-react]', root).forEach(b => b.onclick = () => api('POST', '/react', { id: b.dataset.id, emoji: b.dataset.react }));
    $$('[data-r]', root).forEach(b => b.onclick = () => api('POST', '/react', { id: b.dataset.id, emoji: b.dataset.r }));
    $$('[data-th]', root).forEach(b => b.onclick = () => { app.thread = Number(b.dataset.th); renderThread(); });
    $$('[data-poll]', root).forEach(b => b.onclick = () => api('POST', '/poll', { id: b.dataset.poll, option: b.dataset.o }));
  }
  function renderThread() {
    const t = $('#chThread', app.el), root = app.msgs.find(m => m.id === app.thread); if (!root) return t.classList.add('hide'); t.classList.remove('hide');
    const rep = app.msgs.filter(m => m.parent === root.id);
    t.innerHTML = `<div class="chead"><b>Thread</b> <button class="ghost sm" id="thX" style="float:right">✕</button></div><div class="msgs">${msgHtml(root, true)}${rep.map(m => msgHtml(m, true)).join('')}</div><div class="comp"><div class="row"><input id="thIn" placeholder="Reply…"><button id="thSend">Send</button></div></div>`;
    $('#thX', t).onclick = () => { app.thread = null; t.classList.add('hide'); }; wire(t);
    const go = () => { const v = $('#thIn', t).value.trim(); if (!v) return; $('#thIn', t).value = ''; api('POST', '/messages', { ch: app.cur, text: v, parent: root.id }); };
    $('#thSend', t).onclick = go; $('#thIn', t).onkeydown = e => { if (e.key === 'Enter') go(); };
  }
  async function send() {
    const ta = $('#chIn', app.el), v = ta.value.trim(); if (!v) return; ta.value = ''; $('#chMl', app.el).classList.add('hide');
    const r = await api('POST', '/messages', { ch: app.cur, text: v }); if (r.ok === false) toast('Could not send', r.error);
  }
  app.onEvent = ev => {
    if (ev.type === 'msg') {
      const m = ev.msg; app.summary[m.ch] = app.summary[m.ch] || { count: 0 }; app.summary[m.ch].count++; app.summary[m.ch].last = m;
      if (m.ch === app.cur) { app.msgs.push(m); app.seen[m.ch] = app.summary[m.ch].count; if (A.cur === 'chat') render(); else { render(); } }
      if (m.from !== 'akhil' && (m.ch !== app.cur || A.cur !== 'chat')) { if (m.ch.startsWith('dm:') || new RegExp('@' + A.me.handle, 'i').test(m.text)) toast(person(m.from).name + (m.ch.startsWith('dm:') ? '' : ' in #' + m.ch), m.text.slice(0, 90), { app: 'chat', ch: m.ch }); }
      if (m.ch === app.cur) { delete app.typing[m.from]; paintTyping(); } paintList();
    }
    if (ev.type === 'reaction') { const m = app.msgs.find(x => x.id === ev.id); if (m) { m.reactions = ev.reactions; render(); } }
    if (ev.type === 'poll') { const m = app.msgs.find(x => x.id === ev.id); if (m) { m.poll = ev.poll; render(); } }
    if (ev.type === 'typing' && ev.ch === app.cur) { app.typing[ev.who] = Date.now(); paintTyping(); setTimeout(paintTyping, 4200); }
    if (ev.type === 'clock' && ev.presence) paintList();
  };
  function paintTyping() { const now = Date.now(); const w = Object.keys(app.typing).filter(k => now - app.typing[k] < 4000); const el = $('#chTyp', app.el); if (el) el.textContent = w.length ? w.map(x => person(x).name.split(' ')[0]).join(', ') + ' is typing…' : ''; }
})();
