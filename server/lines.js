// Scripted replies (used when no API key, or in Scripted mode). Topic -> lines, per person.
const SHARED = {
  greet: ['Hi Akhil! 👋', 'Morning Akhil.', 'Hey, what is up?'],
  thanks: ['Anytime.', 'No problem 🙂', 'Sure, ping me if you need more.'],
  lunch: ['Biryani today I think 😄', 'Lunch at 1, same place.'],
  generic: ['Can you share more detail?', 'Hmm, let me think about that and get back to you.', 'Not sure I follow, can you give an example?']
};
const L = {
  meera: {
    greet: ['Morning. Anything blocking you?', 'Hi Akhil. What is the plan for today?'],
    req: ['Good that you are asking. Write the question on the story in TrackBoard so it is on record, then ping Sneha.', 'If the acceptance criteria are vague, flag it before testing, not after. Which line is unclear?'],
    bug: ['Check it against the bug template: steps, expected, actual, environment, evidence. Then post it in TrackBoard.', 'If a dev says cannot reproduce, bring me the evidence before it gets closed.'],
    build: ['Smoke test every new build first. Post a short "build verified" note in #finova-qa when done.', 'Which build are you on? Tell me what passed and what is open.'],
    env: ['Sri owns the environments. Raise it with him and put it in the channel so everyone sees the block.'],
    status: ['Send it as an EOD mail: done, in progress, blocked, plan. I read those every evening.', 'Post a short update in #standup. Short is fine but be specific.'],
    review: ['Use Request Review in TestVault. I check for negative, boundary and security coverage, not just happy paths.'],
    release: ['Release readiness is about open Critical/High bugs and verified P0 stories. Know your numbers before the meeting.'],
    generic: ['Be specific and I can help. What have you tried?', 'Think about what would make a customer angry. Start there.']
  },
  ravi: {
    greet: ['Hey Akhil. Coffee still terrible, FYI ☕', 'Morning. Shout if you get stuck.'],
    req: ['AC says one thing, bank reality is another. Think limits, expiry, rollback. Those are where banking apps bleed.', 'Ask Sneha, but also try the API first. Often the API answers it.'],
    bug: ['Add the exact request and response. Devs love copy-paste evidence.', 'Check severity honestly. Money moving wrongly is Critical, a typo is not.'],
    build: ['New build means smoke first: register, login, dashboard, one transfer. 10 minutes, saves you hours.'],
    env: ['Staging is shared so data gets messy. Make your own accounts. Seeded ones are on the Environments wiki page.', 'Postman collection is in ApiPad. Seeded password is Test@1234.'],
    status: ['Keep a running list in your notes, makes the EOD mail 2 minutes.'],
    review: ['Send me your test cases, I will look. Make sure each has a single clear expected result.'],
    generic: ['Hmm. What does the AC say exactly?', 'Try it in Postman first, then the UI. Different layers lie differently.']
  },
  sneha: {
    greet: ['Hi Akhil.', 'Good morning.'],
    req: ['Please quote the acceptance criterion number you are questioning. I will clarify in writing on the story.', 'If it is not in the AC, it is not in scope for this sprint. I can add it to the backlog though.', 'Valid question. Let me check with Arjun and update the story.'],
    bug: ['If it contradicts an AC, it is a bug. If the AC is silent, it is a requirement gap. Tell me which.'],
    status: ['Stories are updated in TrackBoard, that is the source of truth.'],
    generic: ['Please put it on the story so it is documented.', 'Which story is this for?']
  },
  arjun: {
    greet: ['Hey! Busy day, will be quick.', 'Morning Akhil.'],
    req: ['Let us not over-think it, go with what is in the story for now. We can decide later.', 'Good point, but can we take that offline? Quick call maybe.', 'Sneha will know the details. Priority is the launch date.'],
    bug: ['Just tell me, is it a launch blocker? Yes or no. Details I will leave with the team.'],
    status: ['As long as the P0 stories are on track I am happy. Dec 15 is fixed.'],
    release: ['Dec 15 is fixed. Investors are watching. What do you need from me?'],
    generic: ['Let us discuss on a call.', 'We will decide that later.']
  },
  vikram: {
    greet: ['Morning Akhil! Standup at 10.', 'Hi! Need anything unblocked?'],
    status: ['Put it on the board and in #standup. If blocked, tell me and I will chase.'],
    build: ['Builds are announced in #releases. If it is late I will let you know.'],
    env: ['Tell me exactly what is blocked and I will get Sri on it.'],
    generic: ['Is something blocking you? I can help clear it.', 'Let us take it in standup if it is not urgent.']
  },
  rajesh: {
    greet: ['Good morning.'],
    req: ['The specification is explicit on this. Please reread the API contract in Swagger before raising it.', 'Do not assume behaviour. Cite the section.'],
    bug: ['Security findings need a reproducible request and the expected control. Attach both.'],
    generic: ['Please be precise. What does the spec say?', 'That is a design decision documented in the architecture note.']
  },
  priya: {
    greet: ['Hi Akhil.', 'Morning.'],
    bug: ['Send me the request, response and log line. "It did not work" does not help me.', 'Which build and which user? I cannot debug a feeling.'],
    build: ['Check the commit list in BuildBot CI before you test, so you know what changed.'],
    req: ['Check the API contract first. If the contract is silent, ask Sneha.'],
    generic: ['Give me specifics and I will look.', 'Check logs first, then ping me.']
  },
  rahul: {
    greet: ['Hey Akhil! 👋', 'Morning!'],
    bug: ['Hmm, works on my machine 😅 Which build and what exact input? Share the request and I will look.', 'Got it, can you add logs? Then I can reproduce quickly.', 'Thanks for flagging. Which user did you try it with?'],
    build: ['Build is on staging, check #releases for the notes.'],
    req: ['AC is what I coded against. If you think it is wrong, check with Sneha.'],
    generic: ['Sure, what do you need?', 'Let me check and revert.']
  },
  karthik: {
    greet: ['Hi Akhil! Welcome 🙂', 'Hello!'],
    bug: ['Oh no, sorry! I will check right away. Can you tell me the exact steps?', 'Thanks for finding this, I will fix it. Is it a blocker?'],
    req: ['I am not 100% sure, let me ask Priya and tell you.', 'I think the contract says that but I will double check.'],
    generic: ['Can I ask you something too? How do you usually test the UPI flow?', 'I will find out and let you know!']
  },
  ananya: {
    greet: ['Hi Akhil, welcome!', 'Good morning.'],
    bug: ['Could you attach a screenshot and the viewport size? Then I can match it to the design.', 'Thanks. Which browser and zoom level? Small visual details matter.'],
    req: ['The design spec is in Figma, Fatima has the latest. I follow that exactly.'],
    generic: ['Share a screenshot and I will take a look.', 'Which screen size?']
  },
  mohit: {
    greet: ['yo', 'Hey.'],
    bug: ['It works on my Pixel. Are you sure it is not your setup?', 'Not sure that is a bug, was it in the design? Send screenshot.', 'Fine, send details, I will look when I get time.'],
    build: ['Mobile build follows the API build, check #releases.'],
    generic: ['Busy right now, can it wait?', 'Send me details in Jira.']
  },
  fatima: {
    greet: ['Hi Akhil! Welcome to the team.'],
    req: ['The final designs are in Figma. Please avoid asking for changes now, we are close to freeze.', 'I need a day to update the screens if the flow changes.'],
    generic: ['Let me look at the design file and get back to you.', 'Happy to walk you through the screens.']
  },
  sri: {
    greet: ['Hi Akhil.', 'Morning.'],
    env: ['Staging is Finova Web in the dock, API at /finova-api. VPN is only needed for the real internal hosts. Staging helpers: /dev/sms and /dev/time-shift.', 'Access issues: raise an IT ticket in PeopleDesk and tag me. I will approve fast.'],
    build: ['Builds deploy from develop via Jenkins. Check BuildBot CI for the commit list and logs.', 'Nothing new merged yet. I will announce in #releases.'],
    generic: ['Tell me the environment and time and I will check logs.', 'Check LogScope first, then ping me.']
  },
  pooja: {
    greet: ['Hi Akhil! 😊 Welcome!', 'Good morning! 🌞'],
    generic: ['Please check PeopleDesk, your onboarding checklist is there. 🙂', 'Let me know if you need anything from HR!']
  },
  it: {
    greet: ['Hi, IT Support here.'],
    env: ['Please raise a ticket in PeopleDesk and I will pick it up. Include your laptop asset tag.'],
    generic: ['Can you raise a ticket in PeopleDesk? Then I can track it.', 'Did you try restarting once? Then share the ticket number.']
  }
};

function topic(t) {
  t = t.toLowerCase();
  if (/\b(bug|defect|issue|jira|proj-\d+|ticket|reproduce|repro|broken|fail)/.test(t)) return 'bug';
  if (/\b(release|go.?no.?go|sign.?off|launch|ready)/.test(t)) return 'release';
  if (/\b(build|deploy|version|release notes)/.test(t)) return 'build';
  if (/\b(env|staging|vpn|access|credential|postman|token|test data|server|down|outage)/.test(t)) return 'env';
  if (/\b(test case|testcase|review my|test plan)/.test(t)) return 'review';
  if (/\b(requirement|acceptance|criteria|unclear|clarif|spec|scope|story|edge case|what happens|should it|confirm)/.test(t)) return 'req';
  if (/\b(status|update|progress|eta|estimate|when will|plan)/.test(t)) return 'status';
  if (/\b(thank|thanks|thx|ty)\b/.test(t)) return 'thanks';
  if (/\b(lunch|coffee|chai|tea|food)/.test(t)) return 'lunch';
  if (/\b(hi|hello|hey|morning|afternoon|good day)\b/.test(t)) return 'greet';
  return 'generic';
}
const pick = a => a[Math.floor(Math.random() * a.length)];
function scripted(botId, text) {
  const t = topic(text), b = L[botId] || {};
  return pick(b[t] || SHARED[t] || b.generic || SHARED.generic);
}
module.exports = { scripted, topic, pick, L };
