// The "story": scheduled events (mails, chats, builds, outages, meetings), meeting engine, requirement knowledge base.
const store = require('./store');
const hub = require('./hub');
const people = require('./people');
const world = require('./world');
const lines = require('./lines');
const S = () => store.get();
const P = id => (people.byId(id) || { name: id }).name;
const rand = (a, b) => a + Math.random() * (b - a);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const jira = () => require('./jira');
const coach = () => require('./coach');

// ---------------------------------------------------------------- knowledge base (requirement clarifications)
const KB = [
  { who: ['sneha','arjun','rajesh'], re: /otp.*(resend|new otp|again|second|old|previous|invalidat)|(resend|new).*otp/i, ans: { sneha: 'Good catch, the AC is silent here. Decision: only the latest OTP is valid, a new OTP invalidates the earlier one. I am adding it to PROJ-101 now.', arjun: 'Sneha will confirm, but obviously only the newest one should work.', rajesh: 'Security requirement: a new OTP supersedes the previous one. Only one active OTP per mobile.' } },
  { who: ['sneha','rajesh','priya'], re: /otp.*(attempt|wrong|retry|brute|limit|lock)|wrong otp/i, ans: { sneha: 'Not in the AC, but the security note says 5 wrong OTP attempts and then the user must request a new OTP. I will add it to the story.', rajesh: 'Architecture requires a retry cap of 5 per OTP. Beyond that: HTTP 429 and a new OTP must be requested.', priya: 'Cap is 5 attempts per OTP per the security design. Return 429 after that.' } },
  { who: ['sneha','rajesh','priya'], re: /(token|session|jwt).*(expire|expiry|timeout|valid|lifetime)|(expire|expiry|timeout).*(token|session)/i, ans: { sneha: 'Session timeout is a security design item. Ask Dr. Menon.', rajesh: 'Tokens expire after 15 minutes. After that the API must return 401 with TOKEN_EXPIRED. The spec says so.', priya: 'Access tokens: 15 minutes. After that 401 TOKEN_EXPIRED.' } },
  { who: ['sneha','arjun','rajesh','priya'], re: /(daily|per day|5,?00,?000).*(limit|cap|reset|day|midnight|ist|time ?zone)|day boundary|which day/i, ans: { sneha: 'The daily cap is per calendar day in IST and resets at midnight IST. Only SUCCESSFUL transfers count. I will make the AC explicit.', arjun: 'Daily limit is a regulatory thing, Sneha has the exact rule.', rajesh: 'Per IST calendar day. Failed transfers do not count. The check and the debit must be atomic.', priya: 'IST calendar day, successful transfers only. The check and debit should be atomic, yes.' } },
  { who: ['sneha','arjun'], re: /(available balance).*(balance)|difference between (available )?balance/i, ans: { sneha: 'For Release 1.0 both are the same value. They diverge only when UPI holds are introduced later. Both must be shown.', arjun: 'Same number for now, we show both because the design has both.' } },
  { who: ['sneha','ananya','arjun'], re: /note.*(special|character|symbol|emoji|allowed|accept|format|&|apostrophe)|(special|symbol).*note/i, ans: { sneha: 'Not specified in the AC. Decision: letters, digits, spaces and common punctuation including & and apostrophes must be accepted. Emojis are out of scope. Max 50 characters.', ananya: 'UI allows 50 characters. Whether special characters are allowed is a Sneha decision.', arjun: 'Notes are a nice-to-have, just do not let it break the transfer.' } },
  { who: ['sneha','priya','rahul'], re: /(own|same|self|myself).*(number|account|mobile)|transfer to (self|myself)/i, ans: { sneha: 'Transfers to your own number are not allowed. Error: "You cannot transfer to your own number".', priya: 'Self-transfer is rejected with a 400. It is in the BRD.', rahul: 'Self transfer should be blocked, yes, per the BRD.' } },
  { who: ['sneha','arjun','rajesh','priya'], re: /pin.*(lock|wrong|attempt|fail|unlock)|(lock|locked).*(account|pin)/i, ans: { sneha: 'After 5 consecutive wrong PINs the account locks. Unlocking is through support or the admin page. The wrong-PIN counter resets after a correct PIN.', arjun: 'Five wrong PINs then locked. Support unlocks.', rajesh: 'Lockout after 5 consecutive wrong PINs. Locked accounts get 423.', priya: 'Five wrong PINs, then 423 ACCOUNT_LOCKED. Counter resets on success.' } },
  { who: ['sneha','arjun'], re: /(mobile|number).*(start|6|7|8|9|prefix|first digit)|indian number|country code/i, ans: { sneha: 'Real Indian mobiles start with 6, 7, 8 or 9, but the AC only says 10 digits. Let me check with Arjun.', arjun: 'Just 10 digits for 1.0. We will tighten it later.' } },
  { who: ['sneha','arjun','priya','rahul'], re: /(decimal|paise|fraction|0\.5|0\.50|minimum|₹1\b|min amount)/i, ans: { sneha: 'Minimum is ₹1.00. Amounts are limited to 2 decimal places. Anything below ₹1 is rejected.', arjun: 'Minimum is one rupee, that is the rule.', priya: 'Reject below 1.00. Amount is a decimal with 2 places.', rahul: 'Minimum is ₹1, anything lower must be a 400.' } },
  { who: ['sneha','ananya','arjun'], re: /(empty state|no transactions|new user).*(text|message|show)|what.*empty/i, ans: { sneha: 'Empty state text: "No transactions yet" and "No pending requests". Please check the design in Figma.', ananya: 'Design shows "No transactions yet" with an illustration.' } },
  { who: ['sneha','ananya'], re: /(indian|lakh|comma|grouping|format).*(amount|currency|inr|₹)|1,23,456/i, ans: { sneha: 'INR must use Indian digit grouping: ₹1,23,456.78. It is in AC 5 of PROJ-102.', ananya: 'We use the Indian grouping, as in the design spec.' } },
  { who: ['sneha','arjun','priya'], re: /(sign.?up|welcome).*(bonus|balance)|10,?000/i, ans: { sneha: 'The ₹10,000 starting balance exists only on staging for testing. Production wallets start at zero.', arjun: 'Staging convenience only, production starts at zero.', priya: 'Staging only. It is a config flag.' } },
  { who: ['sneha','arjun','vikram'], re: /(upi|collect).*(scope|include|test|sprint|ready)|prof?-?104/i, ans: { sneha: 'PROJ-104 is not yours this sprint. The API contract with the NPCI sandbox is not final. You can test what is there, but do not raise bugs on unfinished parts.', arjun: 'UPI is stretch for this release, focus on 101 to 103.', vikram: 'PROJ-104 is at risk of spilling to Sprint 2. Do not spend much time on it.' } },
  { who: ['sneha','arjun','priya','rajesh'], re: /(double|twice|duplicate).*(tap|click|submit|debit|transfer)|idempoten/i, ans: { sneha: 'Not explicitly in the AC, but a user must never be debited twice for one action. I will add it.', priya: 'Transfers should be idempotent per request. We use an Idempotency-Key header.', rajesh: 'Duplicate submissions must be idempotent. Duplicate debit is a Critical defect by definition.' } },
  { who: ['sneha','arjun','rahul'], re: /(leading zero|pin.*0|0123)/i, ans: { sneha: 'PIN is 4 digits and is a string, not a number. Leading zeros are valid.', rahul: 'PIN is stored as a string, leading zeros allowed.' } }
];
function clarify(text, botId) {
  if (WORK_RE.test(text) && botId !== 'akhil') return workBrief(botId).slice(0, 3).join(' ');
  for (const k of KB) if (k.re.test(text) && k.ans[botId]) return k.ans[botId];
  return null;
}
function factsFor(botId) {
  const s = S(), f = [];
  f.push('Staging accounts (password Test@1234): 9000000001 PIN 1234, 9000000002 PIN 4321, 9000000003 (₹100), 9000000004 (120 txns), 9000000005 (empty). Docs are in WikiPad.');
  KB.filter(k => k.ans[botId]).forEach(k => f.push('- ' + k.ans[botId]));
  if (botId !== 'akhil') { try { f.push('- Your current work (explain it when asked): ' + workBrief(botId).slice(0, 3).join(' ')); } catch (e) {} }
  if (botId === 'arjun') f.push('- Launch 15 Dec is fixed. Investors are watching. Prefer short, vague answers.');
  if (botId === 'sri') f.push('- Staging is "Finova Web" in the dock; API under /finova-api. Builds come from develop via Jenkins (BuildBot CI). Currently on build ' + s.finovaBuild + '.');
  if (botId === 'ravi') f.push('- Seeded accounts and Postman collection are in ApiPad / Environments wiki. Retest every fix on the new build.');
  return f.join('\n');
}

// ---------------------------------------------------------------- mail replies with real checks
function mailSpecial(mail, to, s) {
  const t = (mail.subject + ' ' + mail.body).toLowerCase();
  if (/(eod|status)/.test(mail.subject.toLowerCase())) {
    s.flags['eod' + s.clock.day] = 1; store.save();
    const has = k => new RegExp(k, 'i').test(mail.body), miss = [];
    if (!has('done|completed|finished|worked on')) miss.push('what you completed');
    if (!has('progress|ongoing|working on|in-progress')) miss.push('what is in progress');
    if (!has('block|risk|issue|dependency|none')) miss.push('blockers/risks (write "none" if none)');
    if (!has('tomorrow|plan|next')) miss.push('plan for tomorrow');
    const open = jira().userBugs(s).filter(i => i.status !== 'Done').length;
    let body = 'Hi Akhil,\n\nThanks for the update.';
    if (miss.length) body += ' It is missing: ' + miss.join(', ') + '. I read these every evening and I want the same four parts each day.';
    else body += ' Good structure, clear and easy to read.';
    if (s.tests.length === 0 && s.clock.day <= 2) body += ' I do not see test cases in TestVault yet. I need them for PROJ-101 before the refinement.';
    if (open > 6) body += ' You have ' + open + ' open bugs. Please make sure each has a severity argument ready for triage.';
    return body + '\n\nRegards,\nMeera';
  }
  if (/test case|test plan|review/.test(t) && to === 'meera') {
    const tc = s.tests.length;
    return 'Hi Akhil,\n\nI looked at TestVault. You have ' + tc + ' test case(s). ' + (tc < 8 ? 'That is thin for three P0 stories, please add more.' : 'Volume is fine.') + ' Use "Request Review" on a story and I will check coverage of negative, boundary and security cases.\n\nRegards,\nMeera';
  }
  return null;
}
function reviewTests(s, story) {
  const tcs = s.tests.filter(t => t.story === story); const C = coach().CATS;
  const cats = Object.keys(C).filter(c => tcs.some(t => C[c].test(t.title + ' ' + t.steps + ' ' + t.expected)));
  const miss = Object.keys(C).filter(c => !cats.includes(c) && (story !== 'PROJ-102' || !['concurrency'].includes(c)));
  const weak = tcs.filter(t => (t.expected || '').trim().length < 8 || /works? (fine|properly)|as expected|correctly\b/i.test(t.expected));
  let txt = story + ': ' + tcs.length + ' test case(s) reviewed. ';
  if (!tcs.length) return txt + 'Nothing to review yet. Write cases first, positive and negative.';
  txt += 'Covered: ' + (cats.join(', ') || 'only basic flows') + '. ';
  if (miss.length) txt += 'Missing: ' + miss.join(', ') + '. Think about limits, expiry, retries and what a malicious user would try. ';
  if (weak.length) txt += weak.length + ' case(s) have vague expected results ("works properly" is not a result). ';
  if (tcs.length < 8) txt += 'Aim for 8+ cases for a P0 story. ';
  if (!miss.length && !weak.length && tcs.length >= 8) txt += 'Solid. Approved.';
  return txt.trim();
}

// ---------------------------------------------------------------- what each person is working on (calls and chat)
const WORK_RE = /(what (are|r) you (working|doing)|what('s| is| are) (your|ur) (work|task|status|progress|plan)|(explain|tell|walk|brief|update|share|give).{0,30}(work|task|progress|status)|your (work|tasks?|status|progress)|what have you (been )?(doing|done)|how('s| is) your (work|sprint))/i;
const queueOf = (s, id) => s.issues.filter(i => i.type === 'bug' && i.assignee === id && i.status !== 'Done' && i.reporter === 'akhil');
const workOf = (s, id) => s.issues.filter(i => i.type !== 'bug' && i.assignee === id && i.status !== 'Done');
const listIssues = (a, n) => a.slice(0, n || 3).map(i => i.id + ', ' + i.title).join('; ');
function workBrief(id) {
  const s = S(), b = s.finovaBuild, day = s.clock.day, mine = workOf(s, id), q = queueOf(s, id), prog = coach().progress(s);
  const nb = EVENTS.filter(e => e.type === 'build' && !s.fired[e.id]).sort((a, c) => a.day - c.day || a.min - c.min)[0];
  const open = jira().userBugs(s).filter(i => i.status !== 'Done').length;
  const tasks = mine.length ? 'On the board I own ' + listIssues(mine, 3) + '.' : 'Nothing big is assigned to me on the board right now.';
  const qline = q.length ? 'I also have ' + q.length + (q.length > 1 ? ' bugs' : ' bug') + ' from you in my queue: ' + listIssues(q, 3) + '.' : 'I have no open bugs from you at the moment.';
  const nextBuild = nb ? 'The next build, number ' + nb.n + ', is planned for day ' + nb.day + ' around ' + world.fmtMin(nb.min) + '.' : 'The release candidate is already out.';
  const done = s.onboarding.filter(o => o.done).length;
  const B = {
    meera: ['I am responsible for the quality of Release 1.0. We are on day ' + day + ', staging runs build ' + b + ', and the launch is on the fifteenth of December.',
      'From QA I can see ' + prog.bugsReported + ' bugs raised by you and ' + prog.testCases + ' test cases. ' + (open ? 'You have ' + open + ' bugs still open, and I want each of them ready for the Tuesday triage.' : 'Your bug list is empty, and that worries me on a banking app.'),
      'My focus is the go or no-go meeting. I will ask you for open Critical and High bugs, regression results and a clear recommendation backed by evidence.'],
    ravi: ['I am running regression for onboarding and the dashboard, and I look after the Postman collection and the seeded test accounts. The domain rules I watch most are limits, expiry times and what happens to money when something fails.',
      'Test data on staging is messy because test-finova-01 is still not ready. Accounts 9000000001 to 9000000005 are the stable ones. ' + nextBuild,
      'When a new build lands I run a ten minute smoke first, register, login, dashboard and one transfer, and only then go deeper.'],
    sneha: ['I own the requirements for PROJ-101 to 103. I keep the acceptance criteria current and I record every decision on the story, so nothing lives only in chat.',
      'Recent decisions: only the latest OTP is valid, five wrong OTP attempts end that OTP, the daily cap follows the Indian calendar day, and notes must accept ampersands and apostrophes. PROJ-104 is waiting for the NPCI contract.',
      'If something is not in the acceptance criteria it is not in this sprint. Ask me in writing on the story and I will answer there.'],
    arjun: ['My job is the outcome, a launch on the fifteenth with the investors happy. The three P0 stories are registration, dashboard and transfer, and UPI is a stretch.',
      'I am also handling the partner bank. They are watching speed and security closely, so I will lean on QA for a straight answer on risk.',
      'Details I leave to Sneha and the team. I just need to know whether something blocks the launch.'],
    vikram: ['I run the sprint. ' + s.issues.filter(i => i.status === 'To Do').length + ' items are To Do, ' + s.issues.filter(i => i.status === 'In Progress').length + ' in progress, ' + s.issues.filter(i => i.status === 'In QA').length + ' in QA and ' + s.issues.filter(i => i.status === 'Done').length + ' done.',
      'My priorities are unblocking people, keeping builds on a schedule, and protecting the team from late scope changes. ' + nextBuild,
      'If you are blocked for more than an hour, tell me and I will chase whoever is needed.'],
    rajesh: ['I own the architecture. Spring Boot services sit behind an API gateway, PostgreSQL runs on RDS, and everything is containerised on EKS.',
      'The security rules are fixed. Tokens live fifteen minutes, OTP retries are capped, secrets never reach the logs, the daily limit check and the debit must be atomic, and transfers must be idempotent.',
      'Any change to the API contract comes through me. I expect precise reports that cite the spec.'],
    priya: ['I lead backend. Right now I am reviewing pull requests, working on rate limiting for the auth endpoints, and looking at the dashboard query for customers with long histories.',
      tasks + ' ' + qline,
      'Send me the request, the response and the log line. With those I can usually reproduce within minutes.'],
    rahul: ['I build the registration and transfer services, OTP handling, limits and the transfer flow itself. ' + tasks,
      qline + ' ' + (q.length ? 'I will pick them up in order of severity.' : ''),
      'Tell me the build number and the exact input and I will look right away.'],
    karthik: ['I am on the UPI collect and pay APIs and the Swagger documentation. The NPCI sandbox contract keeps changing, so that part is slow. ' + tasks,
      qline,
      'I am still learning, so if my explanation is unclear please ask again, I do not mind.'],
    ananya: ['I build the web UI, the dashboard, the transfer screen, empty states and number formatting. ' + tasks,
      qline + ' Design is final in Figma, so I match it exactly.',
      'For UI bugs, please send a screenshot and the screen width.'],
    mohit: ['I build the Flutter app, mostly the dashboard and the UPI intent. ' + tasks,
      qline,
      'I sync with the API whenever it changes, so please announce contract changes in the dev channel.'],
    fatima: ['I design the screens. The receipt screen is final, the transfer flow is final, and I am holding the system consistent.',
      'Every late change costs me about a day and costs QA a recheck of every screen, so I ask everyone to stop changing things before freeze.',
      'I am happy to walk you through any screen in Figma.'],
    sri: ['I own the environments, Jenkins and access. Staging is on build ' + b + (s.outage ? ', but it is down right now and I am working on it.' : ' and is healthy.') + ' test-finova-01 with seeded data is still in progress.',
      nextBuild,
      'If you see a 503 or a strange environment problem, tell me the time and I will check the logs.'],
    pooja: ['I handle your onboarding. You have completed ' + done + ' of ' + s.onboarding.length + ' checklist items in the people portal' + (s.assetSigned ? ', and your asset form is signed.' : ', and your asset form is still unsigned.'),
      'I also look after leave, payroll forms and policies.', 'Tell me if anything is missing and I will chase IT.'],
    it: ['I handle laptops, VPN, email and access. Raise a ticket in the people portal and I will pick it up.', 'For VPN problems, share the error text and your asset tag.']
  };
  const out = (B[id] || ['I am working on my tasks for Release 1.0. ' + tasks]).slice(); out.push('Want me to go deeper on any of that?'); return out;
}
const PICKUP = {
  meera: 'Meera here. Go ahead, Akhil.', ravi: 'Hey Akhil, Ravi. What is up?', sneha: 'Hi Akhil, Sneha speaking.', arjun: 'Hey, I have only a few minutes. What is it?', vikram: 'Hi Akhil, Vikram. Need something unblocked?',
  rajesh: 'Rajesh Menon speaking.', priya: 'Priya here. Quickly please.', rahul: 'Hey Akhil! Rahul here.', karthik: 'Hi Akhil! Karthik here, how can I help?', ananya: 'Hi Akhil, Ananya here.',
  mohit: 'Yeah, Mohit. Tell me.', fatima: 'Hi Akhil, Fatima here.', sri: 'Sri here. Go ahead.', pooja: 'Hi Akhil! Pooja here, how can I help?', it: 'IT Support, Dev speaking. What is the problem?'
};
function nameTokens(id) { return P(id).replace(/["'.]/g, ' ').split(/\s+/).filter(w => w.length > 2 && w.toLowerCase() !== 'dr').map(w => w.toLowerCase()); }
function callScript(opts, s) {
  const ids = opts.with, first = ids[0], multi = ids.length > 1, st = world.statusOf(first);
  const sc = [{ ring: 2600 }, { who: first, text: (st === 'away' ? 'I am at lunch, but go ahead, a quick one. ' : '') + (PICKUP[first] || 'Hi Akhil, ' + P(first).split(' ')[0] + ' here.') }];
  if (multi) ids.slice(1).forEach(id => sc.push({ who: id, text: (id === 'ravi' ? 'Joined. Hey all.' : 'Hi, ' + P(id).split(' ')[0] + ' here, I just joined.') }));
  sc.push({ who: first, text: multi ? 'We are all here. Ask any of us by name, or ask what everyone is working on.' : 'Ask me anything, or ask what I am working on right now.' }, { pause: 1 });
  return { title: multi ? 'Huddle: ' + ids.map(i => P(i).split(' ')[0]).join(', ') : 'Call with ' + P(first), agenda: [multi ? 'Group huddle' : 'Voice call'], script: sc, noTimeout: true, kind: 'call' };
}

// ---------------------------------------------------------------- meetings
const WITH = { standup: ['vikram','meera','ravi','rahul','karthik','ananya','priya','sri','mohit'], intro: ['meera'], kt: ['sneha','ravi'], refine: ['sneha','arjun','priya','meera','vikram'], triage: ['vikram','meera','rahul','priya','ananya','karthik','mohit'], checkin: ['meera'], review: ['arjun','vikram','meera','priya','ananya','sneha'], retro: ['vikram','meera','ravi','rahul','ananya','priya'], gonogo: ['arjun','meera','priya','vikram','rajesh','sri'] };
const SLIDES_KT = [
  { title: 'Finova - what are we building?', lines: ['Digital bank for retail customers (neo-bank + UPI + wallet)', 'Web + Flutter mobile + REST API', 'Release 1.0 "First Public Launch" - 15 Dec 2026', 'Code freeze: 11 Dec'] },
  { title: 'Customer journey', lines: ['1. Register with mobile number + OTP', '2. Set password and 4-digit PIN, wallet auto-created', '3. See dashboard: balance, last 5 transactions, UPI requests', '4. Send money to another Finova number with PIN', '5. Receipt for both sides'] },
  { title: 'PROJ-101 Registration', lines: ['10-digit unique mobile, 6-digit OTP, 5 minute expiry', 'Password: min 8, 1 uppercase, 1 digit, 1 special', 'No partial account on failure'] },
  { title: 'PROJ-102 Dashboard', lines: ['Balance + available balance, last 5 transactions', 'Pending UPI requests, empty states, skeleton loading', 'INR format with Indian grouping: ₹1,23,456.78'] },
  { title: 'PROJ-103 Money transfer', lines: ['Recipient mobile, amount ₹1 to ₹2,00,000 per transaction', '₹5,00,000 per day cap', 'Note up to 50 chars, PIN to confirm', 'Failure = no debit. Success = both get receipts'] },
  { title: 'Environments & tools', lines: ['Staging: Finova Web + /finova-api (Swagger)', 'OTP -> SMS inbox, logs -> LogScope, DB -> DataPeek', 'Test accounts on the WikiPad Environments page', 'Jira board = TrackBoard, test cases = TestVault'] }
];
function buildMeeting(mid, s, opts) {
  const d = s.clock.day, prog = coach().progress(s), bugs = jira().userBugs(s);
  const M = {
    call: () => callScript(opts, s),
    custom: () => require('./meetings').scriptFor(opts.um, s),
    standup: () => {
      const up = { rahul: ['Working on OTP and transfer limits for 101 and 103. No blockers.', 'Fixing review comments on transfer. Waiting for Priya on the limits logic.', 'Bug fixes from QA, then the PIN lock work.'], karthik: ['UPI collect API, the sandbox contract is still changing, a bit blocked.', 'Swagger examples and the dashboard query, almost done.', 'Fixing a few small bugs. Sorry, slow yesterday!'], ananya: ['Dashboard skeleton and formatting. No blockers.', 'Responsive fixes for the transfer screen.', 'Polishing the empty states.'], priya: ['Code reviews and rate limiting for auth endpoints.', 'Performance look at the dashboard query.', 'Security hardening, will pick up QA bugs after.'], sri: ['Setting up test-finova-01. Builds go out from develop after the nightly.', 'Jenkins is stable. Next build planned today.', 'Working on the environment. Staging stays up unless I say otherwise.'], mohit: ['Flutter screens for dashboard. Will sync with API changes.', 'Biometric spike on hold, the UPI intent is first.', 'Mobile build is ready for the next API build.'], ravi: ['Regression pack for onboarding, helping Akhil with data.', 'Updating regression cases for the new build.', 'Exploratory on transfer, nothing blocking.'] };
      const pickU = k => up[k][(d + k.length) % up[k].length];
      const sc = [{ who: 'vikram', text: d === 1 ? 'Morning everyone. Quick standup. First, we have a new joiner in QA today, Akhil Kudikala. Akhil, say hi and a line about yourself.' : 'Morning all. Standup. Updates in two lines please. Rahul, you first.' }];
      if (d === 1) sc.push({ pause: 1 }, { who: 'meera', text: 'Welcome Akhil. He owns QA for onboarding, dashboard and transfer. Be kind to him in code reviews and bug replies 🙂' }, { who: 'rahul', text: 'Welcome! Ping me anytime. Just send the request and response with your bugs, saves time.' }, { who: 'priya', text: 'Welcome. Logs are your friend, always attach them.' }, { who: 'ananya', text: 'Hi Akhil! For UI bugs, add the screen size and a screenshot please.' }, { who: 'mohit', text: 'Hey.' }, { who: 'vikram', text: 'Great. Sprint 1 is in flight, launch 15 Dec. Updates tomorrow onwards. Thanks everyone.' });
      else {
        ['rahul','ananya','priya','sri','mohit','ravi'].forEach(k => sc.push({ who: k, text: pickU(k) }));
        if (d === 7) sc.splice(2, 0, { who: 'karthik', text: 'I am on leave today, sorry, posting async: UPI API and Swagger done, handover note is in the board.' });
        else sc.push({ who: 'karthik', text: pickU('karthik') });
        sc.push({ who: 'vikram', text: 'Akhil, yesterday, today, blockers?' }, { pause: 1 }, { who: 'vikram', text: 'Thanks. If something is blocked, tell me now, not at 4 PM.' });
        const open = bugs.filter(i => i.status !== 'Done').length;
        if (open > 0 && d > 2) sc.push({ who: 'meera', text: 'Akhil, you have ' + open + ' open bug(s). Please keep them updated. Devs, please respond to your tickets before lunch.' });
      }
      return { title: 'Daily Standup', agenda: ['Yesterday / today / blockers'], script: sc };
    },
    intro: () => ({ title: '1:1 Intro with Meera', agenda: ['Product', 'How we run QA', 'Ground rules', 'First tasks'], script: [
      { who: 'meera', text: 'Akhil, good. Let us not waste time. Three things today. One, the product. Finova is a digital bank. Launch is Dec 15, we are in Sprint 1. You own QA for the onboarding, dashboard and money-transfer workstream. Ravi is your context buddy.' },
      { who: 'meera', text: 'Two, how we run. Two-week sprints, builds drop on develop. You test and raise bugs in TrackBoard with steps, expected vs actual, environment, severity and evidence. Vague bugs get bounced back. Developers triage in the Tuesday bug meeting and you defend your bugs there.' },
      { who: 'meera', text: 'If a dev says cannot reproduce, you come to me with evidence before it gets marked invalid.' },
      { who: 'meera', text: 'Three, the ground rule. I do not want you to just find what is broken. I want what is broken and would make a customer angry. Ask questions when requirements are fuzzy. That is a good tester, not a slow one.' },
      { who: 'meera', text: 'Test data: no seeded environment yet, Sri is setting up test-finova-01. Use staging and your own accounts. Write first test cases today and put them in TestVault by EOD. Questions?' }, { pause: 1 },
      { who: 'meera', text: 'Good. Also come to the product walkthrough at 11:30 with Sneha. We have the investor advisory board demo tomorrow, so I need you sharp.' }] }),
    kt: () => ({ title: 'Product Walkthrough (KT) with Sneha', agenda: ['Product & users', 'Customer journey', 'Sprint 1 stories', 'Environments & tools'], slides: SLIDES_KT, script: [
      { who: 'sneha', slide: 0, text: 'Hi Akhil. I will walk you through the product. Finova is a digital bank for retail customers. Web, mobile and API. Release 1.0 is the first public launch on 15 December. Code freeze is 11 December.' },
      { who: 'sneha', slide: 1, text: 'The customer journey: register with a mobile number and OTP, set a password and PIN, land on the dashboard, and send money to another Finova number. Both sides get receipts.' }, { pause: 1 },
      { who: 'sneha', slide: 2, text: 'PROJ-101, registration. Ten digit unique mobile, six digit OTP with five minute expiry, password policy, and no partial account on failure.' },
      { who: 'sneha', slide: 3, text: 'PROJ-102, the dashboard. Balance, available balance, last five transactions, pending UPI requests, empty states, and the Indian number format.' },
      { who: 'sneha', slide: 4, text: 'PROJ-103, transfers. ₹1 minimum, ₹2,00,000 per transaction and ₹5,00,000 per day. Note up to 50 characters. PIN to confirm. On failure the money must not leave the account.' }, { pause: 1 },
      { who: 'ravi', slide: 5, text: 'Tools: Finova Web and the API are on staging. OTPs land in the SMS inbox. Logs are in LogScope and the DB in DataPeek, read only. Accounts are on the Environments wiki page.' },
      { who: 'sneha', slide: 5, text: 'Anything unclear in the AC, write it as a question on the story. I will answer in writing. Any questions now?' }, { pause: 1 },
      { who: 'sneha', text: 'Good. Start with PROJ-101 test cases. We refine tomorrow at 11.' }] }),
    refine: () => ({ title: 'Sprint 1 Backlog Refinement', agenda: ['PROJ-101 open points', 'PROJ-102', 'PROJ-103', 'PROJ-104 spillover'], script: [
      { who: 'vikram', text: 'Refinement time. Sneha, take us through the stories. Akhil, this is where you flag unclear acceptance criteria.' },
      { who: 'sneha', text: 'PROJ-101 first. Any questions on the AC?' }, { pause: 1 },
      { who: 'arjun', text: 'Let us not over-engineer registration. The AC is fine for 1.0, we can decide later on the edge cases.' },
      { who: 'priya', text: 'We need decisions on OTP retries and token lifetime though. I do not want to guess in code.' },
      { who: 'sneha', text: 'PROJ-102 and 103. Questions, Akhil?' }, { pause: 1 },
      { who: 'meera', text: 'Akhil, what is the biggest risk you see in these three stories?' }, { pause: 1 },
      { who: 'vikram', text: 'PROJ-104 will probably spill to Sprint 2, the NPCI contract is moving. QA: do not spend time there. Thanks all.' }] }),
    triage: () => {
      const open = bugs.filter(i => i.status !== 'Done' || (i.resolution && ['Cannot Reproduce','Not a Bug','Duplicate'].includes(i.resolution)));
      const sc = [{ who: 'vikram', text: 'Bug triage. We go through Akhil\'s open bugs one by one. Akhil defends, dev responds, Meera decides.' }];
      if (!bugs.length) sc.push({ who: 'meera', text: 'Akhil, I see no bugs in TrackBoard. Build ' + s.finovaBuild + ' has been on staging for days. What have you been testing? Be honest.' }, { pause: 1 }, { who: 'priya', text: 'Not complaining, but zero bugs on a banking app is not a good sign.' });
      open.slice(0, 5).forEach(i => {
        const dev = i.assignee || 'rahul', bug = require('./finova').BUGS.find(b => b.id === i.hiddenId);
        sc.push({ who: 'vikram', text: i.id + ': ' + i.title + '. Severity ' + i.severity + ', status ' + i.status + (i.resolution ? ' (' + i.resolution + ')' : '') + '. Akhil?' }, { pause: 1 });
        if (i.resolution === 'Cannot Reproduce' || i.resolution === 'Needs Info') sc.push({ who: dev, text: 'I could not reproduce this with the steps provided. Which build and what exact data?' }, { who: 'meera', text: 'Akhil, did you attach the request and response? If yes, I back you. If not, that is on you.' });
        else if (bug && i.severity !== bug.severity) sc.push({ who: dev, text: 'Fair bug, but I see it as ' + bug.severity + ', not ' + i.severity + '.' }, { who: 'meera', text: 'Akhil, justify your severity with customer impact. What is the worst case?' }, { pause: 1 });
        else sc.push({ who: dev, text: bug ? 'Agreed, I can reproduce it. I will take it.' : 'I will check it.' }, { who: 'meera', text: 'Good. Fix and send it back to QA.' });
      });
      sc.push({ who: 'vikram', text: 'That is it. Devs, update your tickets today. Thanks.' });
      return { title: 'Bug Triage (Tuesday)', agenda: ['Open bugs', 'Severity', 'Cannot reproduce / disputes'], script: sc };
    },
    checkin: () => {
      const sc = [{ who: 'meera', text: 'Mid-sprint check-in. Casual, but I want honest answers. How are you finding it so far, and where do you feel stuck?' }, { pause: 1 },
        { who: 'meera', text: 'Estimates. If I ask you to do a full regression of PROJ-101 to 103 on a new build, how long, and why?' }, { pause: 1 }];
      const v = coach().progress(s);
      sc.push({ who: 'meera', text: 'My view: you have raised ' + v.bugsReported + ' bugs with an average quality of ' + v.avgQuality + ' out of 100, and written ' + v.testCases + ' test cases. ' + (v.avgQuality >= 80 ? 'Your bug reports are good, keep that standard.' : 'Bug quality needs work: always steps, expected, actual, environment and evidence.') });
      if (v.eodDays < v.day - 2) sc.push({ who: 'meera', text: 'You missed EOD mails on some days. When we are remote, that mail is how I know what you did. Please make it daily.' });
      sc.push({ who: 'meera', text: 'What do you want from me, anything blocking your growth here? Be direct.' }, { pause: 1 }, { who: 'meera', text: 'Noted. Good. Keep going, and use the Coach feedback to check yourself. Thanks.' });
      return { title: 'Mid-sprint Check-in with Meera', agenda: ['How it is going', 'Estimates', 'Feedback'], script: sc };
    },
    review: () => ({ title: 'Sprint Review & Demo', agenda: ['Demo', 'QA status', 'Open risks'], script: [
      { who: 'vikram', text: 'Sprint review. Arjun, Ananya will demo the flows on build ' + s.finovaBuild + '.' },
      { who: 'ananya', text: 'Demoing registration, dashboard and transfer on staging now.' },
      { who: 'arjun', text: 'Looks good. QA, what is the quality status? Keep it short, are we on track for the 15th?' }, { pause: 1 },
      { who: 'meera', text: 'We will give the full picture at the go/no-go. Akhil, please have your numbers ready: open Critical and High bugs, verified stories, regression status.' },
      { who: 'sneha', text: 'Stories 101, 102 and 103 are functionally complete. 104 moves to Sprint 2.' }] }),
    retro: () => ({ title: 'Sprint Retrospective', agenda: ['What went well', 'What to improve', 'Actions'], script: [
      { who: 'vikram', text: 'Retro time. What went well this sprint? Akhil, you are new, your outside view is gold.' }, { pause: 1 },
      { who: 'rahul', text: 'Bugs with logs attached were fixed fast. Please keep that.' },
      { who: 'priya', text: 'Improve: builds arriving late and test data missing. Let us agree on a build schedule.' },
      { who: 'vikram', text: 'And what should we improve, Akhil? Process, communication, anything.' }, { pause: 1 },
      { who: 'meera', text: 'Action: QA to get seeded data on test-finova-01, devs to announce builds by 11 AM. Good retro, thanks.' }] }),
    gonogo: () => {
      const hid = require('./finova').BUGS, b = s.finovaBuild, found = coach().foundSet(s);
      const mine = bugs.filter(i => i.status !== 'Done');
      const crit = mine.filter(i => ['Critical', 'High'].includes(i.severityDev || i.severity));
      return { title: 'Release Readiness / Go-No-Go', agenda: ['Quality status', 'Open Critical/High', 'Decision'], script: [
        { who: 'vikram', text: 'Go/no-go for Release 1.0. Candidate build is ' + b + '. Meera, QA status please.' },
        { who: 'meera', text: 'Akhil prepared QA status. Akhil, give us the numbers: open Critical and High bugs, what is verified, and what is risky.' }, { pause: 1 },
        { who: 'meera', text: 'For the record, TrackBoard shows ' + mine.length + ' open bug(s) from QA, ' + crit.length + ' of them Critical or High. Test cases: ' + s.tests.length + ', ' + s.tests.filter(t => t.result === 'Pass').length + ' passed, ' + s.tests.filter(t => t.result === 'Fail').length + ' failed.' },
        { who: 'arjun', text: 'We cannot slip the 15th. Investors are expecting it. Can we ship with known issues and patch after launch?' },
        { who: 'rajesh', text: 'No Critical security defects may ship. That is a non-negotiable architecture requirement.' },
        { who: 'priya', text: 'Engineering can fix issues in two days if needed, but that moves the date.' },
        { who: 'vikram', text: 'QA owns the recommendation. Akhil, Go or No-Go, and why? After you speak, choose your recommendation with the buttons.' }, { pause: 1 }, { decision: 1 }] };
    }
  };
  const m = M[mid](); m.id = mid; m.with = (opts && opts.with) || m.with || WITH[mid] || ['meera']; return m;
}

let chain = Promise.resolve(), runId = 0;
function snapshot() { const l = S().live; return l && { id: l.id, title: l.title, with: l.with, agenda: l.agenda, slides: l.slides || null, slide: l.slide || 0, transcript: l.transcript, kind: l.kind || 'meeting', over: l.over, waiting: !!l.waiting, decision: !!l.decision, started: l.startedAt }; }
function pushLine(who, text, slide) { const l = S().live; if (!l) return; const line = { who, text, ts: Date.now() }; l.transcript.push(line); if (slide != null) l.slide = slide; hub.broadcast({ type: 'meetLine', line, slide: l.slide || 0 }); store.save(); }
async function speak(me, who, text, slide) {
  if (me !== runId || !S().live) return false;
  hub.broadcast({ type: 'meetTyping', who });
  await sleep(1200 + text.length * 22);
  if (me !== runId || !S().live) return false;
  pushLine(who, text, slide); return true;
}
async function play(me, m) {
  const l = S().live;
  for (const step of m.script) {
    if (me !== runId || !S().live) return;
    if (step.ring) { hub.broadcast({ type: 'meetRing', who: m.with[0] }); await sleep(step.ring); continue; }
    if (step.pause) { l.waiting = true; l.waitUntil = Date.now() + (m.noTimeout ? 1e12 : 80000); hub.broadcast({ type: 'meetWait', on: true }); let t = 0; while (l.waiting && me === runId && S().live && Date.now() < l.waitUntil) await sleep(400); if (me !== runId || !S().live) return; if (l.waiting) { l.waiting = false; hub.broadcast({ type: 'meetWait', on: false }); await speak(me, m.with[0], 'We are short on time, let us take that offline.'); } continue; }
    if (step.decision) { l.decision = true; hub.broadcast({ type: 'meetDecision' }); return; }
    if (!(await speak(me, step.who, step.text, step.slide))) return;
    await sleep(500);
  }
  if (S().live && me === runId && m.kind !== 'call') { hub.broadcast({ type: 'meetDone' }); }
}
function startMeeting(mid, opts) {
  const s = S(); if (s.live && !s.live.over) endMeeting(true);
  const m = buildMeeting(mid, s, opts); runId++; const me = runId;
  s.live = { id: mid, title: m.title, with: m.with, agenda: m.agenda, slides: m.slides || null, slide: 0, transcript: [], over: false, waiting: false, startedAt: Date.now(), day: s.clock.day, userLines: 0, kind: m.kind || 'meeting' };
  if (m.kind !== 'call') s.flags['att_' + mid + '_' + s.clock.day] = 1; store.save(); hub.broadcast({ type: 'meetStart', live: snapshot() });
  play(me, m); return snapshot();
}
function userSay(text) {
  const s = S(), l = s.live; if (!l || l.over) return;
  pushLine('akhil', text); l.userLines++; s.stats.chatsSent++;
  const was = l.waiting; l.waiting = false; hub.broadcast({ type: 'meetWait', on: false });
  const me = runId;
  chain = chain.then(async () => {
    if (me !== runId || !S().live) return;
    const topic = lines.topic(text); let who = l.with[0];
    if (/\b(requirement|criteria|ac\b|scope|story|clarif|spec)/i.test(text) && l.with.includes('sneha')) who = 'sneha';
    else if (topic === 'req' && l.with.includes('sneha')) who = 'sneha';
    else if (topic === 'bug' && l.with.includes('priya')) who = 'priya';
    else if (/\b(priorit|date|launch|ship|investor)/i.test(text) && l.with.includes('arjun')) who = 'arjun';
    else if (/\b(build|environment|staging|deploy)/i.test(text) && l.with.includes('sri')) who = 'sri';
    else if (l.with.includes('meera') && topic !== 'req') who = 'meera';
    if (l.id === 'kt' && who === 'meera') who = 'sneha';
    if (l.id === 'standup' && !was) who = 'vikram';
    const low = text.toLowerCase(), addressed = l.with.find(id => nameTokens(id).some(t => new RegExp('\\b' + t + '\\b').test(low)));
    if (addressed) who = addressed; if (l.kind === 'call' && l.with.length === 1) who = l.with[0];
    if (WORK_RE.test(text)) { const asked = l.kind === 'call' && l.with.length > 1 && /\b(everyone|all of you|each)\b/i.test(text) ? l.with : [who]; for (const w of asked) for (const part of workBrief(w)) { if (!(await speak(me, w, part))) return; await sleep(250); } return; }
    // in meetings the person who owns the topic answers if they are in the room
    try { const own = require('./brain').ownerFor(text); if (own && l.with.includes(own) && !addressed && l.kind !== 'call') who = own; } catch (e) {}
    const reply = await world.compose(who, text, { kind: 'chat', ch: 'meet:' + l.id + ':' + who, transcript: l.transcript.slice(-8).map(x => P(x.who) + ': ' + x.text).join('\n') });
    await speak(me, who, reply);
  });
}
function endMeeting(silent) {
  const s = S(), l = s.live; if (!l || l.over) return; l.over = true; runId++;
  const first = l.with[0], lines_ = l.transcript.filter(x => x.who !== 'akhil').slice(0, 14), mine = l.transcript.filter(x => x.who === 'akhil');
  const body = 'Hi all,\n\nMinutes of "' + l.title + '" (Day ' + l.day + ').\n\nAttendees: Akhil, ' + l.with.map(P).join(', ') + '\nAgenda: ' + (l.agenda || []).join('; ') + '\n\nKey points:\n' + lines_.map(x => '- ' + P(x.who) + ': ' + x.text).join('\n') + '\n\nQuestions/inputs from Akhil:\n' + (mine.map(x => '- ' + x.text).join('\n') || '- (none)') + '\n\nAction items: owners please update TrackBoard.\n\nRegards,\n' + P(first);
  if (l.kind !== 'call') world.sendMail({ from: first, subject: 'Minutes: ' + l.title, body });
  store.save(); hub.broadcast({ type: 'meetEnd' });
  setTimeout(() => { if (S().live && S().live.over) { S().live = null; store.save(); } }, 2000);
  return true;
}
function decide(decision) {
  const s = S(), l = s.live; if (!l || l.id !== 'gonogo') return false;
  const b = s.finovaBuild, active = require('./finova').BUGS.filter(x => require('./finova').isActive(x, b));
  const hi = active.filter(x => ['Critical', 'High'].includes(x.severity)), found = coach().foundSet(s);
  const leaked = hi.filter(x => !found.has(x.id));
  s.flags.gonogo = { decision, hiOpen: hi.length, leaked: leaked.map(x => x.id), day: s.clock.day }; store.save();
  l.decision = false;
  const me = runId; const L = [];
  if (decision === 'GO') {
    if (leaked.length) L.push(['arjun', 'Good. Go it is, thank you QA. Let us ship.'], ['meera', 'Decision noted: GO. I hope you are sure about quality. Everyone, launch prep starts now.']);
    else L.push(['arjun', 'Great, go.'], ['meera', 'Decision noted: GO. Evidence is on the table, I am fine with it.']);
  } else {
    if (hi.length) L.push(['arjun', 'I do not love it, but I hear you. Meera, what do we need to move?'], ['meera', 'No-Go is the right call if Critical or High defects are open. Priya, scope a two-day fix.'], ['rajesh', 'Agreed. No Critical defects may ship.']);
    else L.push(['arjun', 'Hmm. Are you sure? The numbers look fine to me, and the date is fixed.'], ['meera', 'No-Go needs a concrete reason, a named open Critical or High defect with evidence. Do you have one? In the future bring it to the meeting.'], ['priya', 'From engineering, I am fine to ship.']);
  }
  L.push(['vikram', 'Decision recorded. Minutes will follow. Thanks all.']);
  chain = chain.then(async () => { for (const [w, t] of L) await speak(me, w, t); hub.broadcast({ type: 'meetDone' }); });
  return true;
}

// ---------------------------------------------------------------- events
const mtg = (id, day, min, mid, dur) => ({ id, day, min, type: 'meeting', mid, dur: dur || 30 });
const EVENTS = [
  { id: 'd1-hr-mail', day: 1, min: 9 * 60 + 28, type: 'mail', from: 'pooja', subject: 'Welcome aboard, Akhil! - Day 1 schedule', body: 'Hi Akhil,\n\nGlad to have you on board. Your laptop and access credentials (Jira, GitHub, VPN, Postman, BrowserStack) will be ready by 10 AM. IT is installing the Finova-secure image as we speak.\n\nYour schedule today:\n10:00 AM  Daily standup (video on)\n10:30 AM  Intro meeting with Meera Kapoor (QA Lead, your manager)\n11:30 AM  Product walkthrough with Sneha (BA) + product KT\n1:00 PM   Lunch (team treat, poll is in #random)\n2:00 PM   Set up your machine, repo and the build\n4:00 PM   EOD status mail to Meera\n\nPlease complete the checklist in PeopleDesk (sign the asset form, acknowledge policies). Slack handles: @meera.kapoor, @ravi.prasad\n\nWelcome to Finova! 🚀\n- Pooja' },
  { id: 'd1-pre', day: 1, min: 9 * 60 + 45, type: 'chats', list: [['finova-dev', 'vikram', 'Morning all. Standup at 10:00 sharp. Akhil, welcome! You are on video. Meera will intro you.'], ['finova-dev', 'meera', '@akhil.k morning. See you at standup, then 10:30 in my office. Bring questions, lots of them.', 4000], ['finova-dev', 'ravi', '@akhil.k hey. If you get lost today, ping me. Also: coffee is terrible on our floor, bring your own ☕', 8000]] },
  mtg('m-standup-1', 1, 10 * 60, 'standup', 20),
  { id: 'd1-it', day: 1, min: 10 * 60 + 5, type: 'mail', from: 'it', subject: 'Laptop handover - Ticket IT-2231', body: 'Hi Akhil,\n\nYour laptop (asset tag FNV-LT-0457) is ready at the IT desk, 3rd floor. Please collect it, check that it boots, and sign the asset form in PeopleDesk (Onboarding tab).\n\nVPN profile and Slack invite will follow by mail.\n\nThanks,\nDev, IT Support' },
  { id: 'd1-pooja', day: 1, min: 10 * 60 + 8, type: 'chat', ch: 'dm:pooja', from: 'pooja', text: 'Hi Akhil! 😊 Please sign the asset form and acknowledge the policies in PeopleDesk when you get a minute. Let me know once done!' },
  { id: 'd1-intro', day: 1, min: 10 * 60 + 15, type: 'fn', fn: s => {
    world.postMessage('general', 'meera', 'Team, please welcome Akhil Kudikala, our new QA engineer. He will own QA for onboarding, dashboard and transfer in Finova. @akhil.k is in #finova-dev and #finova-qa. Be nice 🙂');
    [['ravi', 'Welcome Akhil! 🎉'], ['sneha', 'Welcome to the team, Akhil. I will see you in the product walkthrough.'], ['rahul', 'Welcome Akhil! 👋'], ['ananya', 'Hi Akhil, welcome!'], ['vikram', 'Welcome aboard Akhil 🚀'], ['priya', 'Welcome.'], ['karthik', 'Welcome Akhil!! 😄'], ['pooja', 'Welcome Akhil! 🌸']].forEach((x, i) => setTimeout(() => world.postMessage('general', x[0], x[1]), 3500 + i * 5000 + Math.random() * 3000));
  } },
  { id: 'd1-email-slack', day: 1, min: 10 * 60 + 20, type: 'mail', from: 'it', subject: 'Your accounts: email, Slack, VPN, Jira', body: 'Hi Akhil,\n\nAccess is ready:\n- Email: akhil.kudikala@finova.example (you are using it now)\n- Slack: invite accepted, you are in #general, #finova-dev, #finova-qa, #standup, #releases, #random\n- VPN: profile finova-vpn-hyd (credentials in PeopleDesk > Onboarding)\n- Jira (TrackBoard), GitHub (CodeHub), Postman (ApiPad), BrowserStack: single sign-on\n\nIf anything fails, raise a ticket in PeopleDesk.\n\nThanks,\nDev, IT Support' },
  mtg('m-intro-1', 1, 10 * 60 + 30, 'intro', 30),
  mtg('m-kt-1', 1, 11 * 60 + 30, 'kt', 45),
  { id: 'd1-lunch', day: 1, min: 12 * 60 + 55, type: 'fn', fn: s => world.postMessage('random', 'pooja', '🍛 Team lunch is on the company today! Vote for where, we leave at 1:00 PM.', { poll: { q: 'Lunch today?', options: [{ t: 'Biryani place', votes: ['ravi', 'rahul', 'karthik'] }, { t: 'South Indian thali', votes: ['ananya', 'sneha'] }, { t: 'Pizza', votes: ['mohit'] }, { t: 'Salad bar', votes: [] }] } }) },
  { id: 'd1-ravi-lunch', day: 1, min: 13 * 60 + 5, type: 'chat', ch: 'random', from: 'ravi', text: 'Akhil, biryani. Trust me 😄' },
  { id: 'd1-sri', day: 1, min: 14 * 60, type: 'chat', ch: 'dm:sri', from: 'sri', text: 'Hi Akhil, Sri here (DevOps). For the build: staging is "Finova Web" in your dock and the API is under /finova-api, Swagger at /finova-api/swagger. Seeded accounts are on the WikiPad Environments page. test-finova-01 is not ready yet. Ping me for anything.' },
  { id: 'd1-build1', day: 1, min: 14 * 60 + 20, type: 'build', n: 1, notes: ['PROJ-101 registration with OTP (first cut)', 'PROJ-102 dashboard (first cut)', 'PROJ-103 transfer by mobile number', 'PROJ-104 UPI collect (API only, pay not ready)'], commits: ['a1b2c3 feat(auth): OTP registration', 'd4e5f6 feat(dashboard): account overview', '78a9b0 feat(transfer): transfer by mobile number', 'c1d2e3 chore: swagger examples'] },
  { id: 'd1-ravi-docs', day: 1, min: 15 * 60, type: 'fn', fn: s => {
    world.botSay('dm:ravi', 'ravi', 'Akhil, sharing the QA process docs. Open WikiPad: "QA Onboarding Guide", "Bug Report Template" and "Test Strategy". Test case template is in Drive. Also the Postman collection is in ApiPad.', 2500);
    world.sendMail({ from: 'ravi', subject: 'QA process docs + test case template', body: 'Hi Akhil,\n\nStart here:\n1. WikiPad > QA Onboarding Guide\n2. WikiPad > Bug Report Template\n3. Drive > Test case template\n4. ApiPad > Collection (seed tokens)\n\nTip: write test cases from the acceptance criteria, then add what the AC does NOT say.\n\n- Ravi' });
  } },
  { id: 'd1-eod', day: 1, min: 16 * 60, type: 'mail', from: 'meera', subject: 'Please send your EOD status', body: 'Akhil,\n\nPlease send your EOD status mail by 5 PM: Done, In progress, Blockers/risks, Plan for tomorrow. Also put your first test cases for PROJ-101 in TestVault.\n\nRefinement tomorrow at 11:00 and the investor advisory board demo at 3 PM, so I will need you available.\n\nMeera' },
  { id: 'd1-wrap', day: 1, min: 18 * 60 + 15, type: 'fn', fn: s => world.toast('End of Day 1', 'Send your EOD status mail if you have not, then use "Next day" in the clock menu.') },

  { id: 'd2-mail', day: 2, min: 9 * 60 + 30, type: 'mail', from: 'meera', subject: 'Day 2: refinement 11:00, investor demo 15:00', body: 'Akhil,\n\nToday: standup 10:00, refinement 11:00 (bring your AC questions), investor advisory board demo 15:00 (Arjun may ask QA for a quick confirmation of the flows on staging).\n\nMeera' },
  mtg('m-refine-2', 2, 11 * 60, 'refine', 45),
  { id: 'd2-arjun', day: 2, min: 14 * 60 + 30, type: 'chats', list: [['finova-qa', 'arjun', '@akhil.k can you quickly confirm the transfer flow works end to end on staging? Demo at 3. Just yes or no please.']] },
  { id: 'd2-react', day: 2, min: 15 * 60 + 20, type: 'chat', ch: 'finova-dev', from: 'arjun', text: 'Demo went well. Investors liked the dashboard. Thanks team 🙏' },
  { id: 'd2-eod', day: 2, min: 16 * 60 + 30, type: 'chat', ch: 'dm:meera', from: 'meera', text: 'EOD mail please. And have your test cases in TestVault, I will review them tomorrow.' },

  { id: 'd3-build2', day: 3, min: 11 * 60, type: 'build', n: 2, notes: ['Fix: duplicate registration now returns 409', 'Fix: password minimum length', 'Fix: negative and sub-rupee amounts rejected', 'Fix: empty-state text, note length, transactions count'], commits: ['f1a2b3 fix: duplicate mobile -> 409', 'c4d5e6 fix: password length', '9a8b7c fix: amount validation', '1d2e3f fix(ui): empty states'] },
  { id: 'd3-change', day: 3, min: 15 * 60, type: 'chats', list: [['finova-dev', 'arjun', 'Team, small change from the business: UPI collect max should be ₹10,000 per request and a "Request money" button on the dashboard. Sneha will update the story. Should not take long.'], ['finova-dev', 'sneha', 'Updating PROJ-104 now. Please note this is scope change, not part of the original sprint commitment. Vikram, flagging it.', 5000], ['finova-dev', 'vikram', 'Noted. Arjun, if this goes in something else comes out. Let us discuss at standup.', 9000]] },
  { id: 'd3-fatima', day: 3, min: 16 * 60, type: 'chat', ch: 'finova-dev', from: 'fatima', text: 'FYI design for the receipt screen is final in Figma. Please no more changes before freeze 🙏' },
  mtg('m-triage-4', 4, 14 * 60 + 30, 'triage', 40),
  { id: 'd4-argue', day: 4, min: 10 * 60 + 45, type: 'chats', list: [['finova-dev', 'mohit', 'The dashboard API response format changed again without telling mobile. Whoever did it, please announce changes.'], ['finova-dev', 'rahul', 'It was in the Swagger update on Friday, check it 😅', 6000], ['finova-dev', 'mohit', 'Nobody reads Swagger changes. Use the channel.', 12000], ['finova-dev', 'vikram', 'Both of you: API changes get announced in #finova-dev. Starting today.', 18000]] },
  { id: 'd4-late', day: 4, min: 12 * 60, type: 'chat', ch: 'releases', from: 'vikram', text: 'Heads up: build 3 was planned for 12:00. Jenkins pipeline is failing on integration tests, Sri is on it. New ETA 5 PM.' },
  { id: 'd4-build3', day: 4, min: 17 * 60 + 30, type: 'build', n: 3, notes: ['Fix: PIN/mobile validation tightened', 'Fix: ₹2,00,000 boundary allowed', 'Fix: unregistered recipient handled without debit', 'Fix: Indian number grouping', 'Fix: HTTP status codes for validation errors', 'Fix: unauthenticated balance endpoint', 'Fix: passwords masked in logs', 'Fix: responsive transfer screen'], commits: ['aa11bb fix(validation)', 'cc22dd fix(transfer): no debit on unknown recipient', 'ee33ff fix(security): auth on balance', '1234ab fix(logs): mask secrets', '5678cd fix(ui): Indian grouping, responsive'] },
  { id: 'd5-out', day: 5, min: 11 * 60, type: 'outage', on: true },
  { id: 'd5-out-end', day: 5, min: 13 * 60 + 30, type: 'outage', on: false },
  { id: 'd5-data', day: 5, min: 14 * 60, type: 'chat', ch: 'dm:ravi', from: 'ravi', text: 'Akhil, test-finova-01 is still not ready, so staging data is a mess. Someone created hundreds of junk users. If your tests act weird, use the admin page (Finova Web > /admin.html) to reset balances or unlock accounts.' },
  { id: 'd5-build4', day: 5, min: 16 * 60, type: 'build', n: 4, notes: ['Fix: OTP expiry now 5 minutes', 'Fix: token expiry 15 minutes', 'Fix: account lock after 5 wrong PINs', 'Fix: IDOR on transactions endpoint', 'Fix: daily limit enforced', 'Fix: self-transfer blocked, PIN compared as string'], commits: ['dd44ee fix(auth): token exp', 'ff55aa fix(security): IDOR check', 'bb66cc fix(limits): daily cap'] },
  { id: 'd6-escal', day: 6, min: 11 * 60, type: 'mail', from: 'arjun', fromName: 'Sandeep Verma (Partner Bank)', external: true, subject: 'Escalation: pilot feedback - Finova', body: 'Dear Finova team,\n\nDuring our pilot our operations staff reported that (1) the dashboard feels slow for customers with long histories and (2) our security team asks you to confirm session tokens are short-lived and that sensitive data is not written to logs.\n\nPlease respond with your assessment by tomorrow.\n\nRegards,\nSandeep Verma\nHead of Operations, Partner Bank\n(forwarded by Arjun Mehta)' },
  { id: 'd6-meera', day: 6, min: 11 * 60 + 25, type: 'chat', ch: 'dm:meera', from: 'meera', text: 'Akhil, saw the partner bank escalation Arjun forwarded. I need QA\'s view by tomorrow. Please verify the two things they mention on the current build. If you find issues, raise bugs with evidence.' },
  { id: 'd6-design', day: 6, min: 15 * 60, type: 'chats', list: [['finova-dev', 'arjun', 'Fatima, can we change the "Send" button text to "Pay now" on the transfer screen? Marketing wants it.'], ['finova-dev', 'fatima', 'This is the third design change this week. I can do it, but it needs one day, and QA has to recheck all screens.', 7000], ['finova-dev', 'ananya', 'And I need to update the tests and labels. Not today please.', 14000]] },
  { id: 'd7-build5', day: 7, min: 11 * 60, type: 'build', n: 5, notes: ['UPI pay endpoint enabled (sandbox)', 'OTP: only latest code accepted', 'Perf work on dashboard query (in progress)', 'Note sanitiser refactor', 'Refactor: caching of dashboard balance'], commits: ['abc123 feat(upi): pay endpoint', 'def456 refactor(note): sanitiser', '789abc perf: dashboard cache'] },
  { id: 'd7-leave', day: 7, min: 9 * 60 + 40, type: 'chat', ch: 'finova-dev', from: 'karthik', text: 'FYI I am on leave today. Handover is on my tickets. Priya will cover UPI questions.' },
  mtg('m-checkin-7', 7, 15 * 60, 'checkin', 30),
  { id: 'd8-prod', day: 8, min: 10 * 60 + 30, type: 'chats', list: [['finova-dev', 'priya', 'Incident from the internal pilot: a user says money was deducted but the receiver never got it. Ops is asking.'], ['finova-dev', 'meera', '@akhil.k drop what you are doing. Check on staging whether a transfer can leave the sender debited without a credit. Evidence in 30 minutes. If it reproduces, raise a bug right now.', 6000], ['finova-dev', 'vikram', 'Customer impact incident, everyone please prioritise.', 11000]] },
  { id: 'd8-req', day: 8, min: 14 * 60, type: 'chats', list: [['finova-qa', 'sneha', 'Heads up, I missed a requirement in PROJ-103: the receipt must show a reference number and the IST time. Adding it to the AC now. Akhil, please update your test cases.'], ['finova-qa', 'ravi', 'This is why we re-read the AC every sprint 😅', 6000]] },
  mtg('m-triage-9', 9, 14 * 60 + 30, 'triage', 40),
  { id: 'd9-build6', day: 9, min: 11 * 60 + 30, type: 'build', n: 6, notes: ['Release candidate RC1', 'Fix: rate limiting on OTP verification', 'Fix: idempotent transfers (double submit)', 'Fix: note special characters', 'Fix: IST time on receipts', 'Perf: dashboard query optimised', 'Perf: account for 100+ transactions'], commits: ['rc1a1a fix(otp): rate limit', 'rc2b2b fix(transfer): idempotency', 'rc3c3c perf(dashboard)', 'rc4d4d fix(receipt): IST'] },
  { id: 'd9-reg', day: 9, min: 13 * 60, type: 'chat', ch: 'dm:meera', from: 'meera', text: 'Build 6 is the release candidate. Full regression of 101 to 103 is on you and Ravi. Share your plan and results by Day 12. Go/no-go is Day 13.' },
  { id: 'd10-rc', day: 10, min: 10 * 60 + 30, type: 'chat', ch: 'finova-qa', from: 'ravi', text: 'Akhil, I split the regression: I take login and dashboard, you take registration and transfer. Post results in #finova-qa when done.' },
  mtg('m-retro-11', 11, 15 * 60, 'retro', 30),
  mtg('m-review-11', 11, 11 * 60, 'review', 30),
  { id: 'd12-prep', day: 12, min: 10 * 60, type: 'mail', from: 'meera', subject: 'Go/No-Go tomorrow - prepare your QA status', body: 'Akhil,\n\nFor tomorrow\'s go/no-go please prepare and bring: (1) open Critical/High bugs and their risk, (2) verified stories and regression results, (3) your recommendation with reasons. Quality over date, but be factual, Arjun will push on the date.\n\nMeera' },
  mtg('m-gonogo-13', 13, 11 * 60, 'gonogo', 45),
  { id: 'd14-out', day: 14, min: 9 * 60 + 40, type: 'fn', fn: s => {
    const g = s.flags.gonogo; const B = require('./finova').BUGS;
    if (!g) return world.sendMail({ from: 'meera', subject: 'Release decision missing', body: 'Akhil, you did not make a recommendation in the go/no-go meeting. In the real world that would be a serious gap. Next time, always give a clear recommendation.\n\nMeera' });
    const leaked = (g.leaked || []).map(id => B.find(b => b.id === id)).filter(Boolean);
    if (g.decision === 'GO' && leaked.length) { world.sendMail({ from: 'arjun', subject: 'URGENT: production incidents after launch', body: 'Team,\n\nAfter go-live we had customer-facing incidents:\n' + leaked.map(b => '- ' + b.title + ' (' + b.severity + ')').join('\n') + '\n\nThese were not caught in QA. Meera, we need a retrospective on how this leaked.\n\nArjun' }); world.postMessage('finova-dev', 'priya', 'Production incident. Hotfix in progress. We need to understand how this got through QA.'); }
    else if (g.decision === 'GO') world.sendMail({ from: 'arjun', subject: 'Finova 1.0 is live 🎉', body: 'Team,\n\nFinova 1.0 launched with no Critical/High production incidents so far. Thank you all, especially QA. Cake on Friday.\n\nArjun' });
    else if (g.hiOpen) world.sendMail({ from: 'arjun', subject: 'Launch moved by 2 days', body: 'Team,\n\nBased on QA\'s No-Go and the open Critical/High defects we are moving launch by two days. Priya\'s team will fix and QA will re-verify.\n\nArjun' });
    else world.sendMail({ from: 'arjun', subject: 'No-Go was not necessary?', body: 'Meera, Akhil,\n\nThe launch was delayed on QA\'s No-Go, but I could not see a clear Critical/High defect behind it. Please make sure recommendations are backed by evidence.\n\nArjun' });
    world.toast('Simulation milestone', 'Release 1.0 outcome is in your inbox. Use the Coach panel for /feedback and /progress.');
  } }
];
// daily standups (days 2..14)
for (let d = 2; d <= 14; d++) EVENTS.push(mtg('m-standup-' + d, d, 10 * 60, 'standup', 20));
// daily EOD nudge (days 3..14), only fires if no EOD mail yet
for (let d = 3; d <= 14; d++) EVENTS.push({ id: 'eodn-' + d, day: d, min: 16 * 60 + 40, type: 'fn', fn: s => { if (!s.flags['eod' + s.clock.day]) world.botSay('dm:meera', 'meera', 'Akhil, EOD status mail please. It is how I know what you did today.', 3000); } });

function fire(e, s) {
  if (e.type === 'mail') { const m = world.sendMail({ from: e.from, fromName: e.fromName, subject: e.subject, body: e.body, external: e.external }); world.toast('New mail', (e.fromName || P(e.from)) + ': ' + e.subject, { app: 'mail' }); return m; }
  if (e.type === 'chat') { world.botSay(e.ch, e.from, e.text, 1200); if (e.ch.startsWith('dm:')) world.toast('Message from ' + P(e.from), e.text.slice(0, 80), { app: 'chat', ch: e.ch }); return; }
  if (e.type === 'chats') { e.list.forEach(l => world.botSay(l[0], l[1], l[2], l[3] != null ? l[3] : 1500)); return; }
  if (e.type === 'fn') return e.fn(s);
  if (e.type === 'meeting') { s.invites = s.invites || {}; s.invites[e.id] = 1; world.toast('Meeting starting: ' + buildTitle(e.mid), 'Open Calendar and click Join (or use the Meet app).', { app: 'calendar' }); return; }
  if (e.type === 'build') { world.deployBuild(e.n, e.notes, e.commits); world.postMessage('releases', 'sri', 'Build #' + e.n + ' is on staging (develop @ ' + e.commits[0].split(' ')[0] + ').\nRelease notes:\n' + e.notes.map(n => '• ' + n).join('\n')); world.toast('New build #' + e.n + ' on staging', 'Run a smoke test first, then retest your fixes.', { app: 'ci' }); return; }
  if (e.type === 'outage') {
    s.outage = e.on; store.save();
    if (e.on) { world.postMessage('finova-dev', 'sri', 'Staging is down, a node in the cluster crashed. I am on it. ETA 1-2 hours.'); world.toast('Environment down', 'Staging returns 503. Check #finova-dev. Use the time to write test cases or a test plan.', { app: 'chat' }); }
    else { world.postMessage('finova-dev', 'sri', 'Staging is back up. Sorry for the downtime. Data is intact.'); world.toast('Environment restored', 'Staging is back.'); }
  }
}
function buildTitle(mid) { return { standup: 'Daily Standup', intro: '1:1 with Meera', kt: 'Product Walkthrough', refine: 'Refinement', triage: 'Bug Triage', checkin: 'Check-in with Meera', review: 'Sprint Review', retro: 'Retrospective', gonogo: 'Go/No-Go' }[mid] || mid; }

// ambient bot-to-bot chatter (rate-limited)
const BANTER = [
  ['finova-dev', 'rahul', 'Anyone seen the staging DB connection pool warning? Looks harmless but ugly.'], ['finova-dev', 'priya', 'It is the pool size, Sri will bump it. Ignore for now.'],
  ['random', 'mohit', 'Whoever keeps taking my charger, I know it is you 😤'], ['random', 'ravi', 'It was Karthik. Allegedly.'],
  ['finova-dev', 'ananya', 'PR for the empty states is up. Needs a review please, small one.'], ['finova-dev', 'priya', 'On it after lunch.'],
  ['general', 'pooja', 'Reminder: please fill your timesheets by Friday 🙏'], ['random', 'karthik', 'Anyone up for chai at 4?'], ['random', 'vikram', 'Yes, but I am buying only for people who closed their tickets 😄'],
  ['finova-qa', 'ravi', 'Reminder: smoke test every new build before deep testing. 10 minutes now saves 2 hours later.'], ['finova-dev', 'rajesh', 'Reminder: any change to the API contract needs my review. No silent changes please.'],
  ['finova-dev', 'sri', 'FYI: nightly build runs at 2 AM. Anything merged after 6 PM goes into the next one.']
];
let lastBanter = 0, bIdx = 0;
function banter(s) {
  const c = s.clock; if (!c.running || c.minute < 10 * 60 || c.minute > 17 * 60 + 30) return;
  if (Date.now() - lastBanter < 100000 + Math.random() * 60000) return;
  lastBanter = Date.now();
  const pair = [BANTER[bIdx % BANTER.length], BANTER[(bIdx + 1) % BANTER.length]]; bIdx += (pair[1] && pair[1][0] === pair[0][0] ? 2 : 1);
  world.botSay(pair[0][0], pair[0][1], pair[0][2], 1500);
  if (pair[1] && pair[1][0] === pair[0][0] && pair[1][1] !== pair[0][1]) world.botSay(pair[1][0], pair[1][1], pair[1][2], 9000);
}
function calendar(s) {
  return EVENTS.filter(e => e.type === 'meeting').map(e => ({ id: e.id, mid: e.mid, title: buildTitle(e.mid), day: e.day, min: e.min, dur: e.dur, with: (WITH[e.mid] || []).slice(0, 6), invited: !!(s.invites && s.invites[e.id]), attended: !!s.flags['att_' + e.mid + '_' + e.day], rsvp: s.rsvp[e.id] || null,
    status: s.flags['att_' + e.mid + '_' + e.day] ? 'attended' : (e.day < s.clock.day || (e.day === s.clock.day && e.min + e.dur < s.clock.minute)) ? 'missed' : (s.invites && s.invites[e.id]) ? 'live' : 'upcoming' }));
}
function startCall(ids) {
  ids = (Array.isArray(ids) ? ids : [ids]).filter(id => people.byId(id) && id !== 'akhil').slice(0, 4);
  if (!ids.length) return { error: 'Pick someone to call.' };
  const s = S(), off = ids.filter(id => world.statusOf(id) === 'offline');
  if (off.length === ids.length) return { error: P(off[0]) + ' is offline right now. Working hours on the simulated clock are 9:20 AM to 6:30 PM.' };
  if (s.live && !s.live.over && s.live.kind !== 'call') return { error: 'You are in a meeting. Leave it first, then call.' };
  return { live: startMeeting('call', { with: ids.filter(id => !off.includes(id)) }) };
}
module.exports = { startCall, workBrief, EVENTS, fire, banter, clarify, factsFor, mailSpecial, reviewTests, startMeeting, userSay, endMeeting, decide, snapshot, calendar, buildTitle };
