// Finova - the demo banking API. Behaviour depends on the deployed build number;
// hidden defects live in hidden/bugs.json and are switched on/off per build.
const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const store = require('./store');

const BUGS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'hidden', 'bugs.json'), 'utf8'));
const FILE = path.join(store.DIR, 'finova.json');
const SECRET = 'finova-staging-secret';
let db = null, saveTimer = null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const build = () => (store.get() ? store.get().finovaBuild : 1);
const outage = () => !!(store.get() && store.get().outage);
const isActive = (b, n) => (n >= b.introduced && (b.fixedIn == null || n < b.fixedIn)) || (!!b.reintroduced && n >= b.reintroduced && (b.fixedAgain == null || n < b.fixedAgain));
const on = id => { const b = BUGS.find(x => x.id === id); return !!b && isActive(b, build()); };
const now = () => Date.now() + db.offsetMs;
const r2 = n => Math.round(n * 100) / 100;

function seedDb() {
  const mk = (i, mobile, name, bal, pin) => ({ id: 'U' + (1000 + i), mobile, name, password: 'Test@1234', pin, balance: bal, locked: false, failedPins: 0, createdAt: Date.now() - 86400000 * 30 });
  const d = { users: [
    mk(1, '9000000001', 'Rahul Test', 125000.5, '1234'), mk(2, '9000000002', 'Ananya Test', 2512345.67, '4321'),
    mk(3, '9000000003', 'Low Balance', 100, '1111'), mk(4, '9000000004', 'Many Txns', 80000, '2222'), mk(5, '9000000005', 'Empty User', 5000, '3333')],
    txns: [], otps: [], upi: [], logs: [], sms: [], offsetMs: 0, nextTxn: 5000, nextUser: 1006, nextUpi: 1 };
  // history for user 4 (120 txns) and a few for user 1
  for (let i = 0; i < 120; i++) {
    const out = i % 3 !== 0;
    d.txns.push({ id: 'T' + (d.nextTxn++), fromId: out ? 'U1004' : 'U1001', toId: out ? 'U1001' : 'U1004', amount: 50 + (i * 37) % 900, note: i % 4 ? 'Payment ' + i : '', status: 'SUCCESS', type: 'TRANSFER', ts: Date.now() - (i + 1) * 3600000 * 5 });
  }
  for (let i = 0; i < 4; i++) d.txns.push({ id: 'T' + (d.nextTxn++), fromId: 'U1002', toId: 'U1001', amount: 1000 * (i + 1) + 0.5, note: 'Rent share', status: 'SUCCESS', type: 'TRANSFER', ts: Date.now() - (i + 1) * 86400000 });
  d.upi.push({ id: 'UPI1', requesterId: 'U1002', payerId: 'U1001', amount: 750, note: 'Dinner split', status: 'PENDING', ts: Date.now() - 3600000 });
  d.nextUpi = 2;
  return d;
}
function loadDb() {
  try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { db = seedDb(); persist(true); }
}
function persist(now_) {
  if (now_) { try { fs.writeFileSync(FILE, JSON.stringify(db)); } catch (e) {} return; }
  clearTimeout(saveTimer); saveTimer = setTimeout(() => persist(true), 600);
}
function resetDb() { db = seedDb(); persist(true); dashCache = {}; recent.clear(); }
let dashCache = {}; const recent = new Map();

function log(level, msg) {
  db.logs.push({ ts: new Date(now()).toISOString(), level, msg }); if (db.logs.length > 600) db.logs.shift(); persist();
}

// ---------- helpers ----------
const money = n => '₹' + Number(n).toLocaleString(on('B14') ? 'en-US' : 'en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function timeText(ts) {
  const d = new Date(ts + db.offsetMs);
  if (on('B33')) return d.toISOString().replace('T', ' ').slice(0, 19);
  return d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }) + ' IST';
}
function b64(o) { return Buffer.from(JSON.stringify(o)).toString('base64url'); }
function sign(payload) { const h = b64({ alg: 'HS256', typ: 'JWT' }), p = b64(payload); return h + '.' + p + '.' + crypto.createHmac('sha256', SECRET).update(h + '.' + p).digest('base64url'); }
function verify(tok) {
  const parts = (tok || '').split('.'); if (parts.length !== 3) return null;
  const sig = crypto.createHmac('sha256', SECRET).update(parts[0] + '.' + parts[1]).digest('base64url');
  if (sig !== parts[2]) return null;
  try { return JSON.parse(Buffer.from(parts[1], 'base64url').toString()); } catch (e) { return null; }
}
function fail(res, status, code, message, extra) {
  const soft = on('B31') && [400, 409, 422].includes(status);
  return res.status(soft ? 200 : status).json(Object.assign({ success: false, error: { code, message } }, extra || {}));
}
const userById = id => db.users.find(u => u.id === id);
const userByMobile = m => db.users.find(u => u.mobile === String(m));
const validMobile = m => /^\d{10}$/.test(m) || (on('B01') && /^\d{9}$/.test(m)) || (on('B02') && /^[a-z0-9]{10}$/i.test(m));
function userView(u) { return { id: u.id, name: u.name, mobile: u.mobile }; }
function txView(t, uid) {
  const out = t.fromId === uid, other = userById(out ? t.toId : t.fromId);
  return { id: t.id, direction: out ? 'DEBIT' : 'CREDIT', counterpartyName: other ? other.name : 'Unknown', counterpartyMobile: other ? other.mobile : null,
    amount: t.amount, amountDisplay: money(t.amount), note: t.note, status: t.status, displayTime: timeText(t.ts) };
}
const userTxns = uid => db.txns.filter(t => t.fromId === uid || t.toId === uid).sort((a, b) => b.ts - a.ts);
const istDay = ts => new Date(ts + db.offsetMs + 19800000).toISOString().slice(0, 10);

// ---------- auth middleware ----------
function gate(req, res, next) {
  if (store.get() && !store.get().builds.length) return res.status(503).json({ success: false, error: { code: 'NO_BUILD', message: 'No build has been deployed to staging yet. Sri will announce it in #releases.' } });
  if (outage()) return res.status(503).json({ success: false, error: { code: 'SERVICE_UNAVAILABLE', message: 'Staging is down for maintenance (503)' } });
  next();
}
function auth(req, res, next) {
  const h = req.headers.authorization || '';
  const p = verify(h.replace(/^Bearer\s+/i, ''));
  if (!p) return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Missing or invalid token' } });
  if (p.exp && now() > p.exp) return res.status(401).json({ success: false, error: { code: 'TOKEN_EXPIRED', message: 'Session expired. Please login again.' } });
  const u = userById(p.sub); if (!u) return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Unknown user' } });
  req.user = u; next();
}
function issue(u) {
  const payload = { sub: u.id, mobile: u.mobile, iat: now() };
  if (!on('B10')) payload.exp = now() + 15 * 60 * 1000;
  return sign(payload);
}

const router = express.Router();
router.use(express.json());
router.use(gate);

router.get('/health', (req, res) => res.json({ status: 'UP', build: build(), offsetMinutes: Math.round(db.offsetMs / 60000), ui: { layout: on('B29') ? 'v1' : 'v2', forms: on('B32') ? 'plain' : 'plain' } }));

// ---- registration ----
router.post('/v1/register/otp', (req, res) => {
  const mobile = String((req.body || {}).mobile || '');
  if (!validMobile(mobile)) return fail(res, 400, 'INVALID_MOBILE', 'Enter a valid 10-digit mobile number');
  if (userByMobile(mobile)) {
    if (on('B03')) { log('ERROR', 'ERROR duplicate key value violates unique constraint "users_mobile_key" Detail: Key (mobile)=(' + mobile + ') already exists.'); return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'could not execute statement; SQL [n/a]; constraint [users_mobile_key]' } }); }
    return fail(res, 409, 'MOBILE_EXISTS', 'This mobile number is already registered');
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  db.otps.push({ mobile, code, createdAt: now(), used: false, attempts: 0 });
  db.sms.unshift({ ts: now(), mobile, text: 'Your Finova OTP is ' + code + '. Valid for 5 minutes. Do not share it.' });
  log('INFO', 'OTP generated for ' + mobile + ' (sms queued)'); persist();
  res.json({ success: true, message: 'OTP sent', expiresInSeconds: 300 });
});
router.post('/v1/register/verify', (req, res) => {
  const { mobile, otp, password, pin } = req.body || {};
  if (!validMobile(String(mobile || ''))) return fail(res, 400, 'INVALID_MOBILE', 'Enter a valid 10-digit mobile number');
  const list = db.otps.filter(o => o.mobile === String(mobile) && !o.used);
  if (!list.length) return fail(res, 400, 'OTP_NOT_FOUND', 'Request an OTP first');
  const latest = list[list.length - 1];
  if (!on('B08') && latest.attempts >= 5) return fail(res, 429, 'TOO_MANY_ATTEMPTS', 'Too many wrong OTP attempts. Request a new OTP.');
  const limit = (on('B04') ? 10 : 5) * 60000;
  const cand = on('B05') ? list.find(o => o.code === String(otp)) : (latest.code === String(otp) ? latest : null);
  if (!cand) { latest.attempts++; persist(); return fail(res, 400, 'OTP_INVALID', 'Incorrect OTP'); }
  if (now() - cand.createdAt > limit) return fail(res, 400, 'OTP_EXPIRED', 'OTP has expired. Request a new one.');
  const pw = String(password || '');
  const minLen = on('B07') ? 7 : 8;
  if (pw.length < minLen || !/[A-Z]/.test(pw) || !/\d/.test(pw) || (!on('B06') && !/[^A-Za-z0-9]/.test(pw)))
    return fail(res, 400, 'WEAK_PASSWORD', 'Password needs min 8 characters with an uppercase letter, a digit and a special character');
  if (!/^\d{4}$/.test(String(pin || ''))) return fail(res, 400, 'INVALID_PIN', 'PIN must be 4 digits');
  if (userByMobile(mobile)) return fail(res, 409, 'MOBILE_EXISTS', 'This mobile number is already registered');
  cand.used = true;
  const u = { id: 'U' + (db.nextUser++), mobile: String(mobile), name: 'Customer ' + String(mobile).slice(-4), password: pw, pin: String(pin), balance: 10000, locked: false, failedPins: 0, createdAt: Date.now() };
  db.users.push(u);
  db.txns.push({ id: 'T' + (db.nextTxn++), fromId: 'BANK', toId: u.id, amount: 10000, note: 'Sign-up bonus', status: 'SUCCESS', type: 'BONUS', ts: now() });
  log('INFO', on('B12') ? 'REGISTER ok mobile=' + mobile + ' password=' + pw + ' pin=' + pin : 'REGISTER ok mobile=' + mobile + ' password=*** pin=***'); persist();
  res.status(201).json({ success: true, token: issue(u), user: userView(u), wallet: { balance: u.balance, balanceDisplay: money(u.balance) } });
});

// ---- login ----
router.post('/v1/login', (req, res) => {
  const { mobile, password } = req.body || {};
  const u = userByMobile(mobile);
  if (!u) return fail(res, 401, 'INVALID_CREDENTIALS', on('B09') ? 'No account found for this mobile number' : 'Invalid mobile or password');
  if (u.locked) return fail(res, 423, 'ACCOUNT_LOCKED', 'Account locked. Contact support.');
  log('INFO', on('B12') ? 'LOGIN attempt mobile=' + mobile + ' password=' + password : 'LOGIN attempt mobile=' + mobile + ' password=***');
  if (u.password !== password) return fail(res, 401, 'INVALID_CREDENTIALS', on('B09') ? 'Incorrect password' : 'Invalid mobile or password');
  res.json({ success: true, token: issue(u), user: userView(u) });
});
router.post('/v1/logout', (req, res) => res.json({ success: true }));

// ---- dashboard ----
router.get('/v1/dashboard', auth, async (req, res) => {
  const u = req.user; const txs = userTxns(u.id);
  if (on('B16') && txs.length > 50) await sleep(2500);
  let bal = u.balance;
  if (on('B34')) { const c = dashCache[u.id]; if (c && Date.now() - c.ts < 60000) bal = c.balance; else dashCache[u.id] = { balance: bal, ts: Date.now() }; }
  const N = on('B13') ? 6 : 5;
  const pending = db.upi.filter(x => x.payerId === u.id && x.status === 'PENDING').map(x => ({ id: x.id, from: (userById(x.requesterId) || {}).name, amount: x.amount, amountDisplay: money(x.amount), note: x.note }));
  const out = { success: true, user: userView(u), balance: bal, balanceDisplay: money(bal), availableBalance: bal, availableDisplay: money(bal),
    lastTransactions: txs.slice(0, N).map(t => txView(t, u.id)), pendingUpiRequests: pending, emptyUpiText: 'No pending requests', syncedAt: timeText(Date.now()) };
  if (!on('B15')) out.emptyText = 'No transactions yet';
  res.json(out);
});
router.get('/v1/transactions', auth, (req, res) => {
  const target = req.query.userId || req.user.id;
  if (target !== req.user.id && !on('B17')) return fail(res, 403, 'FORBIDDEN', 'You cannot view another user\'s transactions');
  res.json({ success: true, userId: target, transactions: userTxns(target).slice(0, Number(req.query.limit) || 50).map(t => txView(t, target)) });
});
router.get('/v1/accounts/:userId/balance', (req, res, next) => (on('B18') ? next() : auth(req, res, next)), (req, res) => {
  const u = userById(req.params.userId); if (!u) return fail(res, 404, 'NOT_FOUND', 'Account not found');
  if (req.user && req.user.id !== u.id) return fail(res, 403, 'FORBIDDEN', 'Not your account');
  res.json({ success: true, userId: u.id, balance: u.balance, balanceDisplay: money(u.balance) });
});
router.get('/v1/receipts/:id', auth, (req, res) => {
  const t = db.txns.find(x => x.id === req.params.id && (x.fromId === req.user.id || x.toId === req.user.id));
  if (!t) return fail(res, 404, 'NOT_FOUND', 'Receipt not found');
  res.json({ success: true, receipt: Object.assign(txView(t, req.user.id), { reference: 'FNV' + t.id.slice(1) + 'X' }) });
});

// ---- transfer ----
async function doTransfer(u, body) {
  const R = (status, code, message, extra) => ({ status, body: Object.assign({ success: false, error: { code, message } }, extra || {}), soft: [400, 409, 422].includes(status) });
  const amount = Number(body.amount), note = body.note == null ? '' : String(body.note), toMobile = String(body.toMobile || ''), pin = String(body.pin == null ? '' : body.pin);
  if (!isFinite(amount) || body.amount === '' || body.amount == null) return R(400, 'INVALID_AMOUNT', 'Enter a valid amount');
  if (amount <= 0 && !on('B30')) return R(400, 'INVALID_AMOUNT', 'Amount must be greater than zero');
  if (amount > 0 && amount < 1 && !on('B19')) return R(400, 'AMOUNT_TOO_LOW', 'Minimum transfer amount is ₹1');
  if (on('B20') ? amount >= 200000 : amount > 200000) return R(422, 'LIMIT_EXCEEDED', 'Maximum ₹2,00,000 per transaction');
  if (note.length > (on('B23') ? 100 : 50)) return R(400, 'NOTE_TOO_LONG', 'Note can be at most 50 characters');
  if (on('B27') && /[&'"<>]/.test(note)) {
    log('ERROR', 'java.lang.NullPointerException: Cannot invoke "String.trim()" at com.finova.transfer.NoteSanitizer.clean(NoteSanitizer.java:41)');
    return { status: 500, body: { success: false, error: { code: 'INTERNAL_ERROR', message: 'java.lang.NullPointerException at com.finova.transfer.NoteSanitizer.clean(NoteSanitizer.java:41)' } } };
  }
  if (!validMobile(toMobile)) return R(400, 'INVALID_MOBILE', 'Enter a valid 10-digit recipient mobile number');
  if (u.locked) return R(423, 'ACCOUNT_LOCKED', 'Account locked after too many wrong PIN attempts');
  const pinOk = on('B28') ? (/^\d+$/.test(pin) && Number(pin) === Number(u.pin)) : pin === u.pin;
  if (!pinOk) {
    u.failedPins++; persist();
    if (!on('B11') && u.failedPins >= 5) { u.locked = true; log('WARN', 'Account locked for ' + u.mobile); return R(423, 'ACCOUNT_LOCKED', 'Account locked after 5 wrong PIN attempts'); }
    return R(401, 'WRONG_PIN', 'Incorrect PIN');
  }
  u.failedPins = 0;
  const to = userByMobile(toMobile);
  if (to && to.id === u.id && !on('B24')) return R(400, 'SELF_TRANSFER', 'You cannot transfer to your own number');
  if (amount > u.balance) return R(422, 'INSUFFICIENT_FUNDS', 'Insufficient balance');
  if (!on('B21')) {
    const today = istDay(now());
    const used = db.txns.filter(t => t.fromId === u.id && t.status === 'SUCCESS' && t.type === 'TRANSFER' && istDay(t.ts) === today).reduce((s, t) => s + t.amount, 0);
    if (used + amount > 500000) return R(422, 'DAILY_LIMIT_EXCEEDED', 'Daily limit of ₹5,00,000 exceeded');
    if (on('B22')) await sleep(150);
  }
  if (!to) {
    if (on('B25')) {
      u.balance = r2(u.balance - amount);
      db.txns.push({ id: 'T' + (db.nextTxn++), fromId: u.id, toId: 'UNKNOWN', amount, note, status: 'FAILED', type: 'TRANSFER', ts: now() }); persist();
      log('ERROR', 'Credit failed: recipient ' + toMobile + ' not found after debit of ' + amount + ' from ' + u.id);
      return { status: 500, body: { success: false, error: { code: 'INTERNAL_ERROR', message: 'Transfer failed' } } };
    }
    return R(404, 'RECIPIENT_NOT_FOUND', 'No active Finova account for this mobile number');
  }
  u.balance = r2(u.balance - amount); to.balance = r2(to.balance + amount);
  const t = { id: 'T' + (db.nextTxn++), fromId: u.id, toId: to.id, amount, note, status: 'SUCCESS', type: 'TRANSFER', ts: now() };
  db.txns.push(t); log('INFO', 'TRANSFER ' + t.id + ' ' + u.mobile + ' -> ' + to.mobile + ' amount=' + amount); persist();
  const v = txView(t, u.id);
  return { status: 201, body: { success: true, receipt: Object.assign(v, { reference: 'FNV' + t.id.slice(1) + 'X', balanceAfter: u.balance, balanceAfterDisplay: money(u.balance) }) } };
}
function send(res, r) { const soft = on('B31') && r.soft; res.status(soft ? 200 : r.status).json(r.body); }
router.post('/v1/transfer', auth, async (req, res) => {
  const u = req.user, b = req.body || {};
  if (on('B26')) return send(res, await doTransfer(u, b));
  const key = req.headers['idempotency-key'] || [u.id, b.toMobile, b.amount, b.note].join('|');
  const e = recent.get(key);
  if (e && Date.now() - e.ts < 3000) { const r = await e.p; res.set('X-Idempotent-Replay', 'true'); return send(res, r); }
  const p = doTransfer(u, b); recent.set(key, { ts: Date.now(), p }); send(res, await p);
});

// ---- UPI (partly built) ----
router.post('/v1/upi/collect', auth, (req, res) => {
  const { payerMobile, amount, note } = req.body || {}; const payer = userByMobile(payerMobile), a = Number(amount);
  if (!payer) return fail(res, 404, 'PAYER_NOT_FOUND', 'Payer is not a Finova customer');
  if (!isFinite(a) || a < 1 || a > 10000) return fail(res, 400, 'INVALID_AMOUNT', 'UPI collect amount must be between ₹1 and ₹10,000');
  const x = { id: 'UPI' + (db.nextUpi++), requesterId: req.user.id, payerId: payer.id, amount: a, note: String(note || ''), status: 'PENDING', ts: now() };
  db.upi.push(x); persist(); res.status(201).json({ success: true, request: x });
});
router.post('/v1/upi/pay/:id', auth, async (req, res) => {
  if (build() < 5) return res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'UPI pay is waiting for the NPCI sandbox contract' } });
  const x = db.upi.find(v => v.id === req.params.id && v.payerId === req.user.id && v.status === 'PENDING');
  if (!x) return fail(res, 404, 'NOT_FOUND', 'No pending request');
  const r = await doTransfer(req.user, { toMobile: userById(x.requesterId).mobile, amount: x.amount, note: 'UPI ' + x.id, pin: req.body && req.body.pin });
  if (r.body.success) { x.status = 'PAID'; persist(); }
  send(res, r);
});

// ---- staging helpers (admin/dev) ----
router.get('/admin/users', (req, res) => res.json({ users: db.users.map(u => ({ id: u.id, mobile: u.mobile, name: u.name, balance: u.balance, locked: u.locked, failedPins: u.failedPins })) }));
router.post('/admin/unlock', (req, res) => { const u = userByMobile((req.body || {}).mobile); if (!u) return res.status(404).json({ error: 'not found' }); u.locked = false; u.failedPins = 0; persist(); res.json({ ok: true }); });
router.post('/admin/credit', (req, res) => { const u = userByMobile((req.body || {}).mobile); if (!u) return res.status(404).json({ error: 'not found' }); u.balance = r2(u.balance + Number(req.body.amount || 0)); persist(); res.json({ ok: true, balance: u.balance }); });
router.post('/admin/generate-txns', (req, res) => {
  const u = userByMobile((req.body || {}).mobile); if (!u) return res.status(404).json({ error: 'not found' });
  const n = Math.min(Number(req.body.count) || 100, 500);
  for (let i = 0; i < n; i++) db.txns.push({ id: 'T' + (db.nextTxn++), fromId: i % 2 ? u.id : 'U1001', toId: i % 2 ? 'U1001' : u.id, amount: 10 + i, note: 'Generated ' + i, status: 'SUCCESS', type: 'TRANSFER', ts: Date.now() - i * 1800000 });
  persist(); res.json({ ok: true, added: n });
});
router.post('/dev/time-shift', (req, res) => { db.offsetMs += (Number((req.body || {}).minutes) || 0) * 60000; persist(); res.json({ ok: true, offsetMinutes: Math.round(db.offsetMs / 60000) }); });
router.post('/dev/time-reset', (req, res) => { db.offsetMs = 0; persist(); res.json({ ok: true }); });
router.get('/dev/sms', (req, res) => res.json({ messages: db.sms.filter(s => !req.query.mobile || s.mobile === req.query.mobile).slice(0, 30).map(s => ({ time: new Date(s.ts + db.offsetMs).toISOString(), mobile: s.mobile, text: s.text })) }));
router.get('/dev/logs', (req, res) => res.json({ logs: db.logs.slice(-300) }));

// ---- OpenAPI / Swagger ----
const openapi = () => ({ openapi: '3.0.3', info: { title: 'Finova API', version: '1.0.0-rc' }, servers: [{ url: '/finova-api' }],
  components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
  paths: {
    '/v1/register/otp': { post: { summary: 'Send OTP', requestBody: ex({ mobile: '9876543210' }), responses: { 200: { description: 'OTP sent' }, 400: { description: 'Invalid mobile' }, 409: { description: 'Mobile exists' } } } },
    '/v1/register/verify': { post: { summary: 'Verify OTP and create account', requestBody: ex({ mobile: '9876543210', otp: '123456', password: 'Abcdef1@', pin: '1234' }), responses: { 201: { description: 'Account created' }, 400: { description: 'Validation error' } } } },
    '/v1/login': { post: { summary: 'Login', requestBody: ex({ mobile: '9000000001', password: 'Test@1234' }), responses: { 200: { description: 'Token' }, 401: { description: 'Invalid credentials' } } } },
    '/v1/dashboard': { get: { summary: 'Account overview', security: [{ bearer: [] }], responses: { 200: { description: 'OK' }, 401: { description: 'Unauthorized' } } } },
    '/v1/transactions': { get: { summary: 'Transaction history', security: [{ bearer: [] }], parameters: [{ name: 'userId', in: 'query', schema: { type: 'string' } }], responses: { 200: { description: 'OK' } } } },
    '/v1/accounts/{userId}/balance': { get: { summary: 'Balance for an account', parameters: [{ name: 'userId', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'OK' } } } },
    '/v1/transfer': { post: { summary: 'Transfer to a Finova mobile number', security: [{ bearer: [] }], requestBody: ex({ toMobile: '9000000001', amount: 100, note: 'Lunch', pin: '4321' }), responses: { 201: { description: 'Success' }, 400: { description: 'Validation' }, 422: { description: 'Limit / funds' } } } },
    '/v1/receipts/{id}': { get: { summary: 'Receipt', security: [{ bearer: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'OK' } } } },
    '/v1/upi/collect': { post: { summary: 'Create UPI collect request', security: [{ bearer: [] }], requestBody: ex({ payerMobile: '9000000001', amount: 500, note: 'Split' }), responses: { 201: { description: 'Created' } } } },
    '/v1/upi/pay/{id}': { post: { summary: 'Pay a UPI request', security: [{ bearer: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], requestBody: ex({ pin: '1234' }), responses: { 200: { description: 'Paid' } } } },
    '/dev/time-shift': { post: { summary: 'STAGING ONLY: move server clock forward', requestBody: ex({ minutes: 6 }), responses: { 200: { description: 'OK' } } } },
    '/dev/sms': { get: { summary: 'STAGING ONLY: SMS inbox', responses: { 200: { description: 'OK' } } } }
  } });
function ex(example) { return { content: { 'application/json': { schema: { type: 'object' }, example } } }; }
router.get('/openapi.json', (req, res) => res.json(openapi()));
router.get('/swagger', (req, res) => res.type('html').send(`<!doctype html><html><head><title>Finova API - Swagger</title><link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css"></head><body><div id="ui"></div><script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script><script>SwaggerUIBundle({url:'/finova-api/openapi.json',dom_id:'#ui'})</script><noscript>Open /finova-api/openapi.json</noscript><p style="font:14px sans-serif;padding:10px">If this page is blank (no internet), read the spec at <a href="/finova-api/openapi.json">/finova-api/openapi.json</a> or the WikiPad API page.</p></body></html>`));

// ---- DataPeek: tiny read-only SQL engine ----
function tables() {
  const hash = p => '$2b$10$' + crypto.createHash('sha256').update('s' + p).digest('hex').slice(0, 40);
  return {
    users: db.users.map(u => ({ id: u.id, mobile: u.mobile, name: u.name, password: on('B35') ? u.password : hash(u.password), pin: '****', balance: u.balance, locked: u.locked ? 1 : 0, failed_pins: u.failedPins, created_at: new Date(u.createdAt).toISOString() })),
    transactions: db.txns.map(t => ({ id: t.id, from_user: t.fromId, to_user: t.toId, amount: t.amount, note: t.note, status: t.status, type: t.type, created_at: new Date(t.ts).toISOString() })),
    otps: db.otps.map(o => ({ mobile: o.mobile, code: o.code, used: o.used ? 1 : 0, attempts: o.attempts, created_at: new Date(o.createdAt).toISOString() })),
    upi_requests: db.upi.map(x => ({ id: x.id, requester: x.requesterId, payer: x.payerId, amount: x.amount, status: x.status, note: x.note })),
    audit_log: db.logs.slice(-200).map(l => ({ ts: l.ts, level: l.level, message: l.msg }))
  };
}
function query(sql) {
  const m = String(sql).trim().replace(/;$/, '').match(/^select\s+(.+?)\s+from\s+(\w+)(?:\s+where\s+(.+?))?(?:\s+order\s+by\s+(\w+)(?:\s+(asc|desc))?)?(?:\s+limit\s+(\d+))?$/i);
  if (!m) return { error: 'Only simple SELECT queries are supported: SELECT cols FROM table [WHERE col = value AND ...] [ORDER BY col [DESC]] [LIMIT n]' };
  const T = tables(); const name = m[2].toLowerCase();
  if (!T[name]) return { error: 'Unknown table ' + name + '. Tables: ' + Object.keys(T).join(', ') };
  let rows = T[name];
  if (m[3]) {
    const conds = m[3].split(/\s+and\s+/i).map(c => c.trim().match(/^(\w+)\s*(=|!=|<>|>=|<=|>|<|like)\s*(.+)$/i));
    if (conds.some(c => !c)) return { error: 'Could not parse WHERE clause' };
    rows = rows.filter(r => conds.every(c => {
      const col = c[1], op = c[2].toLowerCase(), raw = c[3].trim().replace(/^'|'$/g, '');
      if (!(col in r)) return false; const a = r[col], num = !isNaN(raw) && raw !== '' && typeof a === 'number';
      const x = num ? Number(raw) : raw, y = num ? a : String(a);
      if (op === '=') return y == x; if (op === '!=' || op === '<>') return y != x;
      if (op === '>') return y > x; if (op === '<') return y < x; if (op === '>=') return y >= x; if (op === '<=') return y <= x;
      return new RegExp('^' + raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*') + '$', 'i').test(String(a));
    }));
  }
  if (m[4]) { const k = m[4], d = (m[5] || 'asc').toLowerCase() === 'desc' ? -1 : 1; rows = rows.slice().sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * d); }
  if (/^count\(\*\)$/i.test(m[1].trim())) return { columns: ['count'], rows: [{ count: rows.length }] };
  rows = rows.slice(0, m[6] ? Number(m[6]) : 100);
  let cols = m[1].trim() === '*' ? Object.keys(T[name][0] || {}) : m[1].split(',').map(s => s.trim());
  if (cols.some(c => !(T[name][0] && c in T[name][0])) && T[name][0]) return { error: 'Unknown column in: ' + m[1] };
  return { columns: cols, rows: rows.map(r => Object.fromEntries(cols.map(c => [c, r[c]]))) };
}

function init() { loadDb(); }
module.exports = { router, init, resetDb, query, BUGS, isActive, logs: () => db.logs.slice(-300), onFor: n => id => { const b = BUGS.find(x => x.id === id); return !!b && isActive(b, n); } };
