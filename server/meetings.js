// Meetings that Akhil schedules himself: templates based on how real software teams run their ceremonies,
// invitations with realistic RSVPs, reminders, and a scripted meeting where the invited people take part.
const store = require('./store');
const hub = require('./hub');
const people = require('./people');
const S = () => store.get();
const world = () => require('./world');
const script = () => require('./script');
const jira = () => require('./jira');
const P = id => (people.byId(id) || { name: id }).name;
const F = id => P(id).split(' ')[0].replace('"', '').replace('Dr.', 'Dr. Menon');
const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const CAT = { vikram: 'sm', meera: 'qa', ravi: 'qa', sneha: 'ba', arjun: 'po', rajesh: 'arch', priya: 'dev', rahul: 'dev', karthik: 'dev', ananya: 'fe', mohit: 'mob', fatima: 'des', sri: 'ops', pooja: 'hr', it: 'it' };
const cat = id => CAT[id] || 'dev';

// Source: Atlassian "agile ceremonies" (timeboxes for a 2 week sprint), a published bug-triage / go-no-go framework, and common team practice.
const TYPES = {
  standup: { label: 'Daily standup', dur: 15, with: ['vikram', 'rahul', 'priya', 'ananya', 'ravi', 'meera'], agenda: ['What I finished yesterday', 'What I will do today', 'Blockers'], tip: '15 minutes or less, same time every day. Not a detailed status meeting.' },
  planning: { label: 'Sprint planning', dur: 120, with: ['vikram', 'arjun', 'sneha', 'priya', 'rahul', 'ananya', 'meera'], agenda: ['Sprint goal', 'Review top backlog items', 'Estimate (story points)', 'Commit the sprint backlog', 'QA capacity and test effort'], tip: 'About 1 hour per sprint week (2 hours for a 2 week sprint). Output: the sprint backlog.' },
  refine: { label: 'Backlog refinement', dur: 60, with: ['sneha', 'arjun', 'priya', 'meera', 'vikram'], agenda: ['Walk through the next stories', 'Clarify acceptance criteria', 'Edge cases and testability (QA questions)', 'Estimate', 'Definition of Ready check'], tip: 'QA joins early to ask the "what if" questions before code is written.' },
  review: { label: 'Sprint review / demo', dur: 90, with: ['arjun', 'vikram', 'priya', 'rahul', 'ananya', 'meera', 'sneha'], agenda: ['Demo of Done work', 'Test results and quality status', 'Stakeholder feedback', 'Backlog changes'], tip: 'About 45 minutes per sprint week. Only work that meets the Definition of Done is demoed.' },
  retro: { label: 'Retrospective', dur: 90, with: ['vikram', 'meera', 'ravi', 'priya', 'rahul', 'ananya'], agenda: ['What went well', 'What to improve', 'Actions with owners'], tip: 'Blameless. End with 2 or 3 concrete actions, not a long wish list.' },
  triage: { label: 'Bug triage', dur: 45, with: ['meera', 'priya', 'rahul', 'arjun', 'vikram'], agenda: ['Scoreboard of open defects', 'Review the top risks (repro + fix estimate)', 'Decide: fix, defer, mitigate or hotfix', 'Rollback and dependencies', 'Confirm owners and next check-in'], tip: 'QA confirms repro and severity, dev gives root cause and effort, the PO judges business impact.' },
  gonogo: { label: 'Release go / no-go', dur: 45, with: ['arjun', 'meera', 'priya', 'sri', 'rajesh', 'vikram'], agenda: ['QA quality status and open risks', 'Dev and DevOps readiness (rollback, monitoring)', 'Sign-offs', 'Decision and communication'], tip: 'Any unresolved Critical bug is a No-Go unless there is a tested mitigation the PO accepts.' },
  amigos: { label: 'Requirement clarification (three amigos)', dur: 30, with: ['sneha', 'priya'], agenda: ['Story walkthrough', 'Unclear acceptance criteria', 'Test scenarios and data', 'Decisions recorded on the story'], tip: 'BA + dev + QA. Write every decision on the story afterwards.' },
  testplan: { label: 'Test plan / strategy review', dur: 45, with: ['meera', 'ravi', 'sneha', 'priya'], agenda: ['Scope and risks', 'Test approach', 'Environments and test data', 'Entry and exit criteria', 'Schedule'], tip: 'Bring the plan in writing and share it before the meeting.' },
  oneone: { label: '1:1 with my lead', dur: 30, with: ['meera'], agenda: ['Progress and blockers', 'Feedback', 'Learning and growth', 'Plan for next week'], tip: 'Your meeting. Bring topics and ask for feedback.' },
  postmortem: { label: 'Incident post-mortem', dur: 45, with: ['sri', 'priya', 'rahul', 'vikram', 'meera'], agenda: ['Timeline', 'Impact', 'Root cause (blameless)', 'What went well and badly', 'Action items with owners'], tip: 'Blameless: fix the system, not the person.' },
  custom: { label: 'Custom meeting', dur: 30, with: [], agenda: [], tip: 'Pick people, write an agenda. No agenda, no meeting.' }
};
const publicTypes = () => Object.keys(TYPES).map(k => Object.assign({ id: k }, TYPES[k]));

// ---------- scheduling ----------
const fmt = m => world().fmtMin(m);
function overlaps(a, b) { return a.day === b.day && a.min < b.min + b.dur && b.min < a.min + a.dur; }
function busyWith(s, id, um) {
  const sc = script().calendar(s).filter(e => e.with.includes(id) && overlaps(um, e));
  if (sc.length) return sc[0];
  return (s.userMeetings || []).find(o => o.id !== um.id && !o.cancelled && o.with.includes(id) && overlaps(um, o)) || null;
}
function rsvpFor(s, id, um) {
  const c = cat(id), ag = um.agenda.length, end = um.min + um.dur, h = hash(id + um.id);
  const clash = busyWith(s, id, um);
  if (end > 18 * 60 + 30) return { st: 'no', text: 'I log off at 6:30. Can we do this earlier?' };
  if (clash) return { st: 'no', text: 'I have "' + clash.title + '" at that time. Could we move to ' + fmt(clash.min + clash.dur) + ' or later?' };
  if (!ag && (id === 'meera' || id === 'rajesh' || id === 'sneha')) return { st: 'no', text: 'There is no agenda in the invite. Please add one and re-send, I do not attend meetings without an agenda.' };
  if (um.min >= 13 * 60 && um.min < 14 * 60 && ['priya', 'arjun', 'ananya', 'fatima'].includes(id)) return { st: 'no', text: 'That is my lunch hour. Can we do 2 PM or later?' };
  if (id === 'arjun' && um.dur > 45) return { st: 'maybe', text: 'I can give you only 30 minutes. Keep my topics at the start, I may drop off after that.' };
  if (id === 'mohit' && h % 3 === 0) return { st: 'maybe', text: 'Tentative, I am in the middle of a release for the app. Will try.' };
  const yes = { meera: 'Accepted. Come prepared with numbers.', ravi: 'Accepted 👍', sneha: 'Accepted. I will bring the latest acceptance criteria.', arjun: 'Accepted.', vikram: 'Accepted, thanks for the invite.', rajesh: 'Accepted. Please share any pre-reads in advance.', priya: 'Accepted. Send the topics in advance if you want technical depth.', rahul: 'Accepted!', karthik: 'Accepted! 😊 I will be there.', ananya: 'Accepted, thank you!', mohit: 'Ok.', fatima: 'Accepted, thanks!', sri: 'Accepted.', pooja: 'Accepted! 😊', it: 'Accepted.' };
  return { st: 'yes', text: yes[id] || 'Accepted.' };
}
function schedule(s, b) {
  b = b || {}; const c = s.clock, T = TYPES[b.type] || TYPES.custom;
  const title = String(b.title || T.label).trim().slice(0, 80); if (!title) return { error: 'Give the meeting a title.' };
  const with_ = [...new Set((b.with || []).filter(id => people.byId(id) && id !== 'akhil'))].slice(0, 12); if (!with_.length) return { error: 'Pick at least one teammate to invite.' };
  const day = Math.floor(Number(b.day) || c.day), min = Math.floor(Number(b.min)), dur = Math.max(10, Math.min(180, Math.floor(Number(b.dur) || T.dur)));
  if (day < c.day) return { error: 'That day is already over.' };
  if (!(min >= 9 * 60 + 20 && min <= 18 * 60)) return { error: 'Pick a start time between 9:20 AM and 6:00 PM (working hours).' };
  if (day === c.day && min <= Math.floor(c.minute)) return { error: 'That time has already passed today. Pick a later time (now is ' + fmt(c.minute) + ').' };
  const agenda = (Array.isArray(b.agenda) ? b.agenda : String(b.agenda || '').split('\n')).map(x => String(x).replace(/^[-•\d.)\s]+/, '').trim()).filter(Boolean).slice(0, 10);
  s.userMeetings = s.userMeetings || []; s.nextUM = s.nextUM || 1;
  const um = { id: 'um' + s.nextUM++, title, type: TYPES[b.type] ? b.type : 'custom', day, min, dur, with: with_, agenda, rsvps: {}, createdSim: world().simNow(), cancelled: false, started: false, attended: false, nudged: false, reminded: false };
  s.userMeetings.push(um);
  world().sendMail({ from: 'akhil', to: with_, cc: [], subject: 'Invitation: ' + title + ' (Day ' + day + ', ' + fmt(min) + '-' + fmt(min + dur) + ')', body: 'Hi all,\n\nI would like to set up "' + title + '" on Day ' + day + ' from ' + fmt(min) + ' to ' + fmt(min + dur) + '.\n\nAgenda:\n' + (agenda.length ? agenda.map((a, i) => (i + 1) + '. ' + a).join('\n') : '(none yet)') + '\n\nPlease accept or decline.\n\nThanks,\nAkhil' });
  // replies arrive over the next seconds, like real people clicking Accept
  with_.forEach((id, i) => { const r = rsvpFor(s, id, um); setTimeout(() => {
    if (um.cancelled) return; um.rsvps[id] = { st: r.st, text: r.text }; store.save();
    const verb = r.st === 'yes' ? 'accepted' : r.st === 'maybe' ? 'tentatively accepted' : 'declined';
    world().botSay('dm:' + id, id, r.st === 'yes' ? r.text : r.text, 1200);
    world().toast(F(id) + ' ' + verb, '"' + title + '"' + (r.st === 'yes' ? '' : ': ' + r.text.slice(0, 70)), { app: 'calendar' }); hub.broadcast({ type: 'calendar' });
  }, 3500 + i * 2500 + (hash(id) % 3000)); });
  store.save(); return { um };
}
function cancel(s, id) { const um = (s.userMeetings || []).find(m => m.id === id); if (!um) return false; um.cancelled = true; um.with.forEach((p, i) => setTimeout(() => world().botSay('dm:' + p, p, ['Noted, removed from my calendar.', 'Ok, cancelled then.', 'No problem.'][i % 3], 1500), 2000 + i * 1500)); store.save(); return true; }
const attendees = um => um.with.filter(id => !um.rsvps[id] || um.rsvps[id].st !== 'no');
function find(s, id) { return (s.userMeetings || []).find(m => m.id === id && !m.cancelled) || null; }
function entries(s) {
  const c = s.clock;
  return (s.userMeetings || []).filter(m => !m.cancelled).map(m => ({ id: m.id, mid: 'custom', title: m.title, day: m.day, min: m.min, dur: m.dur, with: m.with, invited: !!(s.invites && s.invites[m.id]), attended: m.attended, user: true, type: m.type, agenda: m.agenda, rsvps: m.rsvps,
    rsvp: 'yes', status: m.attended ? 'attended' : (m.day < c.day || (m.day === c.day && m.min + m.dur < c.minute)) ? 'missed' : (s.invites && s.invites[m.id]) ? 'live' : 'upcoming' }));
}
function nextMinute(s) { const c = s.clock; return (s.userMeetings || []).filter(m => !m.cancelled && !m.started && m.day === c.day && m.min > Math.floor(c.minute)).map(m => m.min); }
function fireDue(s) {
  const c = s.clock, now = Math.floor(c.minute);
  (s.userMeetings || []).forEach(m => {
    if (m.cancelled) return; const w = world(), att = attendees(m);
    if (m.day === c.day && !m.reminded && now >= m.min - 5 && now < m.min) { m.reminded = true; w.toast('Reminder: ' + m.title, 'Starts at ' + fmt(m.min) + '. Open Calendar when it starts.', { app: 'calendar' }); }
    if ((m.day < c.day || (m.day === c.day && now >= m.min)) && !m.started) {
      m.started = true; s.invites = s.invites || {};
      if (m.day === c.day && now < m.min + m.dur) { s.invites[m.id] = 1; w.toast('Meeting starting: ' + m.title, 'Open Calendar and click Join. ' + att.length + ' of ' + m.with.length + ' invitees accepted.', { app: 'calendar' }); }
    }
    if (m.started && !m.attended && !m.nudged && m.day === c.day && now >= m.min + 8 && now < m.min + m.dur && att.length) { m.nudged = true; w.botSay('dm:' + att[0], att[0], 'Akhil, we are all waiting in "' + m.title + '". Are you joining?', 1500); w.toast('They are waiting for you', F(att[0]) + ' pinged you about "' + m.title + '".', { app: 'calendar' }); }
  });
}

// ---------- the meeting itself ----------
const L = {
  standup: { dev: 'Yesterday I worked on the OTP and transfer services. Today I am on bug fixes from QA. No blockers.', fe: 'Yesterday I finished the empty states on the dashboard. Today I am on number formatting. No blockers.', qa: 'Yesterday I ran regression on the latest build. Today I verify the new fixes. No blockers.', ops: 'Pipelines are green. Today I am setting up the seeded test environment.', sm: 'Reminder: if something is blocked, say it now, not at 4 PM.', _: 'Nothing blocking from my side.' },
  planning: { sm: 'We have two weeks. Let us agree the sprint goal first: a testable registration, dashboard and transfer.', po: 'Priority order is 101, 102, 103. UPI 104 is a stretch. The launch date does not move.', ba: 'Acceptance criteria are ready for 101 to 103. 104 still depends on the NPCI contract.', dev: 'I would size the transfer story at 8 points because of limits, PIN and atomic debit. Please keep QA time in the estimate.', fe: 'The UI stories are 3 and 5 points. Design is final, so there is low risk.', qa: 'QA needs about two days per story for test cases and execution. Please do not squeeze testing into the last day.', arch: 'Anything touching the API contract needs my review before it is committed.', ops: 'I can have the seeded environment ready by day three if you want it in this sprint.', _: 'Fine with me. I will commit to what the team agrees.' },
  refine: { ba: 'Next story: money transfer. Acceptance criteria list min, max, daily cap, PIN and note length.', po: 'Business value is high. This is the core flow customers care about.', dev: 'Technically fine. Open point: is the daily cap per calendar day in IST?', qa: 'Testability check: I need the exact error messages and a way to move the staging clock for the cap and expiry tests.', sm: 'Is it ready? Let us check the Definition of Ready: clear AC, estimate, test data available.', _: 'No objection, ready from my side.' },
  review: { po: 'We will demo only what meets the Definition of Done, meaning developed, tested and merged.', dev: 'Demo: registration with OTP, the dashboard and a transfer with a receipt. All on the latest build.', fe: 'The UI matches the design now, including the Indian number format.', qa: 'Quality status: test cases executed, open bugs by severity, and the risks I still see. I will share the numbers.', sm: 'Please keep feedback in the sprint review for the backlog, not for arguments.', ba: 'I will turn the feedback into stories and acceptance criteria today.', _: 'Good progress this sprint.' },
  retro: { sm: 'Rules: blameless, specific, and we leave with two or three actions with owners.', qa: 'Went well: early API testing found issues before the UI. To improve: builds arrive late in the day, which squeezes testing.', dev: 'Went well: faster reviews. To improve: bug reports without logs cost us time.', fe: 'To improve: design changes close to the freeze.', ops: 'Went well: pipelines are stable. To improve: environment data resets.', _: 'I agree with the points so far.' },
  gonogo: { po: 'I need a clear Go or No-Go. Investors are watching, but I will not ship a Critical bug.', dev: 'All planned fixes are merged. Rollback is the previous build, tested yesterday.', ops: 'Monitoring and alerts are defined. Rollback takes about 10 minutes.', arch: 'Security review is complete for auth and tokens. No open findings.', sm: 'Remember the gates: no open Critical, High bugs have a verified fix or an accepted mitigation.', qa: 'QA will give the official recommendation after Akhil shares the numbers.', _: 'No objection from my side.' },
  amigos: { ba: 'Let us go through the acceptance criteria and find the gaps before this reaches code.', dev: 'My concern: the error handling for failures. What must the user see, and must nothing be debited?', qa: 'I will write the test scenarios from this discussion, including negative and boundary cases.', _: 'Understood.' },
  testplan: { qa: 'A plan needs scope, approach, environments, data, entry and exit criteria, risks and a schedule.', ba: 'Cross-check that every acceptance criterion maps to at least one test.', dev: 'Tell me early which areas you want unit tests for, so the effort is not duplicated.', _: 'Looks reasonable.' },
  oneone: { qa: 'Tell me where you are blocked and what you would like feedback on. I will be direct.', _: 'Go ahead.' },
  postmortem: { ops: 'Timeline: the node crashed, alerts fired, I restarted it. The cause was a connection pool limit.', dev: 'Impact: staging returned 503 for about an hour. No data was lost.', sm: 'Blameless: we are fixing the system, not blaming people. What would have caught this earlier?', qa: 'Detection: we saw it from the 503s in tests, not from monitoring. We need an alert.', _: 'Agreed with the timeline.' },
  triage: {}, custom: {}
};
const ACTIONS = {
  standup: 'Thanks all. Blockers go to Vikram right away.', planning: 'Action: Vikram updates the board with the committed stories, Akhil writes test cases for 101 to 103.', refine: 'Action: Sneha updates the story with the decisions, Akhil updates test scenarios.', review: 'Action: Sneha converts feedback into stories, Akhil shares the final test summary.', retro: 'Actions: ask Sri for earlier builds, add logs to every bug, freeze design changes before code freeze.', gonogo: '', amigos: 'Action: Sneha records every decision on the story, Akhil drafts the test cases.', testplan: 'Action: Akhil updates the test plan with the feedback and shares it for approval.', oneone: 'Action: both of us follow up next week.', postmortem: 'Actions: Sri adds a pool alert, Priya reviews limits, Akhil adds a monitoring check to the test plan.', custom: 'Thanks everyone. Akhil, please share the notes and actions after the meeting.'
};
function riskLine(i) { const sev = i.severityDev || i.severity; const tier = sev === 'Critical' ? 'Block the release until fixed' : sev === 'High' ? 'Fix this sprint with verification' : sev === 'Medium' ? 'Next build or next sprint' : 'Backlog'; return i.id + ', ' + i.title + ', severity ' + sev + '. ' + tier + '.'; }
function scriptFor(um, s) {
  const att = attendees(um); const ids = att.length ? att : um.with.slice(0, 1);
  const order = ['vikram', 'meera', 'arjun', 'sneha', 'rajesh', 'priya', 'rahul', 'karthik', 'ananya', 'mohit', 'fatima', 'sri', 'ravi', 'pooja', 'it'];
  const sorted = ids.slice().sort((a, b) => order.indexOf(a) - order.indexOf(b)); const chair = sorted[0];
  const sc = [], ag = um.agenda;
  sc.push({ who: chair, text: 'Hi all. Akhil called this meeting, "' + um.title + '". Akhil, the floor is yours.' + (ag.length ? ' The agenda is: ' + ag.map((a, i) => (i + 1) + ') ' + a).join(', ') + '.' : ' There is no written agenda, so please set the context first.') });
  sc.push({ pause: 1 });
  const bugs = jira().userBugs(s).filter(i => i.status !== 'Done'), crit = jira().openBySeverity(s, ['Critical', 'High']);
  if (um.type === 'triage') {
    sc.push({ who: sorted.includes('meera') ? 'meera' : chair, text: 'Scoreboard: ' + bugs.length + ' open bug(s) from QA, ' + crit.length + ' Critical or High. SLA reminder: Critical is acknowledged in 30 minutes, High in an hour.' });
    bugs.sort((a, b) => ['Critical', 'High', 'Medium', 'Low'].indexOf(a.severityDev || a.severity) - ['Critical', 'High', 'Medium', 'Low'].indexOf(b.severityDev || b.severity)).slice(0, 5).forEach(i => {
      const dev = sorted.includes(i.assignee) ? i.assignee : (sorted.find(x => cat(x) === 'dev') || chair);
      sc.push({ who: dev, text: riskLine(i) + ' ' + ((i.severityDev || i.severity) === 'Critical' ? 'I can take it now, about a day of effort.' : 'Needs repro confirmation, I will look today.') });
      if (sorted.includes('meera')) sc.push({ who: 'meera', text: 'Decision for ' + i.id + ': ' + ((i.severityDev || i.severity) === 'Critical' || (i.severityDev || i.severity) === 'High' ? 'fix in the next build, Akhil verifies.' : 'schedule it, Akhil retests after the fix.') });
    });
    if (!bugs.length) sc.push({ who: chair, text: 'There are no open QA bugs on the board to triage. Akhil, what is the test status and what are you worried about?' });
  } else {
    sorted.forEach(id => { const t = (L[um.type] || {})[cat(id)] || (L[um.type] || {})._ || 'From my side, I will follow the agenda and help where I can.'; sc.push({ who: id, text: t }); });
  }
  sc.push({ who: chair, text: 'Akhil, any questions or points from your side? Ask any of us by name.' }, { pause: 1 });
  if (um.type === 'gonogo') {
    const dec = crit.length ? 'No-Go for now. ' + crit.length + ' Critical or High bug(s) are open. Fix, verify on a new build, then we meet again.' : 'Go. No open Critical or High bugs, rollback is ready and monitoring is defined. Please send the release announcement.';
    sc.push({ who: sorted.includes('arjun') ? 'arjun' : chair, text: 'Akhil, your QA recommendation was heard. My decision: ' + dec });
  }
  if (ACTIONS[um.type]) sc.push({ who: chair, text: ACTIONS[um.type] });
  sc.push({ who: chair, text: 'Anything else? If not, you can leave the meeting when you are done and the minutes will be mailed.' }, { pause: 1 });
  return { title: um.title, agenda: ag.length ? ag : ['(no agenda)'], script: sc, with: ids, kind: 'meeting' };
}
module.exports = { TYPES, publicTypes, schedule, cancel, find, entries, nextMinute, fireDue, scriptFor, attendees };
