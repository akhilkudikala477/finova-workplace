// Coach panel: progress metrics, feedback, hints, interview practice, export.
const fin = require('./finova');
const jira = require('./jira');
const ai = require('./ai');
const BUGS = fin.BUGS;

const CATS = {
  negative: /(invalid|wrong|incorrect|reject|error|fail|empty|blank|missing|negative)/i,
  boundary: /(boundary|minimum|maximum|\bmin\b|\bmax\b|limit|exactly|just below|just above|2,00,000|200000|500000|50 char|51|\b0\.5\b|expir)/i,
  security: /(token|auth|idor|inject|log|password|session|lock|unauthor|encrypt|hash|permission)/i,
  concurrency: /(double|parallel|concurrent|twice|duplicate|idempot|simultan)/i,
  performance: /(slow|load|performance|response time|latency|seconds)/i,
  usability: /(label|format|message|empty state|responsive|screen|skeleton|₹|rs\.? )/i
};
function foundSet(S) {
  const set = new Set();
  jira.userBugs(S).forEach(i => { if (i.hiddenId && i.resolution !== 'Duplicate') set.add(i.hiddenId); });
  return set;
}
function progress(S) {
  const bugs = jira.userBugs(S), found = foundSet(S), b = S.finovaBuild;
  const seen = BUGS.filter(x => x.introduced <= b);
  const bySev = { Critical: [0, 0], High: [0, 0], Medium: [0, 0], Low: [0, 0] };
  seen.forEach(x => { bySev[x.severity][1]++; if (found.has(x.id)) bySev[x.severity][0]++; });
  const activeUnfound = seen.filter(x => fin.isActive(x, b) && !found.has(x.id));
  const slipped = seen.filter(x => !fin.isActive(x, b) && !found.has(x.id));
  const rejected = bugs.filter(i => ['Cannot Reproduce', 'Not a Bug'].includes(i.resolution)).length;
  const dup = bugs.filter(i => i.resolution === 'Duplicate').length;
  const q = bugs.length ? Math.round(bugs.reduce((s, i) => s + (i.quality || 0), 0) / bugs.length) : 0;
  const stories = ['PROJ-101', 'PROJ-102', 'PROJ-103', 'PROJ-104'].map(id => {
    const tcs = S.tests.filter(t => t.story === id); const cats = Object.keys(CATS).filter(c => tcs.some(t => CATS[c].test(t.title + ' ' + t.steps + ' ' + t.expected)));
    return { story: id, cases: tcs.length, executed: tcs.filter(t => t.result).length, categories: cats };
  });
  return { build: b, day: S.clock.day, bugsReported: bugs.length, validFound: found.size, rejected, duplicates: dup, avgQuality: q,
    bySeverity: Object.fromEntries(Object.entries(bySev).map(([k, v]) => [k, { found: v[0], total: v[1] }])),
    missedActive: activeUnfound.length, missedSlipped: slipped.length, missedByCategory: countBy(activeUnfound.concat(slipped), 'category'),
    testCases: S.tests.length, tcPassed: S.tests.filter(t => t.result === 'Pass').length, tcFailed: S.tests.filter(t => t.result === 'Fail').length, stories,
    chatsSent: S.stats.chatsSent, mailsSent: S.stats.mailsSent, eodDays: Object.keys(S.flags).filter(k => /^eod\d+$/.test(k)).length, decision: S.flags.gonogo || null };
}
function countBy(a, k) { const o = {}; a.forEach(x => o[x[k]] = (o[x[k]] || 0) + 1); return o; }

const HINTS = {
  validation: 'Try inputs the happy path never uses: too short, too long, wrong characters, negative, empty. Compare each one against the acceptance criteria.',
  boundary: 'Take every number in the acceptance criteria (5 minutes, 8 chars, ₹1, ₹2,00,000, ₹5,00,000, 50 chars) and test just below, exactly on, and just above it.',
  security: 'Think like someone who wants to steal money: other users\' ids, calls without a token, tokens that live too long, secrets in logs, what the database stores.',
  concurrency: 'Real users double-tap buttons and open two tabs. What happens when two requests arrive at the same moment?',
  'data-integrity': 'Follow the money. Check balances before and after a failed operation, and check the DB (DataPeek) as well as the screen.',
  performance: 'Try an account with a lot of history (see the Environments page) and time the dashboard call in Postman.',
  ui: 'Read what the screen actually shows against the AC: number formats, empty states, small screens (375px).',
  'api-status': 'Look at the HTTP status codes and error bodies in Postman, not just the message on screen. Do errors return 4xx?',
  accessibility: 'Try the form with a keyboard only, or inspect the markup. Can a screen reader tell what each field is?'
};
function hint(S) {
  const p = progress(S), b = S.finovaBuild;
  const found = foundSet(S); const pool = BUGS.filter(x => fin.isActive(x, b) && !found.has(x.id));
  const cats = countBy(pool, 'category'); let list = Object.keys(cats).sort((a, c) => cats[c] - cats[a]);
  if (!list.length) return 'Nothing obvious left in this build. Now retest fixes, look for regressions in the new build, and write more test cases for the areas the devs changed.';
  const pick = list.find(c => c !== S.coach.lastHintCat) || list[0]; S.coach.lastHintCat = pick; S.coach.hints++;
  return 'Hint (' + pick + '): ' + (HINTS[pick] || HINTS.validation);
}

function feedbackFacts(S) {
  const p = progress(S), bugs = jira.userBugs(S), last = bugs[bugs.length - 1];
  const goods = [], bads = [];
  if (p.testCases >= 8) goods.push('You wrote ' + p.testCases + ' test cases.'); else bads.push('Only ' + p.testCases + ' test case(s) written. Cover each story with positive, negative and boundary cases (aim for 8+ per P0 story).');
  const weak = p.stories.filter(s => s.story !== 'PROJ-104' && s.cases > 0 && s.categories.length < 3);
  if (weak.length) bads.push('Test coverage is narrow for ' + weak.map(s => s.story).join(', ') + ' (categories seen: ' + (weak[0].categories.join(', ') || 'none') + '). Add negative, boundary and security cases.');
  const empty = p.stories.filter(s => s.story !== 'PROJ-104' && s.cases === 0).map(s => s.story);
  if (empty.length) bads.push('No test cases yet for ' + empty.join(', ') + '.');
  if (p.bugsReported === 0) bads.push('You have not raised any bugs yet. Testing finds things, so start exploring with Postman and the Finova web app.');
  else {
    if (p.avgQuality >= 80) goods.push('Your bug reports are well written (average quality ' + p.avgQuality + '/100).'); else bads.push('Average bug quality is ' + p.avgQuality + '/100. Always include steps, expected, actual, environment/build and evidence' + (last && last.missing && last.missing.length ? ' (your latest bug was missing: ' + last.missing.join(', ') + ')' : '') + '.');
    if (p.rejected > 1) bads.push(p.rejected + ' of your bugs were rejected. Check the acceptance criteria and your assumptions before raising.');
    if (p.validFound >= 6) goods.push('You found ' + p.validFound + ' real defects, including ' + (p.bySeverity.Critical.found + p.bySeverity.High.found) + ' Critical/High.');
    if (!p.bySeverity.Critical.found && p.build >= 3) bads.push('No Critical bug found so far. Think about money moving wrongly, security and data integrity.');
  }
  if (p.eodDays < Math.max(1, p.day - 1)) bads.push('You sent EOD status mails on ' + p.eodDays + ' of ' + p.day + ' days. Make this a daily habit, it is how remote work stays visible.');
  else goods.push('Your EOD status mails are consistent.');
  if (p.chatsSent < 5) bads.push('You have barely talked to the team. Ask Sneha about unclear AC, ping Ravi, post in #finova-qa.');
  const miss = Object.entries(p.missedByCategory).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
  if (miss.length) bads.push('Areas where defects are still hiding (categories only): ' + miss.join(', ') + '. Use /hint for guidance.');
  return { p, goods, bads };
}
async function feedback(S) {
  const f = feedbackFacts(S);
  const score = Math.max(30, Math.min(98, 40 + f.goods.length * 10 + Math.round(f.p.avgQuality / 5) + Math.min(f.p.validFound, 10) * 2 - f.bads.length * 3));
  let text = 'Score: ' + score + '/100\n\nWhat you did well:\n' + (f.goods.map(g => '- ' + g).join('\n') || '- Showing up and starting. Keep going.') + '\n\nWhat to improve:\n' + (f.bads.map(g => '- ' + g).join('\n') || '- Nothing major. Try Hard difficulty.');
  if (ai.hasKey() && S.settings.botMode !== 'scripted') {
    const out = await ai.ask('You are a supportive but honest QA mentor. Write a short review (max 10 lines) of a QA engineer\'s work. Do not name specific hidden defects.', [{ role: 'user', content: 'Facts:\n' + JSON.stringify({ progress: f.p, goods: f.goods, improvements: f.bads }) }], 450);
    if (out) text = 'Score: ' + score + '/100\n\n' + out;
  }
  return text;
}

const QUESTIONS = [
  s => s.issues.some(i => i.type === 'bug' && i.reporter === 'akhil') ? 'Tell me about the most serious bug you found in Finova. How did you decide its severity and what evidence did you attach?' : 'How do you decide the severity of a bug in a money-transfer feature? Give an example.',
  () => 'A developer says "cannot reproduce" on your bug. What do you do, step by step?',
  () => 'Walk me through how you would test a money transfer feature. What categories of tests do you design?',
  () => 'The product owner says "we will decide later" about a vague requirement. How do you handle it?',
  () => 'Would you sign off a release with an open High-severity bug? How do you decide and communicate it?',
  () => 'You work remotely. How do you make sure your team and manager can see your work?',
  () => 'What would you automate first in Finova and why? What would you keep manual?',
  () => 'Tell me about a time a bug leaked to production (or could have). How would you prevent it?'
];
function interviewQuestions(S) {
  const asked = S.interview.asked; const rest = QUESTIONS.map((q, i) => i).filter(i => !asked.includes(i));
  const idx = (rest.length >= 5 ? rest : QUESTIONS.map((q, i) => i)).slice(0, 5);
  S.interview.asked = asked.concat(idx).slice(-8);
  return idx.map(i => ({ n: i, q: QUESTIONS[i](S) }));
}
async function interviewAnswer(S, q, answer) {
  const words = answer.trim().split(/\s+/).length, a = answer.toLowerCase(), notes = []; let sc = 2;
  if (words >= 50) sc += 2; else notes.push('Too short. Aim for 60-120 words with a concrete example.');
  if (/(situation|task|when i|in my|at finova|for example|for instance)/.test(a)) sc += 2; else notes.push('Open with the situation or a real example.');
  if (/(i (checked|raised|logged|attached|verified|escalated|tested|asked|wrote|reproduced)|my approach|first|then)/.test(a)) sc += 2; else notes.push('Describe the actions YOU took, in order.');
  if (/(result|outcome|fixed|resolved|so that|because|impact|customer)/.test(a)) sc += 2; else notes.push('End with the result or impact.');
  let text = 'Score: ' + Math.min(10, sc) + '/10' + (notes.length ? '\n- ' + notes.join('\n- ') : '\nGood structure. Add numbers or specifics to make it stronger.');
  if (ai.hasKey() && S.settings.botMode !== 'scripted') {
    const out = await ai.ask('You are a QA interviewer. Rate the answer out of 10 and give 3 concrete improvements in under 8 lines.', [{ role: 'user', content: 'Question: ' + q + '\nAnswer: ' + answer }], 350);
    if (out) text = out;
  }
  return text;
}
function exportMarkdown(S) {
  const p = progress(S); let md = '# QA Portfolio - Finova (practice project)\n\nFictional company and product. Built for QA practice.\n\n';
  md += '## Summary\n- Test cases: ' + p.testCases + '\n- Bugs reported: ' + p.bugsReported + ' (valid ' + p.validFound + ', rejected ' + p.rejected + ')\n- Average bug quality: ' + p.avgQuality + '/100\n- EOD status mails: ' + p.eodDays + '\n\n';
  md += '## Test cases\n' + (S.tests.map(t => '### ' + t.code + ' - ' + t.title + '\nStory: ' + t.story + ' | Priority: ' + t.priority + ' | Result: ' + (t.result || 'not run') + '\nSteps:\n' + t.steps + '\nExpected: ' + t.expected + '\n').join('\n') || '_none_\n');
  md += '\n## Bug reports\n' + (jira.userBugs(S).map(i => '### ' + i.id + ' - ' + i.title + '\nSeverity: ' + i.severity + ' | Status: ' + i.status + (i.resolution ? ' (' + i.resolution + ')' : '') + ' | Build: ' + i.build + '\nSteps: ' + i.steps + '\nExpected: ' + i.expected + '\nActual: ' + i.actual + '\nEnvironment: ' + i.env + '\nDiscussion:\n' + i.comments.map(c => '- ' + c.by + ': ' + c.text).join('\n') + '\n').join('\n') || '_none_\n');
  md += '\n## Status mails sent\n' + (S.mails.filter(m => m.from === 'akhil').map(m => '### ' + m.subject + '\n' + m.body + '\n').join('\n') || '_none_\n');
  return md;
}
module.exports = { progress, hint, feedback, interviewQuestions, interviewAnswer, exportMarkdown, foundSet, CATS };
