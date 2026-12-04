const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { WebSocketServer } = require('ws');
const store = require('./store');
store.load();
const S = () => store.get();
S().live = null;
const hub = require('./hub');
const people = require('./people');
const world = require('./world');
const fin = require('./finova');
const jira = require('./jira');
const coach = require('./coach');
const script = require('./script');
const ai = require('./ai');
const wiki = require('./wiki');
const meetings = require('./meetings');
fin.init();

const app = express();
app.use(express.json({ limit: '12mb' }));
const PUB = path.join(__dirname, '..', 'public');
const UP = path.join(store.DIR, 'uploads'); fs.mkdirSync(UP, { recursive: true });
app.use('/uploads', express.static(UP));
app.use('/finova-api', fin.router);
app.use('/finova', express.static(path.join(PUB, 'finova')));
app.use(express.static(PUB));

const api = express.Router(); app.use('/api', api);
const ok = (res, o) => res.json(Object.assign({ ok: true }, o || {}));
const bad = (res, m, c) => res.status(c || 400).json({ ok: false, error: m });

// ---------- boot / settings / clock ----------
api.get('/boot', (req, res) => {
  const s = S();
  res.json({ me: people.PEOPLE[0], users: people.PEOPLE, channels: people.CHANNELS, settings: s.settings, clock: world.clockPayload(), presence: world.presenceMap(),
    onboarding: s.onboarding, assetSigned: s.assetSigned, policyAck: s.policyAck, build: s.finovaBuild, deployed: s.builds.length, ai: { hasKey: ai.hasKey() }, outage: s.outage, live: script.snapshot() });
});
api.post('/settings', (req, res) => { const s = S(), b = req.body || {}; ['botMode', 'speed', 'sound', 'difficulty'].forEach(k => { if (b[k] != null) s.settings[k] = b[k]; }); store.save(); ok(res, { settings: s.settings }); });
api.post('/clock', (req, res) => {
  const s = S(), c = s.clock, a = (req.body || {}).action;
  if (a === 'pause') c.running = false; else if (a === 'play') c.running = c.minute < 19 * 60;
  else if (a === 'next') { c.minute = Math.max(c.minute, world.nextEventMinute()); c.running = c.minute < 19 * 60; }
  else if (a === 'nextday') world.nextDay();
  else if (a === 'speed') s.settings.speed = Number(req.body.value) || 10;
  store.save(); hub.broadcast({ type: 'clock', clock: world.clockPayload(), presence: world.presenceMap() }); ok(res, { clock: world.clockPayload() });
});
api.post('/reset', (req, res) => { store.reset(); fin.resetDb(); S().live = null; hub.broadcast({ type: 'reset' }); ok(res); });

// ---------- chat ----------
api.get('/messages', (req, res) => { const ch = req.query.ch; res.json({ messages: S().messages.filter(m => m.ch === ch) }); });
api.get('/channels/summary', (req, res) => {
  const s = S(), out = {};
  [...people.CHANNELS.map(c => c.id), ...people.PEOPLE.filter(p => !p.me).map(p => 'dm:' + p.id)].forEach(ch => { const ms = s.messages.filter(m => m.ch === ch); out[ch] = { count: ms.length, last: ms[ms.length - 1] || null }; });
  res.json(out);
});
api.post('/messages', (req, res) => {
  const { ch, text, parent, attach } = req.body || {}; if (!ch || !String(text || '').trim()) return bad(res, 'empty');
  const msg = world.postMessage(ch, 'akhil', String(text).slice(0, 4000), { parent, attach });
  if (ch === 'standup') { S().flags['standup' + S().clock.day] = 1; setTimeout(() => world.react(msg.id, '👍', 'vikram'), 2500); if (/yesterday|today|block/i.test(text)) world.botSay('standup', 'vikram', 'Thanks Akhil, noted.', 3000); }
  else if (['general', 'random', 'releases'].includes(ch) && !/@/.test(text) && Math.random() < .5) setTimeout(() => world.react(msg.id, '👍', 'ravi'), 3000);
  else world.onUserMessage(msg).catch(e => console.error('bot', e.message));
  ok(res, { msg });
});
api.post('/react', (req, res) => { world.react(Number(req.body.id), req.body.emoji, 'akhil'); ok(res); });
api.post('/poll', (req, res) => {
  const m = S().messages.find(x => x.id === Number(req.body.id)); if (!m || !m.poll) return bad(res, 'no poll');
  m.poll.options.forEach(o => { o.votes = o.votes.filter(v => v !== 'akhil'); }); const o = m.poll.options[Number(req.body.option)]; if (o) o.votes.push('akhil');
  store.save(); hub.broadcast({ type: 'poll', id: m.id, poll: m.poll }); ok(res);
});
api.post('/upload', (req, res) => {
  const { name, data } = req.body || {}; const m = /^data:([\w/+.-]+);base64,(.+)$/.exec(data || ''); if (!m) return bad(res, 'bad file');
  const safe = Date.now() + '-' + String(name || 'file').replace(/[^\w.-]/g, '_').slice(0, 60); fs.writeFileSync(path.join(UP, safe), Buffer.from(m[2], 'base64'));
  ok(res, { url: '/uploads/' + safe, name: name || safe, type: m[1] });
});

// ---------- mail ----------
api.get('/mails', (req, res) => res.json({ mails: S().mails.slice().reverse() }));
api.post('/mails', (req, res) => {
  const b = req.body || {}, to = (b.to || []).filter(Boolean); if (!to.length || !String(b.subject || '').trim()) return bad(res, 'Add a recipient and a subject');
  const mail = world.sendMail({ from: 'akhil', to, cc: b.cc || [], subject: b.subject, body: b.body || '', attach: b.attach || [] });
  world.onUserMail(mail).catch(e => console.error('mail', e.message)); ok(res, { mail });
});
api.post('/mails/:id/read', (req, res) => { const m = S().mails.find(x => x.id === Number(req.params.id)); if (m) { m.read = true; store.save(); } ok(res); });

// ---------- issues (TrackBoard) ----------
api.get('/issues', (req, res) => res.json({ issues: S().issues, build: S().finovaBuild }));
api.get('/issues/:id', (req, res) => { const i = S().issues.find(x => x.id === req.params.id); i ? res.json({ issue: i }) : bad(res, 'not found', 404); });
api.post('/issues', (req, res) => {
  const s = S(), b = req.body || {};
  if (!String(b.title || '').trim()) return bad(res, 'Title is required');
  if (b.type === 'bug' || !b.type) return ok(res, { issue: jira.createBug(s, b) });
  const id = 'PROJ-' + s.nextIssue++;
  const issue = { id, type: b.type, title: b.title, description: b.description || '', priority: b.priority || 'P2', points: b.points || null, assignee: b.assignee || 'akhil', reporter: 'akhil', status: 'To Do', labels: [], ac: [], comments: [], history: [{ at: world.simNow(), by: 'akhil', change: 'created' }], createdSim: world.simNow() };
  s.issues.push(issue); store.save(); hub.broadcast({ type: 'issue', id }); ok(res, { issue });
});
api.patch('/issues/:id', (req, res) => {
  const s = S(), i = s.issues.find(x => x.id === req.params.id); if (!i) return bad(res, 'not found', 404); const b = req.body || {};
  const editable = ['title', 'description', 'steps', 'expected', 'actual', 'env', 'severity', 'priority', 'assignee', 'labels', 'attachments', 'story'];
  let edited = false; editable.forEach(k => { if (b[k] !== undefined && JSON.stringify(b[k]) !== JSON.stringify(i[k])) { i[k] = b[k]; if (!['assignee', 'labels', 'priority'].includes(k)) edited = true; } });
  if (b.status && b.status !== i.status) { const was = i.status; jira.setStatus(s, i, b.status, b.status === 'Done' && i.type === 'bug' && was === 'In QA' ? 'Fixed' : null, 'akhil'); if (i.type === 'bug') jira.onStatusChange(s, i, b.status, was); }
  else if (edited && i.type === 'bug' && i.reporter === 'akhil' && ['Needs Info', 'Cannot Reproduce'].includes(i.resolution)) { i.attempts = Math.min(i.attempts || 0, 1); jira.evaluate(s, i); }
  store.save(); hub.broadcast({ type: 'issue', id: i.id }); ok(res, { issue: i });
});
api.post('/issues/:id/comment', (req, res) => { const s = S(), i = s.issues.find(x => x.id === req.params.id); if (!i || !String((req.body || {}).text || '').trim()) return bad(res, 'bad'); jira.onUserComment(s, i, req.body.text); ok(res, { issue: i }); });

// ---------- test cases (TestVault) ----------
api.get('/tests', (req, res) => res.json({ tests: S().tests }));
api.post('/tests', (req, res) => {
  const s = S(), b = req.body || {}; if (!String(b.title || '').trim()) return bad(res, 'Title required');
  const code = 'TC-' + String(b.story || 'GEN').replace('PROJ-', '') + '-' + String(s.tests.filter(t => t.story === b.story).length + 1).padStart(2, '0');
  const t = { id: s.nextTest++, code, story: b.story || 'PROJ-101', title: b.title, steps: b.steps || '', expected: b.expected || '', priority: b.priority || 'P1', type: b.type || 'Functional', result: null, bug: null, runBuild: null, history: [] };
  s.tests.push(t); store.save(); ok(res, { test: t });
});
api.patch('/tests/:id', (req, res) => {
  const s = S(), t = s.tests.find(x => x.id === Number(req.params.id)); if (!t) return bad(res, 'not found', 404);
  ['title', 'steps', 'expected', 'priority', 'type', 'story', 'bug'].forEach(k => { if (req.body[k] !== undefined) t[k] = req.body[k]; });
  if (req.body.result !== undefined) { t.result = req.body.result || null; t.runBuild = s.finovaBuild; t.history.push({ build: s.finovaBuild, result: t.result, day: s.clock.day }); }
  store.save(); ok(res, { test: t });
});
api.delete('/tests/:id', (req, res) => { const s = S(); s.tests = s.tests.filter(t => t.id !== Number(req.params.id)); store.save(); ok(res); });
api.post('/tests/review', (req, res) => {
  const s = S(), story = (req.body || {}).story || 'PROJ-101', text = script.reviewTests(s, story);
  world.toast('Review requested', 'Meera will review ' + story + ' shortly.');
  setTimeout(() => { world.botSay('dm:meera', 'meera', text, 1500); world.toast('Review from Meera', story + ' test case review is in your DM.', { app: 'chat', ch: 'dm:meera' }); }, 9000 + Math.random() * 6000);
  ok(res);
});

// ---------- builds / CI / PRs ----------
api.get('/builds', (req, res) => {
  const s = S(), nxt = script.EVENTS.filter(e => e.type === 'build' && !s.fired[e.id]).sort((a, b) => a.day - b.day || a.min - b.min)[0];
  res.json({ builds: s.builds.slice().reverse(), current: s.finovaBuild, next: nxt ? { n: nxt.n, day: nxt.day, time: world.fmtMin(nxt.min) } : null });
});
api.post('/builds/ask', (req, res) => {
  const s = S(), nxt = script.EVENTS.filter(e => e.type === 'build' && !s.fired[e.id]).sort((a, b) => a.day - b.day || a.min - b.min)[0];
  const t = nxt ? 'Next build is #' + nxt.n + ', planned for Day ' + nxt.day + ' around ' + world.fmtMin(nxt.min) + '. I will announce it in #releases.' : 'No more builds planned right now. Everything on develop is already deployed.';
  world.botSay('dm:sri', 'sri', t, 1800); ok(res);
});
function reviewPr(pr) {
  pr.status = 'Open'; store.save();
  setTimeout(() => {
    const c = pr.code, notes = [];
    if (/(sleep\(|waitForTimeout|Thread\.sleep|time\.sleep)/i.test(c)) notes.push('Hard sleeps found. Use explicit waits / auto-waiting locators, sleeps make suites flaky.');
    if (/(xpath|\/\/div\[|nth-child|:nth)/i.test(c)) notes.push('Fragile locators (long XPath/nth-child). Prefer role, label or data-testid.');
    if (!/(expect|assert|should)/i.test(c)) notes.push('I see no assertions. A test without an assertion only proves the page loaded.');
    if (/(password|Test@1234|pin)/i.test(c) && /['"]\w*(Test@1234|1234)['"]/.test(c) && !/(process\.env|config|env\.)/i.test(c)) notes.push('Credentials are hard-coded. Move them to config or environment variables.');
    if (!/(describe|test\(|it\(|def test_|@Test)/i.test(c)) notes.push('I do not see a test structure (describe/test/it). Please organise the code into named tests.');
    if (!/(page|Page|class )/.test(c) && c.split('\n').length > 25) notes.push('Long script with no Page Object. Extract page classes so selectors live in one place.');
    if (!/(register|login|transfer|dashboard|otp|balance)/i.test(c)) notes.push('This does not seem to target a Finova flow. Which story does it cover?');
    const approve = notes.length === 0;
    pr.reviews.push({ by: 'ravi', verdict: approve ? 'Approved' : 'Changes requested', comments: approve ? ['Clean and readable. Assertions are meaningful. Approved, merge it. 👍'] : notes, sim: world.simNow() });
    pr.status = approve ? 'Approved' : 'Changes requested'; store.save(); hub.broadcast({ type: 'pr', id: pr.id });
    world.toast('PR #' + pr.id + ' reviewed by Ravi', pr.status, { app: 'code', pr: pr.id });
  }, 12000 + Math.random() * 8000);
}
api.get('/prs', (req, res) => res.json({ prs: S().prs }));
api.post('/prs', (req, res) => {
  const s = S(), b = req.body || {}; if (!String(b.title || '').trim() || !String(b.code || '').trim()) return bad(res, 'Title and code are required');
  const pr = { id: s.nextPr++, title: b.title, description: b.description || '', branch: b.branch || 'qa/automation-' + s.nextPr, code: b.code, author: 'akhil', status: 'Open', reviews: [], createdSim: world.simNow() };
  s.prs.push(pr); store.save();
  reviewPr(pr);
  ok(res, { pr });
});
api.post('/prs/:id/update', (req, res) => { const pr = S().prs.find(p => p.id === Number(req.params.id)); if (!pr) return bad(res, 'not found', 404); pr.code = req.body.code || pr.code; reviewPr(pr); ok(res); });
api.post('/prs/:id/merge', (req, res) => { const pr = S().prs.find(p => p.id === Number(req.params.id)); if (!pr) return bad(res, 'not found', 404); if (pr.status !== 'Approved') return bad(res, 'Needs an approving review first'); pr.status = 'Merged'; store.save(); ok(res); });

// ---------- calendar / meetings ----------
api.get('/calendar', (req, res) => res.json({ events: script.calendar(S()).concat(meetings.entries(S())), clock: world.clockPayload() }));
api.get('/meeting-types', (req, res) => res.json({ types: meetings.publicTypes(), people: people.PEOPLE.filter(p => !p.me).map(p => ({ id: p.id, name: p.name, role: p.role })), clock: world.clockPayload() }));
api.post('/calendar/schedule', (req, res) => { const r = meetings.schedule(S(), req.body); if (r.error) return bad(res, r.error); hub.broadcast({ type: 'calendar' }); ok(res, { meeting: r.um }); });
api.post('/calendar/cancel', (req, res) => { if (!meetings.cancel(S(), (req.body || {}).id)) return bad(res, 'not found'); hub.broadcast({ type: 'calendar' }); ok(res); });
api.post('/rsvp', (req, res) => { S().rsvp[req.body.id] = req.body.status; store.save(); ok(res); });
api.get('/meeting', (req, res) => res.json({ live: script.snapshot() }));
api.post('/meeting/start', (req, res) => {
  const um = meetings.find(S(), req.body.eventId); if (um) { if (um.day !== S().clock.day) return bad(res, 'This meeting is on Day ' + um.day + '.'); um.attended = true; return ok(res, { live: script.startMeeting('custom', { um }) }); }
  const e = script.EVENTS.find(x => x.id === req.body.eventId); const mid = e ? e.mid : req.body.mid; if (!mid) return bad(res, 'unknown meeting'); ok(res, { live: script.startMeeting(mid) });
});
api.post('/call/start', (req, res) => { const r = script.startCall((req.body || {}).with || (req.body || {}).id); if (r.error) return bad(res, r.error); ok(res, { live: r.live }); });
api.post('/meeting/say', (req, res) => { script.userSay(String(req.body.text || '').slice(0, 1500)); ok(res); });
api.post('/meeting/end', (req, res) => { script.endMeeting(); ok(res); });
api.post('/meeting/decide', (req, res) => ok(res, { done: script.decide(req.body.decision === 'GO' ? 'GO' : 'NO-GO') }));

// ---------- HR / IT / notes / wiki / drive ----------
api.get('/tickets', (req, res) => res.json({ tickets: S().tickets }));
api.post('/tickets', (req, res) => {
  const s = S(), b = req.body || {}; if (!String(b.title || '').trim()) return bad(res, 'Title required');
  const t = { id: 'IT-' + (2232 + s.tickets.length), title: b.title, detail: b.detail || '', status: 'Open', sim: world.simNow(), replies: [] }; s.tickets.push(t); store.save();
  setTimeout(() => { t.replies.push({ by: 'it', text: /vpn/i.test(b.title + b.detail) ? 'Please reinstall the VPN profile finova-vpn-hyd from the portal and retry. If it still fails, send me the error screenshot.' : 'Thanks, I have picked this up. Please share your asset tag if it is a hardware issue.' }); t.status = 'In progress'; store.save(); hub.broadcast({ type: 'ticket' }); world.toast('IT ticket ' + t.id, 'IT Support replied.', { app: 'people' }); }, 15000);
  ok(res, { ticket: t });
});
api.post('/onboarding/:id', (req, res) => {
  const s = S(), it = s.onboarding.find(x => x.id === req.params.id); if (!it) return bad(res, 'not found', 404); it.done = !it.done;
  if (it.id === 'laptop' && it.done) { s.assetSigned = true; setTimeout(() => world.botSay('dm:pooja', 'pooja', 'Got it, thanks Akhil! Asset form is on file ✅', 1200), 2000); }
  if (it.id === 'policy' && it.done) s.policyAck = true;
  if (s.onboarding.every(x => x.done) && !s.flags.onbDone) { s.flags.onbDone = 1; world.botSay('dm:pooja', 'pooja', 'Onboarding checklist complete! 🎉 Welcome officially to Finova.', 2500); }
  store.save(); ok(res, { onboarding: s.onboarding });
});
api.get('/notes', (req, res) => res.json({ notes: S().notes, todos: S().todos }));
api.put('/notes', (req, res) => { const s = S(); if (req.body.notes !== undefined) s.notes = String(req.body.notes).slice(0, 60000); if (Array.isArray(req.body.todos)) s.todos = req.body.todos.slice(0, 200); store.save(); ok(res); });
api.get('/wiki', (req, res) => res.json({ pages: wiki }));
api.get('/drive', (req, res) => res.json({ files: [
  { id: 'tc-template', name: 'Test case template.md', kind: 'Template', body: '# Test case template\nID: TC-<story>-<nn>\nTitle: <verb + condition>\nStory: PROJ-xxx\nPriority: P0/P1/P2\nType: Functional | Negative | Boundary | Security | Usability | Performance\nPreconditions:\nSteps:\n1. ...\n2. ...\nExpected result: <one verifiable outcome>\nTest data:\n' },
  { id: 'tp-template', name: 'Test plan template.md', kind: 'Template', body: '# Test plan - <release>\n1. Scope (in / out)\n2. Test approach (smoke, functional, regression, API, security, performance, compatibility)\n3. Environments and test data\n4. Entry / exit criteria\n5. Risks and mitigations\n6. Schedule and responsibilities\n7. Defect management (severity, triage)\n8. Reporting\n' },
  { id: 'eod', name: 'EOD status template.md', kind: 'Template', body: 'Subject: EOD Status - <date>\n\nDone:\n- ...\nIn progress:\n- ...\nBlockers / risks:\n- ...\nPlan for tomorrow:\n- ...\n' },
  { id: 'regr', name: 'Regression checklist.md', kind: 'Checklist', body: '# Regression checklist (per build)\n[ ] Register with a new mobile (valid + invalid)\n[ ] OTP expiry, wrong OTP, resend\n[ ] Login, session expiry, logout\n[ ] Dashboard values and formats\n[ ] Transfer: min, max, over max, daily cap\n[ ] Wrong PIN and lock\n[ ] Receipt content\n[ ] Previously fixed bugs (retest list)\n' },
  { id: 'figma', name: 'Finova designs (Figma export)', kind: 'Design', body: 'Login - Register - OTP - Dashboard - Transfer - Receipt. Colours: primary #0f766e, error #b91c1c. Currency: ₹ with Indian grouping. Min tap target 44px.' }
] }));

// ---------- dev tools ----------
api.get('/logs', (req, res) => res.json({ logs: fin.logs() }));
api.post('/sql', (req, res) => res.json(fin.query((req.body || {}).sql || '')));
api.get('/ai', (req, res) => res.json(ai.cost()));

// ---------- coach ----------
api.get('/coach/progress', (req, res) => res.json({ progress: coach.progress(S()) }));
api.post('/coach/feedback', async (req, res) => res.json({ text: await coach.feedback(S()) }));
api.post('/coach/hint', (req, res) => { const t = coach.hint(S()); store.save(); res.json({ text: t }); });
api.get('/coach/interview', (req, res) => { const q = coach.interviewQuestions(S()); store.save(); res.json({ questions: q }); });
api.post('/coach/interview', async (req, res) => res.json({ text: await coach.interviewAnswer(S(), req.body.q || '', req.body.answer || '') }));
api.get('/coach/export', (req, res) => { res.set('Content-Type', 'text/markdown; charset=utf-8'); res.set('Content-Disposition', 'attachment; filename="qa-portfolio.md"'); res.send(coach.exportMarkdown(S())); });
api.post('/coach/reveal', (req, res) => { S().coach.revealed = true; store.save(); res.json({ bugs: fin.BUGS.map(b => ({ id: b.id, title: b.title, area: b.area, category: b.category, severity: b.severity, introducedInBuild: b.introduced, fixedInBuild: b.fixedIn, reintroducedInBuild: b.reintroduced || null, steps: b.steps, foundByYou: coach.foundSet(S()).has(b.id) })) }); });

// ---------- ws + loop ----------
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' }); hub.set(wss);
wss.on('connection', ws => ws.send(JSON.stringify({ type: 'hello', clock: world.clockPayload(), presence: world.presenceMap() })));
setInterval(() => { try { world.tick(); } catch (e) { console.error('tick', e.message); } }, 1000);
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log('\n  Finova Workplace is running\n  Open: http://localhost:' + PORT + '\n  Bots: ' + (ai.hasKey() ? 'live AI (API key found)' : 'scripted replies (add ANTHROPIC_API_KEY to .env for live AI)') + '\n');
});
