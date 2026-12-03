// TrackBoard (Jira-like) logic: bug creation, quality check, developer reactions, retest flow.
const store = require('./store');
const hub = require('./hub');
const fin = require('./finova');
const people = require('./people');
const world = require('./world');
const BUGS = fin.BUGS;
const RANK = { Low: 1, Medium: 2, High: 3, Critical: 4 };
const rand = (a, b) => a + Math.random() * (b - a);

const textOf = i => [i.title, i.description, i.steps, i.expected, i.actual, (i.comments || []).filter(c => c.by === 'akhil').map(c => c.text).join(' ')].join(' ').toLowerCase();

function quality(i) {
  const t = textOf(i), missing = []; let score = 0;
  if ((i.title || '').trim().length >= 15) score += 15; else missing.push('a more descriptive title');
  if (/(\b1[.)]|step|navigate|click|enter|open|send|post|login|register|call)/.test((i.steps || '') + ' ' + (i.description || '')) && ((i.steps || '') + (i.description || '')).length > 30) score += 20; else missing.push('clear steps to reproduce');
  if ((i.expected || '').trim().length >= 8) score += 15; else missing.push('the expected result');
  if ((i.actual || '').trim().length >= 8) score += 15; else missing.push('the actual result');
  if ((i.env || '').trim().length >= 3) score += 10; else missing.push('environment and build');
  if (i.severity) score += 5;
  if ((i.attachments || []).length || /(screenshot|log|response|request|curl|postman|status \d{3}|\{.*\}|http\/|evidence|payload)/.test(t)) score += 20; else missing.push('evidence (request/response, log line or screenshot)');
  return { score, missing };
}
function matchHidden(S, i) {
  const t = textOf(i); let best = null;
  for (const b of BUGS) {
    const sh = (b.strong || []).filter(k => t.includes(k.toLowerCase())).length, kw = (b.kw || []).filter(k => t.includes(k.toLowerCase())).length;
    if (sh >= 1 || kw >= (b.min || 4)) { const sc = sh * 3 + kw; if (!best || sc > best.sc) best = { bug: b, sc }; }
  }
  return best && best.bug;
}
const BY_DESIGN = [
  [/otp.*(log|sms inbox|visible|shown on)/, 'The OTP shows in the SMS inbox on staging by design, there is no real SMS gateway here.'],
  [/(time.?shift|time.?travel)/, 'The time-shift helper is a staging-only tool, it is not part of the product.'],
  [/(10,?000.*(balance|bonus)|sign.?up bonus)/, 'The ₹10,000 sign-up balance is a staging convenience, it is documented on the Environments page.']
];

function addComment(S, issue, by, text) {
  const c = { id: Date.now() + '' + Math.floor(Math.random() * 99), by, text, sim: world.simNow(), ts: Date.now() };
  issue.comments.push(c); issue.updatedAt = Date.now(); store.save();
  hub.broadcast({ type: 'issue', id: issue.id });
  if (by !== 'akhil') world.toast('Comment on ' + issue.id, (people.byId(by) || {}).name + ': ' + text.slice(0, 70), { app: 'board', issue: issue.id });
  return c;
}
function setStatus(S, issue, status, resolution, by) {
  const old = issue.status;
  issue.history.push({ at: world.simNow(), by: by || 'system', change: 'status ' + old + ' -> ' + status + (resolution ? ' (' + resolution + ')' : '') });
  issue.status = status; issue.resolution = resolution || null; issue.updatedAt = Date.now(); store.save(); hub.broadcast({ type: 'issue', id: issue.id });
}
const tone = {
  priya: { ask: m => 'Not enough to work with. Missing: ' + m + '. Add it and I will look.', ok: n => 'Reproduced on build ' + n + '. Good catch, taking it.' },
  rahul: { ask: m => 'Hmm, works on my machine 😅 Can you add: ' + m + '?', ok: n => 'Okay, reproduced on build ' + n + ', my bad. Will fix.' },
  karthik: { ask: m => 'Sorry, I could not reproduce from this. Could you add: ' + m + '?', ok: n => 'Oh no, yes I can see it on build ' + n + '. Sorry! Fixing now.' },
  ananya: { ask: m => 'Could you add: ' + m + '? I need it to compare against the design.', ok: n => 'Confirmed on build ' + n + ', it deviates from the design. I will fix it.' },
  mohit: { ask: m => 'Not clear what is wrong. Add: ' + m + '.', ok: n => 'Ugh fine, reproduced on build ' + n + '. Will fix.' }
};
const T = d => tone[d] || tone.priya;

function ownerFor(i, bug) {
  if (bug && bug.owner) { if (/mobile|android|flutter/.test(textOf(i)) && bug.category === 'ui') return 'mohit'; return bug.owner; }
  const t = textOf(i);
  if (/mobile|android|flutter/.test(t)) return 'mohit';
  if (/ui|screen|button|layout|format|css|label/.test(t)) return 'ananya';
  return 'rahul';
}
function reply(S, issue, dev, text, delay) { setTimeout(() => { if (!S.issues.includes(issue)) return; addComment(S, issue, dev, text); }, delay == null ? rand(14000, 40000) : delay); }

// Called on creation and when Akhil comments/edits; decides how the team reacts.
function evaluate(S, issue) {
  const q = quality(issue); issue.quality = q.score; issue.missing = q.missing;
  const build = S.finovaBuild, bug = matchHidden(S, issue);
  const dev = ownerFor(issue, bug), T_ = T(dev), diff = S.settings.difficulty;
  issue.assignee = dev;
  if (q.score < 60) {
    setStatus(S, issue, 'To Do', 'Needs Info', dev);
    return reply(S, issue, dev, T_.ask(q.missing.slice(0, 3).join(', ')) + ' (Quality ' + q.score + '/100)');
  }
  if (!bug) {
    const bd = BY_DESIGN.find(r => r[0].test(textOf(issue)));
    if (bd) { setStatus(S, issue, 'Done', 'Not a Bug', dev); return reply(S, issue, dev, bd[1]); }
    issue.attempts = (issue.attempts || 0) + 1;
    if (issue.attempts === 1) { setStatus(S, issue, 'To Do', 'Needs Info', dev); return reply(S, issue, dev, 'I cannot reproduce this on build ' + build + ' with these steps. Can you add the exact request/response and the time so I can check the logs? Also re-check the acceptance criteria.'); }
    setStatus(S, issue, 'Done', 'Cannot Reproduce', dev);
    return reply(S, issue, dev, 'Still cannot reproduce. Closing as Cannot Reproduce for now. If you have a reliable repro, reopen with the evidence and show Meera.');
  }
  const dup = S.issues.find(x => x !== issue && x.type === 'bug' && x.hiddenId === bug.id && x.resolution !== 'Cannot Reproduce' && x.resolution !== 'Needs Info' && !(x.status === 'Done' && x.resolution === 'Fixed'));
  const regress = S.issues.find(x => x !== issue && x.type === 'bug' && x.hiddenId === bug.id && x.status === 'Done' && x.resolution === 'Fixed');
  if (dup) { issue.hiddenId = bug.id; setStatus(S, issue, 'Done', 'Duplicate', dev); return reply(S, issue, dev, 'Duplicate of ' + dup.id + '. Please add details there if something is missing.'); }
  if (!fin.isActive(bug, build)) {
    setStatus(S, issue, 'To Do', 'Needs Info', dev);
    return reply(S, issue, dev, 'This passes for me on build ' + build + '. Which build did you see it on? It may have been fixed already.');
  }
  if (diff === 'hard' && !issue.pushed && Math.random() < .35 && !(issue.attachments || []).length) {
    issue.pushed = true; setStatus(S, issue, 'To Do', 'Needs Info', dev);
    return reply(S, issue, dev, 'Cannot reproduce this at my end. Attach a screenshot or the raw request/response and I will look again.');
  }
  issue.hiddenId = bug.id;
  let txt = regress ? 'This is a regression of ' + regress.id + ', reproduced on build ' + build + '. Sorry, my change brought it back. Fixing again.' : T_.ok(build);
  if (issue.severity && RANK[issue.severity] - RANK[bug.severity] >= 2) txt += ' I would rate it ' + bug.severity + ' though, not ' + issue.severity + ', the impact is limited. We can discuss in triage.';
  else if (issue.severity && RANK[issue.severity] - RANK[bug.severity] <= -2) txt += ' I think this is worse than ' + issue.severity + '. Please review the severity.';
  issue.severityDev = bug.severity;
  setStatus(S, issue, 'In Progress', null, dev);
  reply(S, issue, dev, txt);
}

function createBug(S, d) {
  const id = 'PROJ-' + S.nextIssue++;
  const issue = { id, type: 'bug', title: d.title || '', description: d.description || '', steps: d.steps || '', expected: d.expected || '', actual: d.actual || '', env: d.env || 'staging, build ' + S.finovaBuild,
    severity: d.severity || 'Medium', priority: d.priority || 'P1', status: 'To Do', resolution: null, reporter: 'akhil', assignee: null, labels: d.labels || [], story: d.story || null,
    attachments: d.attachments || [], comments: [], history: [{ at: world.simNow(), by: 'akhil', change: 'created' }], build: S.finovaBuild, createdSim: world.simNow(), createdAt: Date.now(), updatedAt: Date.now(), points: null };
  S.issues.push(issue); store.save(); hub.broadcast({ type: 'issue', id });
  evaluate(S, issue); return issue;
}
function onUserComment(S, issue, text) {
  addComment(S, issue, 'akhil', text);
  if (issue.type === 'bug' && issue.resolution && ['Needs Info', 'Cannot Reproduce'].includes(issue.resolution)) evaluate(S, issue);
}
function onStatusChange(S, issue, to, was) {
  if (issue.type !== 'bug') return;
  const dev = issue.assignee || 'rahul';
  if (to === 'Done' && was === 'In QA') { issue.resolution = 'Fixed'; issue.closedBuild = S.finovaBuild; return; }
  if (to === 'Done' && was !== 'In QA' && !issue.resolution) {
    reply(S, issue, 'meera', 'Why is this closed without a verified fix? Please retest on the current build and add the result in a comment.', 8000);
  }
  if (to === 'To Do' && ['Cannot Reproduce', 'Not a Bug', 'Duplicate'].includes(was)) {
    issue.resolution = 'Needs Info'; issue.attempts = 1;
    return reply(S, issue, dev, 'Reopened, okay. Add the evidence in a comment and I will check again.');
  }
  if (to === 'In Progress' && was === 'In QA') { // reopened after retest
    const bug = BUGS.find(b => b.id === issue.hiddenId);
    if (bug && fin.isActive(bug, S.finovaBuild)) return reply(S, issue, dev, 'Reopened. Reproduced, will look again.');
    issue.resolution = 'Needs Info';
    return reply(S, issue, dev, 'It passes for me on build ' + S.finovaBuild + '. Can you share the request/response from your retest?');
  }
}
function onBuild(S, n) {
  S.issues.filter(i => i.type === 'bug' && i.hiddenId && ['In Progress', 'To Do'].includes(i.status) && !['Needs Info', 'Cannot Reproduce', 'Duplicate', 'Not a Bug'].includes(i.resolution)).forEach((i, k) => {
    const bug = BUGS.find(b => b.id === i.hiddenId); if (!bug) return;
    const dev = i.assignee || bug.owner;
    if (bug.fixedIn != null && n >= bug.fixedIn) { setStatus(S, i, 'In QA', null, dev); reply(S, i, dev, 'Fixed in build ' + n + '. Please retest and close or reopen.', 4000 + k * 1500); }
    else if (bug.fixedIn == null && n >= 6) {
      if (RANK[bug.severity] <= 2) reply(S, i, dev, 'Not fixing this one for 1.0. Moving to backlog as post-launch. Please agree on severity.', 6000 + k * 1500);
      else reply(S, i, dev, 'This needs a design change and about two days. We should discuss it at go/no-go, it should not ship silently.', 6000 + k * 1500);
    }
  });
}
const openBugCount = S => S.issues.filter(i => i.type === 'bug' && i.reporter === 'akhil' && i.status !== 'Done').length;
const userBugs = S => S.issues.filter(i => i.type === 'bug' && i.reporter === 'akhil');
const openBySeverity = (S, sevs) => userBugs(S).filter(i => i.status !== 'Done' && sevs.includes(i.severityDev || i.severity));

module.exports = { createBug, evaluate, addComment, setStatus, onUserComment, onStatusChange, onBuild, openBugCount, userBugs, openBySeverity, quality, matchHidden, RANK };
