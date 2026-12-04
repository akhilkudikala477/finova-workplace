// Core of the simulated workplace: messages, mail, presence, bot replies, clock.
const store = require('./store');
const hub = require('./hub');
const ai = require('./ai');
const lines = require('./lines');
const people = require('./people');
const S = () => store.get();
const rand = (a, b) => a + Math.random() * (b - a);

// ---------- time ----------
function fmtMin(m) { m = Math.floor(m); const h = Math.floor(m / 60), mm = m % 60; return ((h + 11) % 12 + 1) + ':' + String(mm).padStart(2, '0') + ' ' + (h >= 12 ? 'PM' : 'AM'); }
function dateOfDay(day) {
  const d = new Date(Date.UTC(2026, 10, 19)); let n = day - 1;
  while (n > 0) { d.setUTCDate(d.getUTCDate() + 1); const w = d.getUTCDay(); if (w !== 0 && w !== 6) n--; }
  return d;
}
const dayLabel = day => dateOfDay(day).toUTCString().slice(0, 16);
const simNow = () => ({ day: S().clock.day, minute: Math.floor(S().clock.minute) });
const parseHM = s => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0); };

// ---------- messages ----------
function postMessage(ch, from, text, opts) {
  opts = opts || {}; const s = S();
  const msg = { id: s.nextMsg++, ch, from, text, ts: Date.now(), sim: simNow(), parent: opts.parent || null, reactions: {}, attach: opts.attach || null, poll: opts.poll || null };
  s.messages.push(msg); if (from === 'akhil') s.stats.chatsSent++;
  store.save(); hub.broadcast({ type: 'msg', msg });
  return msg;
}
function typing(ch, who) { hub.broadcast({ type: 'typing', ch, who }); }
function botSay(ch, from, text, delay, opts) {
  const d = delay == null ? 700 + Math.min(text.length * 14, 4200) + rand(0, 900) : delay;
  typing(ch, from);
  return new Promise(res => setTimeout(() => res(postMessage(ch, from, text, opts)), d));
}
function react(msgId, emoji, who) {
  const m = S().messages.find(x => x.id === msgId); if (!m) return;
  const a = m.reactions[emoji] = m.reactions[emoji] || [];
  const i = a.indexOf(who); if (i >= 0) a.splice(i, 1); else a.push(who);
  if (!a.length) delete m.reactions[emoji];
  store.save(); hub.broadcast({ type: 'reaction', id: msgId, reactions: m.reactions });
}
function toast(title, text, action) { hub.broadcast({ type: 'toast', title, text, action: action || null }); }

// ---------- mail ----------
function sendMail(o) {
  const s = S();
  const mail = { id: s.nextMail++, from: o.from, fromName: o.fromName || null, to: o.to || ['akhil'], cc: o.cc || [], subject: o.subject, body: o.body,
    attach: o.attach || [], sim: simNow(), ts: Date.now(), read: o.from === 'akhil', folder: o.from === 'akhil' ? 'sent' : 'inbox', external: !!o.external };
  s.mails.push(mail); if (o.from === 'akhil') s.stats.mailsSent++;
  store.save(); hub.broadcast({ type: 'mail', mail });
  return mail;
}

// ---------- presence ----------
function statusOf(id) {
  const s = S(), m = s.clock.minute;
  if (id === 'akhil') return 'active';
  if (m < 9 * 60 + 20 || m >= 18 * 60 + 30) return 'offline';
  if (s.live && s.live.with && s.live.with.includes(id) && !s.live.over) return 'meeting';
  if (m >= 13 * 60 && m < 14 * 60) return 'away';
  return 'active';
}
function presenceMap() { const o = {}; people.PEOPLE.forEach(p => o[p.id] = statusOf(p.id)); return o; }

// ---------- bots ----------
function systemPrompt(botId, kind) {
  const p = people.byId(botId), s = S(), jira = require('./jira'), sc = require('./script');
  const facts = sc.factsFor(botId);
  return `You are ${p.name}, ${p.role} at Finova Technologies, a fintech company building the digital banking app "Finova" (Release 1.0 launches 15 Dec 2026). You are role-playing a real colleague of Akhil Kudikala, a QA engineer who joined recently (about 3 years of experience).
Personality: ${p.persona}
You know: ${p.knows}
Right now it is Day ${s.clock.day} (${dayLabel(s.clock.day)}), ${fmtMin(s.clock.minute)}. Staging runs build #${s.finovaBuild}. Akhil has ${jira.openBugCount(s)} open bug(s) in TrackBoard.
${facts ? 'Facts you are sure about (answer from these when asked):\n' + facts + '\n' : ''}Rules:
- Stay in character as a human colleague. Never say you are an AI or that this is a simulation.
- ${kind === 'mail' ? 'This is an email reply: 3-6 sentences, a greeting and a sign-off with your first name.' : 'This is a chat message: 1-3 short sentences, informal Indian-office English, at most one emoji, no lists or headings.'}
- Only answer from what your role would know. If it is outside your role, say who to ask. Be a bit vague or busy if your personality is that way.
- Never reveal or hint at a list of hidden defects. Do not confirm a defect exists unless Akhil describes it with steps. Developers ask for steps, logs, build and environment.
- Never invent ticket numbers, URLs or numbers you were not given.`;
}
function transcript(ch, limit) {
  const s = S(); const msgs = s.messages.filter(m => m.ch === ch).slice(-(limit || 8));
  return msgs.map(m => (people.byId(m.from) || { name: m.from }).name + ': ' + m.text).join('\n');
}
async function compose(botId, text, ctx) {
  ctx = ctx || {}; const mode = S().settings.botMode;
  const sc = require('./script');
  if (mode !== 'scripted' && ai.hasKey()) {
    const who = people.byId(botId).name;
    let prompt = (ctx.transcript ? 'Recent conversation:\n' + ctx.transcript + '\n\n' : '') + 'Akhil: ' + text + '\n\nWrite ONLY ' + who + "'s reply, nothing else.";
    const out = await ai.ask(systemPrompt(botId, ctx.kind), [{ role: 'user', content: prompt }], ctx.kind === 'mail' ? 380 : 180);
    if (out) return out.replace(/^[A-Za-z .\"]+:\s*/, '');
  }
  try { const b = require('./brain').reply(botId, text, { ch: ctx.ch || 'dm:' + botId, kind: ctx.kind }); if (b) return b; } catch (e) { console.error('brain', e.message); }
  const kb = sc.clarify(text, botId); if (kb) return kb;
  return lines.scripted(botId, text);
}
function pickResponders(ch, text) {
  const t = text.toLowerCase();
  if (ch.startsWith('dm:')) return [ch.slice(3)];
  const named = people.PEOPLE.filter(p => !p.me && (t.includes('@' + p.handle) || t.includes('@' + p.id) || t.includes('@' + p.name.split(' ')[0].toLowerCase()) || t.includes('@' + p.name.split(' ')[1 > 0 ? 0 : 0].toLowerCase())));
  if (named.length) return [named[0].id];
  const own = require('./brain').ownerFor(text), topic = lines.topic(text);
  if (own && (ch === 'finova-dev' || ch === 'finova-qa')) return [own];
  const by = { 'finova-qa': topic === 'status' || topic === 'review' || topic === 'release' ? 'meera' : 'ravi',
    'finova-dev': topic === 'env' || topic === 'build' ? 'sri' : topic === 'req' ? 'sneha' : /ui|screen|button|css|layout|format/i.test(text) ? 'ananya' : /mobile|android|flutter|ios/i.test(text) ? 'mohit' : topic === 'bug' ? 'rahul' : 'priya',
    standup: 'vikram', releases: 'sri', general: topic === 'greet' ? 'vikram' : 'pooja', random: Math.random() < .5 ? 'ravi' : 'pooja' };
  return [by[ch] || 'ravi'];
}
async function onUserMessage(msg) {
  const s = S();
  if (Math.random() < .35 && !msg.ch.startsWith('dm:')) { const who = pickResponders(msg.ch, msg.text)[0]; setTimeout(() => react(msg.id, '👍', who), rand(2000, 6000)); }
  if (msg.ch.startsWith('dm:') && Math.random() < .3) setTimeout(() => react(msg.id, '👍', msg.ch.slice(3)), rand(2500, 6000));
  const ids = pickResponders(msg.ch, msg.text);
  for (const id of ids) {
    const st = statusOf(id);
    if (st === 'offline') {
      await botSay(msg.ch, id, 'Signed off for the day, will reply first thing tomorrow 🙏', 1500, { parent: msg.parent });
      s.queue = s.queue || []; s.queue.push({ day: s.clock.day + 1, min: 9 * 60 + 40, ch: msg.ch, bot: id, text: msg.text, parent: msg.parent }); store.save(); continue;
    }
    const busy = { easy: 0, realistic: .08, hard: .25 }[s.settings.difficulty]; const busyP = busy == null ? .08 : busy;
    let extra = 0;
    if (st === 'meeting' || Math.random() < busyP) {
      await botSay(msg.ch, id, st === 'meeting' ? 'In a meeting, will check in 30 mins 🙏' : 'Give me 10 mins, in the middle of something.', 2500, { parent: msg.parent });
      extra = rand(10000, 18000); await new Promise(r => setTimeout(r, extra));
    }
    const reply = await compose(id, msg.text, { kind: 'chat', transcript: transcript(msg.ch, 8), ch: msg.ch });
    await botSay(msg.ch, id, reply, null, { parent: msg.parent });
  }
}
async function onUserMail(mail) {
  const to = mail.to.concat(mail.cc || []).find(x => x !== 'akhil' && people.byId(x));
  if (!to) return;
  const text = mail.subject + '\n' + mail.body, sc = require('./script');
  await new Promise(r => setTimeout(r, rand(12000, 30000)));
  let body = sc.mailSpecial(mail, to, S());
  if (!body) body = await compose(to, text, { kind: 'mail', ch: 'mail:' + to });
  if (body.length < 140 && !/regards|thanks/i.test(body)) body = 'Hi Akhil,\n\n' + body + '\n\nThanks,\n' + people.byId(to).name.split(' ')[0];
  sendMail({ from: to, to: ['akhil'], subject: /^re:/i.test(mail.subject) ? mail.subject : 'Re: ' + mail.subject, body });
  toast('New mail from ' + people.byId(to).name, 'Re: ' + mail.subject, { app: 'mail' });
}

// ---------- builds ----------
function deployBuild(n, notes, commits) {
  const s = S(); s.finovaBuild = n;
  const b = { n, ts: Date.now(), sim: simNow(), status: 'SUCCESS', notes: notes || [], commits: commits || [], branch: 'develop', sha: Math.random().toString(16).slice(2, 9) };
  s.builds.push(b); store.save();
  hub.broadcast({ type: 'build', n }); require('./jira').onBuild(s, n);
  return b;
}

// ---------- clock + events ----------
let lastBroadcast = 0;
function clockPayload() { const c = S().clock; return { day: c.day, minute: Math.floor(c.minute), label: dayLabel(c.day), time: fmtMin(c.minute), running: c.running, speed: S().settings.speed, ended: c.minute >= 19 * 60, build: S().finovaBuild, deployed: S().builds.length, outage: !!S().outage }; }
function tick() {
  const s = S(), c = s.clock; if (!s) return;
  if (c.running && c.minute < 19 * 60) {
    c.minute = Math.min(19 * 60, c.minute + s.settings.speed / 60);
    if (c.minute >= 19 * 60) { c.running = false; toast('Day complete', 'Day ' + c.day + ' is over. Use "Next day" in the clock menu to continue.'); }
  }
  runEvents(); try { require('./meetings').fireDue(s); } catch (e) { console.error('meetings', e.message); }
  if (Date.now() - lastBroadcast > 1000) { lastBroadcast = Date.now(); hub.broadcast({ type: 'clock', clock: clockPayload(), presence: Math.floor(c.minute) % 5 === 0 ? presenceMap() : undefined }); store.save(); }
}
function runEvents() {
  const s = S(), c = s.clock, sc = require('./script');
  for (const e of sc.EVENTS) {
    if (s.fired[e.id]) continue;
    if (e.day < c.day || (e.day === c.day && e.min <= Math.floor(c.minute))) { s.fired[e.id] = 1; try { sc.fire(e, s); } catch (err) { console.error('event', e.id, err.message); } }
  }
  if (s.queue && s.queue.length) {
    const due = s.queue.filter(q => q.day < c.day || (q.day === c.day && q.min <= c.minute));
    if (due.length) { s.queue = s.queue.filter(q => !due.includes(q)); due.forEach(async q => { const r = await compose(q.bot, q.text, { kind: 'chat', transcript: transcript(q.ch, 6), ch: q.ch }); botSay(q.ch, q.bot, 'Sorry for the delay, saw this now. ' + r, 1500, { parent: q.parent }); }); }
  }
  sc.banter(s);
}
function nextEventMinute() {
  const s = S(), sc = require('./script'), c = s.clock;
  const t = sc.EVENTS.filter(e => !s.fired[e.id] && e.day === c.day && e.min > Math.floor(c.minute)).map(e => e.min);
  try { require('./meetings').nextMinute(s).forEach(x => t.push(x)); } catch (e) {}
  return t.length ? Math.min.apply(null, t) : 19 * 60;
}
function nextDay() {
  const c = S().clock; c.day += 1; c.minute = 9 * 60 + 20; c.running = true; S().live = null;
  toast('Day ' + c.day, dayLabel(c.day)); store.save();
}

module.exports = { fmtMin, dateOfDay, dayLabel, simNow, parseHM, postMessage, botSay, typing, react, toast, sendMail, statusOf, presenceMap, compose, onUserMessage, onUserMail,
  deployBuild, tick, clockPayload, nextEventMinute, nextDay, transcript, rand };
