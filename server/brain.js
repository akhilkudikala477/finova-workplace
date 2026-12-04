// Conversation brain for the team bots. Understands what Akhil asked and answers like the person would:
// small talk, live project data (builds, bugs, sprint), facts from the BRD, follow-ups, and honest "ask X" redirects.
const store = require('./store');
const people = require('./people');
const { AREAS, FACTS, first } = require('./brain-facts');
const S = () => store.get();
const world = () => require('./world');
const script = () => require('./script');
const jira = () => require('./jira');
const pick = a => a[Math.floor(Math.random() * a.length)];
const P = id => people.byId(id);
const hasWord = (t, re) => re.test(t);

// ---------- persona voice ----------
const OPEN = { rajesh: 'The spec says: ', sneha: 'Per the BRD: ', karthik: 'As far as I know, ', ravi: 'Easy one. ', rahul: 'Yeah, ', pooja: 'Sure! ' };
const POOL = {
  greet: { meera: ['{tod}, Akhil. Anything blocking you?', '{tod}. What do you need?'], ravi: ['{tod} Akhil! Chai first, then bugs 😄', 'Hey! Shout if you get stuck.'], sneha: ['{tod} Akhil. Do you have a question on the requirements?'], arjun: ['Hi Akhil. Quick one, I am between calls.'], vikram: ['{tod} Akhil. Any blockers today?'], rajesh: ['{tod}.'], priya: ['Hi Akhil. What is up?'], rahul: ['Hey Akhil! What is up?'], karthik: ['Hi Akhil! 😊 How can I help?'], ananya: ['{tod} Akhil! Need anything on the UI?'], mohit: ['Hey.'], fatima: ['Hi Akhil, how is it going?'], sri: ['{tod} Akhil.'], pooja: ['{tod} Akhil! 😊 How is everything going?'], it: ['Hi, IT Support here. How can I help?'], _: ['Hi Akhil!'] },
  how: { meera: ['Good, busy with release prep. You?'], ravi: ['All good. Staging is behaving, so I am happy 😄'], sneha: ['Fine, thanks. Reviewing acceptance criteria. How are you settling in?'], arjun: ['Busy but good. Launch prep.'], vikram: ['Good. Sprint is moving. How are you finding it?'], rajesh: ['Well, thank you.'], priya: ['Busy, as usual. You?'], rahul: ['Doing good! Coffee is helping ☕'], karthik: ['Good! A bit nervous about my PR 😅 You?'], ananya: ['Good, thanks! Polishing some UI states.'], mohit: ['Fine. Fixing stuff.'], fatima: ['Good, thanks. Working on some design updates.'], sri: ['Good. Pipelines are green.'], pooja: ['I am great, thank you for asking! 😊 How is your day?'], it: ['Doing fine, thanks. Tickets are quiet today.'], _: ['Good, thanks. You?'] },
  thanks: { meera: ['Anytime.', 'Good. Keep me posted.'], ravi: ['Anytime 🙂', 'No problem!'], sneha: ['You are welcome.'], arjun: ['Sure.'], vikram: ['Anytime.'], rajesh: ['You are welcome.'], priya: ['Sure.', 'No problem.'], rahul: ['No worries!'], karthik: ['No problem! 😊'], ananya: ['Happy to help!'], mohit: ['Np.'], fatima: ['You are welcome!'], sri: ['Anytime.'], pooja: ['Always happy to help! 😊'], it: ['You are welcome. Close the ticket when done.'], _: ['Anytime.'] },
  ack: { _: ['👍', 'Cool.', 'Sure, shout if you need anything.'], meera: ['Good. Let me know how it goes.'], ravi: ['Cool 👍'], pooja: ['Great! 😊'] },
  bye: { _: ['Bye! See you tomorrow.', 'Take care, Akhil.'], meera: ['Send me your EOD mail before you leave.'], ravi: ['Cya! Do not forget the EOD mail 😄'], pooja: ['Bye Akhil, have a lovely evening! 🌆'] },
  sorry: { _: ['No problem at all.', 'No worries, it happens.'], meera: ['Fine. Just do not repeat it.'] },
  praise: { _: ['Thanks, appreciate it!'], meera: ['Thanks. Let us see the release go through first.'], ravi: ['Ha, thanks! Wait till you see my regression suite 😄'], pooja: ['Aww thank you! 😊'] },
  help: { meera: ['Sure. What is going on?'], ravi: ['Yep, tell me.'], sneha: ['Of course. Which story is it about?'], arjun: ['Quickly, yes. What is it?'], priya: ['Go ahead, but include the details.'], rahul: ['Yeah sure, tell me.'], karthik: ['Of course! What do you need?'], _: ['Sure, tell me what is going on.'] },
  free: { _: ['Sure. Press the 📞 Call button at the top of this chat and I will pick up.'], arjun: ['Yes, a call is better than typing. Ring me.'], meera: ['Yes. Press 📞 Call at the top and I will join.'], mohit: ['Ok, ring me.'], karthik: ['Sure! Call me 😊'] },
  lunch: { _: ['Lunch at 1 today, same place?'], ravi: ['Biryani at 1, you are coming 😄'], pooja: ['Lunch at 1, cafeteria! 🍛'], meera: ['I will eat at my desk today. Enjoy.'] }
};
const say = (kind, id, vars) => { const p = POOL[kind]; return pick(p[id] || p._).replace('{tod}', vars.tod); };
const tod = () => { const m = S().clock.minute; return m < 12 * 60 ? 'Good morning' : m < 17 * 60 ? 'Good afternoon' : 'Good evening'; };
const stop = new Set('the a an is are was were be been to of in on for and or but with at by from it this that these those do does did can could would should will you your yours me my i we us they he she what when where why how which who whom if then so just please pls kindly any some about there here have has had get got let know tell say said ask asking want need like one also too very really much many more'.split(' '));
const NAMES = new Set(people.PEOPLE.flatMap(p => p.name.toLowerCase().replace(/["().]/g, ' ').split(/\s+/)).filter(w => w.length > 2));
const keywords = t => (t.toLowerCase().match(/[a-z][a-z0-9-]{2,}/g) || []).filter(w => !stop.has(w) && !NAMES.has(w)).slice(0, 4);
const AREA_HINT = [[/\b(requirement|acceptance|criteria|\bac\b|brd|business rule|scope|clarif)/i, 'biz'], [/\b(build|deploy|jenkins|staging|environment|server|vpn|access|release notes|pipeline)/i, 'env'], [/\b(token|encrypt|security|auth|jwt|owasp|idor)/i, 'sec'], [/\b(code|backend|api|exception|database|service|spring)/i, 'dev'], [/\b(ui|button|css|layout|screen|responsive|accessib)/i, 'ui'], [/\b(figma|design|colou?r|font)/i, 'design'], [/\b(sprint|blocker|velocity|retro|standup|ceremony)/i, 'sprint'], [/\b(test|bug|qa|regression|severity|coverage)/i, 'qa'], [/\b(leave|payroll|salary|hr|policy)/i, 'hr'], [/\b(laptop|email|vpn|it support)/i, 'it']];
const areaOf = t => { for (const [re, a] of AREA_HINT) if (re.test(t)) return a; return null; };
const redirect = (id, areaKey) => { const a = AREAS[areaKey]; const o = a.owner; const op = { arjun: 'Too deep for me. ', mohit: 'Not my area. ', meera: 'That is outside my side. ' }[id] || 'Not my area. '; return op + first(o) + ' owns ' + a.label + ', ask them' + (id === 'arjun' ? '. I am happy to jump on a call for the business side.' : '. WikiPad also has the basics.'); };

// ---------- live data ----------
const WORK_RE = /(what (are|r) you (working|doing)|what('s| is| are) (your|ur) (work|task|status|progress|plan)|(explain|tell|walk|brief|update|share|give).{0,30}(your|ur).{0,12}(work|task|progress|status)|your (work|tasks?|status|progress)|what have you (been )?(doing|done)|how('s| is) your (work|sprint)|explain (about )?(your )?work)/i;
function nextBuild(s) { const w = world(); const n = script().EVENTS.filter(e => e.type === 'build' && !s.fired[e.id]).sort((a, b) => a.day - b.day || a.min - b.min)[0]; return n ? { n: n.n, day: n.day, time: w.fmtMin(n.min) } : null; }
function buildAnswer(id, t) {
  const s = S(), cur = s.finovaBuild, nb = nextBuild(s), last = s.builds[s.builds.length - 1];
  if (!s.builds.length) return 'No build is on staging yet.' + (nb ? ' Build #' + nb.n + ' is planned for Day ' + nb.day + ' around ' + nb.time + '.' : '') + (id === 'sri' ? ' I will announce it in #releases as soon as Jenkins finishes.' : ' Sri will announce it in #releases.');
  if (/(notes|what.*(changed|new|fixed|in (the |this )?build)|contains|include)/i.test(t) && last) return 'Build #' + last.n + ' has: ' + last.notes.slice(0, 4).join('; ') + '.';
  const nextTxt = nb ? 'Next one is build #' + nb.n + ', planned for Day ' + nb.day + ' around ' + nb.time + '.' : 'No more builds are planned right now.';
  if (id === 'sri') return 'Staging is on build #' + cur + '. ' + nextTxt + ' I post each one in #releases.';
  return 'Staging is on build #' + cur + '. ' + nextTxt + ' Sri announces every build in #releases.';
}
function releaseAnswer(id, t) {
  const s = S(), crit = jira().openBySeverity(s, ['Critical', 'High']).length;
  if (/(move|postpone|delay|extend|push|slip|shift)/i.test(t)) return id === 'arjun' ? 'Investors have the 15th, so only if there is a real blocker. Bring me numbers, not feelings.' : id === 'meera' ? 'That is Arjun’s call, based on the go/no-go. My job is to give him honest numbers: right now ' + crit + ' open Critical/High bug(s) from your side.' : 'That is Arjun’s call. QA gives the risk numbers in the go/no-go meeting.';
  const base = 'Release 1.0 launches on 15 Dec 2026 with code freeze on 11 Dec. We are on Day ' + s.clock.day + ' and staging is on build #' + s.finovaBuild + '.';
  if (['meera', 'ravi', 'vikram', 'arjun', 'sri'].includes(id)) return base + ' You have ' + crit + ' open Critical/High bug(s) right now, exit criteria need zero.';
  return base;
}
function bugCounts(s) { const b = jira().userBugs(s); const open = b.filter(i => i.status !== 'Done'); return { total: b.length, open: open.length, qa: b.filter(i => i.status === 'In QA').length, by: open.slice(0, 5).map(i => i.id + ' ' + i.status).join(', ') }; }
function findIssueByText(s, t) { const kw = keywords(t).filter(w => !/^(bug|issue|fixed|status|ticket|fix|defect|problem|retest|ready|done|closed)$/.test(w)); if (!kw.length) return null; let best = null, sc = 0; s.issues.filter(i => i.type === 'bug').forEach(i => { const hay = (i.title + ' ' + (i.description || '')).toLowerCase(); const n = kw.filter(w => hay.includes(w)).length; if (n > sc) { sc = n; best = i; } }); return sc ? best : null; }
function issueLine(id, i) {
  const who = i.assignee ? first(i.assignee) : 'nobody';
  let l = i.id + ' (' + i.title + ') is ' + i.status + (i.resolution ? ' / ' + i.resolution : '') + ', assigned to ' + who + '.';
  if (i.status === 'In QA') l += ' It is waiting for your retest on the latest build.';
  if (i.status === 'Done' && /fix/i.test(i.resolution || '')) l += ' It was fixed, retest it on the latest build to be safe.';
  if (/info|reproduce/i.test(i.resolution || '')) l += ' There is a comment asking you for more details, please check it.';
  return l;
}
function sprintAnswer(id) {
  const s = S(), st = s.issues.filter(i => i.type !== 'bug' && /^PROJ-10\d/.test(i.id)); const by = {}; st.forEach(i => { by[i.status] = (by[i.status] || 0) + 1; });
  const bits = Object.keys(by).map(k => by[k] + ' ' + k).join(', ') || 'no stories yet'; const bc = bugCounts(s);
  return (id === 'vikram' ? 'Sprint 1 board right now: ' : 'From the board: ') + bits + '. Bugs raised by you: ' + bc.total + ', ' + bc.open + ' still open.' + (id === 'vikram' ? ' Tell me if anything is blocking you, that is my job.' : '');
}
function meetingsLine() { const s = S(), sc = script(), c = s.clock; const up = sc.calendar(s).filter(e => e.day === c.day && e.min + e.dur > c.minute).sort((a, b) => a.min - b.min); const w = world(); if (!up.length) return 'Nothing else scheduled today. Check Calendar for the next days.'; return 'Next on the calendar: ' + up.slice(0, 3).map(e => e.title + ' at ' + w.fmtMin(e.min)).join(', ') + '. Press Join in Calendar when it starts.'; }

// ---------- memory for follow-ups ----------
const mem = (ch, id) => { const s = S(); s.ctx = s.ctx || {}; return s.ctx[ch + '|' + id] || (s.ctx[ch + '|' + id] = {}); };
const FOLLOW = /^(why|how|really|so\??|and\??|meaning|how come|but why)\W*$|(explain|elaborate|clarify)( (more|again|that|it|this|further))?\W*$|more (details?|info|about that)|what do you mean|can you (explain|clarify|elaborate)( (that|it|this|more|again|further))?\W*$|tell me more|go on|i (did not|didn't|don't|do not) (get|understand|follow)|not (clear|sure i follow)|(still )?confus/i;

// ---------- main ----------
function reply(id, raw, ctx) {
  ctx = ctx || {}; const s = S(); const ch = ctx.ch || 'dm:' + id; const m = mem(ch, id);
  let t = String(raw || '').replace(/@[a-z.]+/gi, ' ').replace(/\s+/g, ' ').trim(); if (!t) return null;
  const words = t.split(/\s+/).length; const low = t.toLowerCase(); const p = P(id);
  const out = (txt, topic, more) => { m.topic = topic || null; m.more = more || null; m.at = Date.now(); return txt; };

  // 1. follow-up to the last thing this person said
  if (FOLLOW.test(low) && words <= 8) {
    if (m.more) { const x = m.more; m.more = null; return x; }
    if (m.topic) return 'That is everything I know on it. If you want, press 📞 Call and we can walk through it together.';
    return pick(['Which part do you want me to explain? Give me a bit more detail.', 'Sorry, explain what exactly? Tell me which topic and I will help.']);
  }
  // 2. ticket references
  const ref = /\bPROJ-(\d+)\b/i.exec(t);
  if (ref) { const i = s.issues.find(x => x.id.toUpperCase() === ref[0].toUpperCase()); if (!i) return out('I do not see ' + ref[0].toUpperCase() + ' on the board. Check the number in TrackBoard?'); return out(issueLine(id, i), 'ticket'); }
  // 3. pure small talk (message is only a greeting / thanks / ack ...)
  const core = low.replace(/\b(hi|hello|hey|hii+|heya|yo|good (morning|afternoon|evening|day)|morning|team|everyone|folks|all|sir|madam|there|akhil|meera|ravi|sneha|arjun|vikram|priya|rahul|karthik|ananya|mohit|fatima|sri|srinivas|pooja|dev|rajesh|dr|menon|kapoor|prasad|iyer|mehta|rao|nair|sharma|das|sen|sheikh)\b/g, '').replace(/[^a-z? ]/g, ' ').replace(/\s+/g, ' ').trim();
  const greetOnly = /^(hi+|hello|hey|heya|yo|good (morning|afternoon|evening|day)|morning|hii+|namaste|namaskaram)\b/.test(low) && core.split(' ').filter(Boolean).length <= 1;
  if (greetOnly) return out(say('greet', id, { tod: tod() }), 'greet');
  if (/^(how are you|how r u|how are u|how('s| is) it going|what'?s up|wassup|sup|how have you been|how('s| is) your day)\b/.test(low.replace(/^(hi|hello|hey)[ ,]+/, '').replace(/\b(meera|ravi|sneha|arjun|vikram|priya|rahul|karthik|ananya|mohit|fatima|sri|pooja)\b/g, '').trim())) return out(say('how', id, {}), 'how');
  if (/^(thanks|thank you|thx|ty|thanks a lot|thank you so much|many thanks|cheers|tq)\b/.test(low) || /^(ok )?thanks\b/.test(low)) return out(say('thanks', id, {}), 'thanks');
  if (/^(ok|okay|k|kk|fine|cool|sure|alright|got it|understood|noted|great|nice|perfect|sounds good|ok got it|okay got it|ok thanks|will do|yes|yep|yeah|no|nope|hmm+|hm+|oh|oh ok|oh okay|i see|right)\W*$/.test(low)) return out(say('ack', id, {}), 'ack');
  if (/^(bye|good ?night|see you|see ya|cya|ttyl|signing off|logging off|talk later|have a good (evening|night|day))\b/.test(low)) return out(say('bye', id, {}), 'bye');
  if (/^(sorry|my bad|apologies|my mistake|oops)\b/.test(low)) return out(say('sorry', id, {}), 'sorry');
  if (/^(great job|good job|well done|awesome|nice work|you are (great|awesome|the best)|you.?re (great|awesome|the best))\b/.test(low)) return out(say('praise', id, {}), 'praise');
  if (/\b(lunch|biryani|chai|coffee|tea break|snacks|canteen|cafeteria)\b/.test(low) && words <= 12) return out(say('lunch', id, {}), 'lunch');
  // 4. calls and availability
  if (/(are you|r u|you) (free|available|busy)|(free|available|time) (for|to) (a |an )?(quick |short )?(call|talk|chat|sync|discuss)|can we (talk|call|connect|sync|discuss|speak)|(quick|short) (call|chat|sync)|call me|let.?s (talk|connect|jump|hop)|hop on a call|can i call/.test(low)) {
    const st = world().statusOf(id); if (st === 'meeting') return out('I am in a meeting right now. Give me 30 minutes and then ring me.'); return out(say('free', id, {}), 'call');
  }
  if (/\b(do you have|got|have) (a )?(time|minute|min|sec|moment)\b|\bcan you help\b|\bneed (your )?help\b|\bhelp me\b|\bi have a (doubt|question|query)\b|\bone (doubt|question)\b|\bquick question\b|\bcan i ask\b/.test(low) && words <= 14) return out(say('help', id, {}), 'help');
  // 5. who / what are you
  if (/\b(what('s| is) your name|your name|who are you)\b/.test(low)) return out('I am ' + p.name + ', ' + p.role + ' here at Finova.', 'self');
  if (/\b(what('s| is) your (role|designation|job)|tell me about yourself|introduce yourself|what do you do|what.?s your role|your role)\b/.test(low)) return out('I am ' + p.name + ', the ' + p.role + ' at Finova. ' + p.knows + (p.yrs ? ' About ' + p.yrs + ' years in the industry.' : ''), 'self', 'Ask me anything on that and I will tell you what I know, or I will point you to the right person.');
  const who = /\bwho('s| is| are| was)\s+(the |our |this |that )?(.+?)\??$/.exec(low);
  if (who) {
    const q = who[3]; const hit = people.PEOPLE.filter(x => !x.me).find(x => x.name.toLowerCase().includes(q) || q.includes(x.name.toLowerCase().split(' ')[0]) || x.role.toLowerCase().includes(q) || (/product owner|\bpo\b/.test(q) && x.id === 'arjun') || (/\bba\b|business analyst/.test(q) && x.id === 'sneha') || (/scrum/.test(q) && x.id === 'vikram') || (/architect/.test(q) && x.id === 'rajesh') || (/tech lead/.test(q) && x.id === 'priya') || (/dev ?ops/.test(q) && x.id === 'sri') || (/design/.test(q) && x.id === 'fatima') || (/\bhr\b/.test(q) && x.id === 'pooja') || (/qa lead|your (lead|manager)|\bmanager\b/.test(q) && x.id === 'meera') || (/senior tester/.test(q) && x.id === 'ravi'));
    if (hit && !/(am i|me)\b/.test(q)) return out(hit.id === id ? 'That is me 🙂 ' + p.name + ', ' + p.role + '.' : hit.name + ' is our ' + hit.role + '. ' + hit.knows.split('.')[0] + '. Ping ' + first(hit.id) + ' directly for that.', 'who');
  }
  if (/\b(who (should|can|do) i (ask|contact|talk|go)|who (handles|owns|knows)|whom (to|should i) (ask|contact))\b/.test(low)) { const a = areaOf(t); if (a) return out('For ' + AREAS[a].label + ', ask ' + first(AREAS[a].owner) + '.'); return out('Depends on the topic. Requirements: Sneha. Builds and environments: Sri. Backend: Priya. UI: Ananya. Process: Meera. Tell me the topic and I will say who.'); }

  // 6. live data: bugs, builds, release, sprint, work
  const asksStatus = /(fixed|resolved|status|retest|ready for qa|in qa|closed|done|reopen|still (failing|happening|broken)|fix(ed)? yet)/.test(low) && /(bug|issue|defect|problem|ticket|fix|login|otp|transfer|dashboard|register|pin|balance|receipt|limit)/.test(low);
  if (asksStatus && !/\bbuild\b/.test(low.replace(/(latest|new|which|what) build/g, ''))) { const i = findIssueByText(s, t); if (i) return out(issueLine(id, i), 'ticket'); return out(id === 'meera' ? 'I do not see a bug like that from you in TrackBoard yet. If you found it, log it with steps and evidence. If you mean a ticket, give me the number.' : 'I do not see a matching bug on the board. Which ticket number do you mean?', 'ticket'); }
  if (/(my|the) (open )?bugs\b|how many (open )?(bugs|defects|issues)|bug (count|list|summary|status)|open (bugs|defects)|bugs? (i|that i) (raised|logged|reported)|what bugs/.test(low)) { const c = bugCounts(s); return out('You have raised ' + c.total + ' bug(s), ' + c.open + ' still open' + (c.qa ? ', ' + c.qa + ' waiting for your retest' : '') + '.' + (c.by ? ' Open: ' + c.by + '.' : '') + (id === 'meera' ? ' I want each one triaged with evidence.' : ''), 'bugs'); }
  if (!/\b(vpn|laptop|e-?mail|mail|internet|wi-?fi|slack|jira|zoom|teams|headset|mic|camera|badge|id card)\b/.test(low) && /(found|got|see|seeing|noticed|getting|facing|came across|observed|spotted).{0,40}(bug|issue|error|problem|defect|crash|wrong|not working)|(is|are|was) (not working|broken|failing)|doesn.?t work|does not work|\bit fails\b|throws? (an )?error/.test(low)) {
    const reply2 = { priya: 'Log it in TrackBoard with steps, build number and the log line or API response. I cannot debug from a chat message.', rahul: 'Can you share the exact steps, the build number and the request/response? Then I can check it.', karthik: 'Oh no, sorry! 😟 Please log it in TrackBoard with steps and I will look at it right away.', mohit: 'Which device and which build? It works on my Pixel. Log it with steps and I will check.', meera: 'Log it in TrackBoard with the template: steps, expected, actual, environment, evidence. I will see it in triage.', ravi: 'Nice catch! Add the exact request and response, then log it in TrackBoard. Devs love copy-paste evidence.', sneha: 'Please log it with the acceptance criterion it breaks, so I can confirm whether it is a bug or a gap in the requirement.', sri: 'If it is environment related send me the time and the error text. Otherwise log it in TrackBoard.', rajesh: 'Raise it formally with steps and evidence. If it touches security, mark it Critical and tell Meera.', ananya: 'Please add a screenshot, browser and screen size to the bug in TrackBoard. UI issues need those.', vikram: 'Log it in TrackBoard so it is visible on the board. If it blocks you, tell me and I will chase it.', arjun: 'Log it with Meera in the loop. Tell me only if it affects the launch.', fatima: 'Thanks for flagging it. If it is visual, log it with a screenshot and I will check it against the design.' }[id] || 'Please log it in TrackBoard with steps and evidence.';
    return out(reply2, 'bugreport', 'Include: title with the area, steps, expected (cite the AC), actual, environment with build number, and evidence. The template is in WikiPad.');
  }
  if (/\b(build|deploy|deployment|deployed|new version|latest version|staging (is )?(updated|ready|down|up)|release notes)\b/.test(low) && !/\b(test case|test plan|build (a|an) )/.test(low)) { const b = buildAnswer(id, low); return out(b, 'build', 'Smoke test every new build first: register, login, dashboard, one transfer. Then retest the fixes.'); }
  if (/\b(release|launch|go.?live|go.?no.?go|deadline|code freeze|sign.?off|due date)\b/.test(low) && !/\b(what is|what's|what are|explain|how does|how do|meaning of|define)\b.*(go.?\/?.?no.?go|sign.?off|exit criteria)/.test(low)) return out(releaseAnswer(id, low), 'release', 'Exit criteria: no open Critical or High bugs and all P0 stories verified. The go/no-go meeting decides.');
  if (/(sprint|board|burn ?down|velocity).*(status|progress|going|how)|how.*(is|are).*(sprint|team|board)|who is (blocked|free)|any blockers?/.test(low)) return out(sprintAnswer(id), 'sprint');
  if (WORK_RE.test(low) && id !== 'akhil') { let b = []; try { b = script().workBrief(id); } catch (e) {} if (b.length) return out(b.slice(0, 3).join(' '), 'work', b.slice(3).join(' ') || null); }

  const plain = /^(what('s| is| are)|how (much|many|long)|tell me|which|where)\b/.test(low) && words <= 10;
  const tryKB = () => { try { const k = script().clarify(t, id); if (k) return out(k, 'kb'); } catch (e) {} return null; };
  const tryFacts = () => {
  const ctxObj = { meetingsLine: meetingsLine() };
  for (const f of FACTS) {
    if (!f.re.test(low)) continue;
    const a = AREAS[f.area]; const can = a.can.includes('*') || a.can.includes(id);
    if (f.by && f.by[id]) return out(f.by[id], f.id, f.more);
    if (!can) return out(redirect(id, f.area), f.id);
    const txt = typeof f.text === 'function' ? f.text(ctxObj) : f.text; const open = Math.random() < .5 ? (OPEN[id] || '') : '';
    return out(open + (/[,:] $/.test(open) && /^[A-Z]/.test(txt) && !/^(OTP|PIN|PROJ|API|IT)/.test(txt) ? txt.charAt(0).toLowerCase() + txt.slice(1) : txt), f.id, f.more);
  }
  return null;
  };
  let r1 = plain ? tryFacts() : tryKB(); if (r1) return r1;
  r1 = plain ? tryKB() : tryFacts(); if (r1) return r1;

  // 9. honest fallback that stays on topic
  if (words <= 3 && !/[?]/.test(t) && !areaOf(t)) return out(pick(['Sorry, I did not get that. Can you say it as a full question?', 'Hmm, I did not follow. Could you rephrase?']), 'fallback');
  const kw = keywords(t).slice(0, 3); const area = areaOf(t); const about = kw.length ? ' about ' + kw.join(' ') : '';
  if (area && AREAS[area].owner !== id && !AREAS[area].can.includes(id)) return out(redirect(id, area), 'redirect');
  const ask = { meera: 'I do not have a clear answer' + about + ' yet. Which story and which scenario are you checking?', ravi: 'Hmm, not sure' + about + '. Which flow are you on, and what did you see?', sneha: 'That is not specified in the acceptance criteria' + about + '. Give me the exact scenario and I will check with Arjun, then update the story.', arjun: 'Let us not decide that in chat. Ring me, or write it as a question on the story.', vikram: 'Not sure I follow' + about + '. Is this a blocker? Tell me what you need and who from.', rajesh: 'That is not covered in the specification' + about + '. State the exact scenario.', priya: 'Need more context' + about + '. Which API or screen, which build, and what did you expect?', rahul: 'Hmm, I am not sure' + about + '. Can you give me the exact steps?', karthik: 'I am not sure' + about + ' 😅 Let me ask Priya and come back to you. What is the exact case?', ananya: 'Could you tell me which screen and which state' + about + '? I can then check it.', mohit: 'What exactly? Which screen and device?', fatima: 'Could you tell me which screen or flow you mean' + about + '? I will check the design.', sri: 'Be specific' + about + ': which environment, which build, what error?', pooja: 'Hmm, I am not sure' + about + ' 😊 Can you tell me a bit more? If it is an IT thing, raise a ticket in People.', it: 'Could you raise a ticket in People with the details' + about + '?' }[id] || 'Could you tell me a bit more' + about + '?';
  return out(ask, 'fallback');
}
function ownerFor(text) { const a = areaOf(text); return a ? AREAS[a].owner : null; }
module.exports = { reply, ownerFor, areaOf };
