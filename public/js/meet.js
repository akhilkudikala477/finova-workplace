// Meet - video-meeting style room with tiles, shared slides, live captions, voice in/out
(function () {
  const app = { id: 'meet', title: 'Meet', icon: 'M', color: '#16a34a', live: null, ov: null, mute: false, rec: null, listening: false };
  A.register(app);
  const voices = () => (window.speechSynthesis ? speechSynthesis.getVoices() : []);
  const FEMALE = new Set(['meera', 'sneha', 'priya', 'ananya', 'fatima', 'pooja']);
  const F_RE = /(female|zira|heera|samantha|aria|jenny|susan|hazel|karen|moira|tessa|veena|neerja|swara|natasha|libby|sonia|catherine|serena|fiona)/i, M_RE = /(\bmale\b|david|mark|ravi|prabhat|guy|daniel|alex|fred|george|james|rishi|madhur|ryan|thomas|oliver)/i;
  const hash = id => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  function voiceFor(id) {
    const vs = voices().filter(v => /^en/i.test(v.lang)); if (!vs.length) return null;
    let pool = vs.filter(v => (FEMALE.has(id) ? F_RE : M_RE).test(v.name)); if (!pool.length) pool = vs.filter(v => !(FEMALE.has(id) ? M_RE : F_RE).test(v.name)); if (!pool.length) pool = vs;
    const ind = pool.filter(v => /en-IN/i.test(v.lang)); if (ind.length) pool = ind; return pool[hash(id) % pool.length];
  }
  const prosody = id => { const h = hash(id); return { pitch: (FEMALE.has(id) ? 1.08 : 0.82) + (h % 5) * 0.04, rate: 0.96 + (h % 4) * 0.04 }; };
  function say(id, text) {
    if (app.mute || !window.speechSynthesis) return;
    const clean = text.replace(/[₹]/g, 'rupees ').replace(/\bQA\b/g, 'Q A').replace(/\bUPI\b/g, 'U P I').replace(/\bAC\b/g, 'A C').replace(/PROJ-(\d+)/g, 'ticket $1').replace(/#/g, '');
    const v = voiceFor(id), pr = prosody(id);
    (clean.match(/[^.!?]+[.!?]*/g) || [clean]).forEach(part => { const u = new SpeechSynthesisUtterance(part.trim()); if (!u.text) return; if (v) u.voice = v; u.lang = (v && v.lang) || 'en-IN'; u.rate = pr.rate; u.pitch = pr.pitch; speechSynthesis.speak(u); });
  }
  let ringT = null, ac = null;
  function beep(ms) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o1 = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(); o1.frequency.value = 440; o2.frequency.value = 480; g.gain.value = 0.05; o1.connect(g); o2.connect(g); g.connect(ac.destination); o1.start(); o2.start(); setTimeout(() => { o1.stop(); o2.stop(); }, ms); } catch (e) {} }
  function ringStart() { ringStop(); if (app.mute) return; beep(900); ringT = setInterval(() => beep(900), 1900); }
  function ringStop() { if (ringT) clearInterval(ringT); ringT = null; }
  // voice input: the page "dictation" capability when available (published page), else the browser's own speech recognition
  (async () => { try { const d = window.claude && claude.use ? await claude.use('dictation') : null; if (!d) return; app.dict = d;
    d.onPartial(({ text }) => { const i = app.ov && $('#mIn', app.ov); if (i) i.value = text; });
    d.onFinal(({ text }) => { const i = app.ov && $('#mIn', app.ov); if (i) i.value = ((i.value ? i.value + ' ' : '') + text).trim(); });
    d.onState(({ state }) => { const was = app.listening; app.listening = state === 'listening'; if (app.ov && app.paintMic) app.paintMic(); if (was && !app.listening && app.go) app.go(); });
    if (app.ov) { const m = $('#mMic', app.ov); if (m) m.style.display = ''; } } catch (e) {} })();
  function build(live) {
    close(); const mem = [...live.with, 'akhil'];
    const ov = H(`<div class="meet${live.kind === 'call' ? ' call' : ''}"><div class="mh"><div><b>${esc(live.title)}</b> <span class="mu" style="margin-left:8px">${esc((live.agenda || []).join(' · '))}</span></div><div class="row"><button class="sec sm" id="mMute">🔊 Voices on</button><button class="danger" id="mLeave">${live.kind === 'call' ? '📞 End call' : 'Leave meeting'}</button></div></div>
      <div class="mb"><div class="stagem"><div class="tiles" id="mTiles">${mem.map(id => `<div class="tile" data-id="${id}">${avatar(id)}<small>${esc(person(id).name)}${id === 'akhil' ? ' (You)' : ''}</small></div>`).join('')}</div>
        ${live.slides ? '<div class="slide" id="mSlide"></div>' : '<div class="slide" style="background:#1f2937;color:#9ca3af;display:grid;place-items:center">Waiting for the host to start…</div>'}
        <div class="cap" id="mCap">Connecting…</div><div id="mWait" class="waiting hide">${live.kind === 'call' ? '🎤 Your turn: press the mic and speak, or type in the box.' : '🎤 Your turn: speak or type in the box on the right (or the meeting moves on).'}</div><div id="mDec" class="hide row"><b>Your recommendation:</b><button id="dGo">GO</button><button class="danger" id="dNo">NO-GO</button></div></div>
        <div class="mside"><div class="tr" id="mTr"></div><div class="mf"><input id="mIn" placeholder="Type what you want to say…"><button id="mMic" title="Speak (browser speech recognition)">🎤</button><button id="mSend">Send</button></div></div></div></div>`);
    document.body.appendChild(ov); app.ov = ov;
    $('#mLeave', ov).onclick = leave;
    $('#mMute', ov).onclick = e => { app.mute = !app.mute; e.target.textContent = app.mute ? '🔇 Voices off' : '🔊 Voices on'; if (app.mute && window.speechSynthesis) speechSynthesis.cancel(); };
    const go = () => { const v = $('#mIn', ov).value.trim(); if (!v) return; $('#mIn', ov).value = ''; api('POST', '/meeting/say', { text: v }); };
    $('#mSend', ov).onclick = go; $('#mIn', ov).onkeydown = e => { if (e.key === 'Enter') go(); };
    $('#dGo', ov).onclick = () => { api('POST', '/meeting/decide', { decision: 'GO' }); $('#mDec', ov).classList.add('hide'); };
    $('#dNo', ov).onclick = () => { api('POST', '/meeting/decide', { decision: 'NO-GO' }); $('#mDec', ov).classList.add('hide'); };
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, mic = $('#mMic', ov); app.go = go;
    const paintMic = () => { mic.textContent = app.listening ? '⏺ Listening' : '🎤'; mic.classList.toggle('rec', !!app.listening); }; app.paintMic = paintMic; mic.style.display = (SR || app.dict) ? '' : 'none';
    mic.onclick = () => {
      if (window.speechSynthesis) speechSynthesis.cancel();
      if (app.dict) { if (app.listening) { app.dict.stop(); return; } app.dict.start().catch(e => { app.listening = false; paintMic(); toast('Microphone unavailable', e && e.code === 'not_granted' ? 'Microphone access was declined. Type your message instead.' : 'Voice input is not available here. Type your message instead.'); }); return; }
      if (!SR) return; if (app.listening && app.rec) { app.rec.stop(); return; }
      const r = new SR(); r.lang = 'en-IN'; r.interimResults = false; r.onresult = e => { $('#mIn', ov).value = e.results[0][0].transcript; go(); }; r.onend = () => { app.listening = false; paintMic(); }; r.onerror = () => { app.listening = false; paintMic(); toast('Microphone unavailable', 'Type your message instead.'); };
      app.rec = r; app.listening = true; paintMic(); r.start();
    };
    (live.transcript || []).forEach(l => addLine(l, true)); if (live.slides) slide(live.slide || 0);
  }
  function slide(i) { const s = app.live && app.live.slides && app.live.slides[i]; const el = app.ov && $('#mSlide', app.ov); if (!s || !el) return; el.innerHTML = `<h2>${esc(s.title)}</h2><ul>${s.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul><div class="mu" style="margin-top:10px">Shared by ${esc(person(app.live.with[0]).name)} · slide ${i + 1}/${app.live.slides.length}</div>`; }
  function addLine(l, silent) {
    if (!app.ov) return; ringStop(); const p = person(l.who); const tr = $('#mTr', app.ov);
    tr.appendChild(H(`<div><b>${esc(p.name.split(' ')[0])}:</b> ${esc(l.text)}</div>`)); tr.scrollTop = tr.scrollHeight;
    $('#mCap', app.ov).innerHTML = `<b>${esc(p.name)}:</b> ${esc(l.text)}`;
    $$('.tile', app.ov).forEach(t => t.classList.toggle('sp', t.dataset.id === l.who)); if (!silent && l.who !== 'akhil') say(l.who, l.text);
  }
  function leave() { const call = app.live && app.live.kind === 'call'; if (window.speechSynthesis) speechSynthesis.cancel(); ringStop(); api('POST', '/meeting/end'); close(); if (call) toast('Call ended', 'Back to work. Add anything you learned to your notes.'); else toast('Meeting ended', 'Minutes will arrive in your mail shortly.', { app: 'mail' }); }
  function close() { ringStop(); if (app.ov) { app.ov.remove(); app.ov = null; } }
  app.onEvent = ev => {
    switch (ev.type) {
      case 'meetStart': app.live = ev.live; build(ev.live); break;
      case 'meetLine': addLine(ev.line); if (ev.slide != null && app.live && app.live.slides) slide(ev.slide); break;
      case 'meetRing': if (app.ov) { $('#mCap', app.ov).innerHTML = '<span class="mu">📞 Calling ' + esc(person(ev.who).name) + '…</span>'; ringStart(); } break;
      case 'meetTyping': if (app.ov) { $('#mCap', app.ov).innerHTML = '<span class="mu">' + esc(person(ev.who).name) + ' is about to speak…</span>'; } break;
      case 'meetWait': if (app.ov) $('#mWait', app.ov).classList.toggle('hide', !ev.on); if (ev.on && app.ov) $('#mIn', app.ov).focus(); break;
      case 'meetDecision': if (app.ov) { $('#mDec', app.ov).classList.remove('hide'); } break;
      case 'meetDone': if (app.ov) $('#mCap', app.ov).innerHTML = '<span class="mu">The meeting has wrapped up. Press "Leave meeting" to receive the minutes.</span>'; break;
      case 'meetEnd': close(); break;
    }
  };
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => {};
})();
