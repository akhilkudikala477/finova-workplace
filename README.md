# Finova Workplace - practise QA inside a real-feeling software company

A local app that simulates a software company around a demo banking product (Finova).
You are **Akhil, QA Engineer**. The team (16 people) are bots with personalities. They chat, mail, invite you to meetings,
ship builds, argue, push back on your bugs and react to how you work.

## Run it (Windows, Mac or Linux)
1. Install Node.js LTS (https://nodejs.org) - version 18 or newer.
2. Open a terminal in this folder and run:
   ```
   npm install
   npm start
   ```
3. Open http://localhost:3000 and click "Start Day 1".

Windows shortcut: double-click `start.bat`.

## Make the bots smarter (optional)
Without a key the bots use scripted replies (good, but repeat themselves).
For free-form conversation create a file named `.env` next to package.json:
```
ANTHROPIC_API_KEY=your-key-here
ANTHROPIC_MODEL=claude-haiku-5-5
```
Restart. Coach > Cost shows the estimated spend. Settings: botMode = scripted / mixed / live.

## What is inside (dock on the left)
| App | Real-world equivalent | What you do there |
|---|---|---|
| Chat | Slack | channels, DMs, threads, mentions, polls, reactions, files |
| Mail | Gmail | HR/IT mails, EOD status mail, meeting minutes, escalations |
| Calendar | Google Calendar | standups, KT, refinement, triage, check-in, go/no-go. Press Join |
| Board | Jira | sprint board, backlog, create bugs, comments, workflow |
| Tests | TestRail/Zephyr | write and run test cases, ask Meera for a review |
| Wiki | Confluence | BRD rules, API reference, environments, Remote Work Playbook |
| Code | GitHub | open a pull request with your automation script, Ravi reviews it |
| Finova | the product | the demo bank (web, 375px mobile view, admin page, Swagger) |
| CI | Jenkins | builds, commits, release notes, ask Sri for the next build |
| API | Postman | pre-loaded collection against the Finova API |
| DB / Logs | DB console / log viewer | read-only SQL and application logs |
| People | HR + IT portal | onboarding checklist, asset form, IT tickets |
| Drive | shared drive | templates (test case, EOD, test plan, summary) |
| Notes | notes + to-do | your own notes |
| Coach (top right) | - | /feedback, /hint, /progress, /interview, /export, /reveal |

## The story
Day 1: laptop, accounts, intro standup, 1:1 with Meera, product KT with Sneha, lunch poll, env setup, first build, EOD mail.
Then 14 working days (weekends skipped): refinement, investor demo pressure, late builds, a staging outage, a requirement change,
a design change, a partner-bank escalation, a production incident, a missed requirement, triage meetings, a release candidate,
regression, retro, review, and a go/no-go meeting where YOU recommend GO or NO-GO. The outcome mail depends on your decision and what you found.

## How the hidden bugs work
35 defects are seeded in `hidden/bugs.json` and switched on/off per build (build 1 has most; later builds fix some, add regressions).
Nothing tells you where they are. Developers confirm a bug only if your report describes it clearly (steps, expected, actual, environment, evidence).
Vague reports are bounced; unreproducible ones are marked "Cannot reproduce". Use Coach > Hint for a nudge, Coach > Reveal only at the end.

## Working remotely: how to make your work visible
Open Wiki > "Remote Work Playbook". Short version: standup post in the morning, tickets always up to date,
a "build verified" note after each build, a 3-line summary after calls, and an EOD mail every day (the simulation checks this).

## Commands
- `npm start` start the app
- `npm run reset` wipe progress and restart from Day 1 (or Coach > Reset)
- `npm run backup` copy your progress to `backups/`
- Useful staging helpers: `/finova-api/dev/sms` (OTP inbox), `POST /finova-api/dev/time-shift {"minutes":6}`, Admin page `/finova/admin.html`

## Files
server/ (people, bots, events, meetings, bug logic, Finova API) - public/ (UI) - hidden/bugs.json (do not open if you want to find them yourself) - data/ (your progress)

## Run it as a real server (recommended for practice)
1. Install Node.js 18+ from nodejs.org
2. In this folder run: `npm install` then `npm start`   (Windows: double-click start.bat)
3. Open http://localhost:3000

Includes: chat, mail, calendar, board, tests, wiki, code review, CI, API client, DB, logs, drive, notes, coach,
meetings, voice calls and huddles with AI teammates (click 📞 Call in a DM), and the Finova banking app with 35 hidden bugs.
Optional live AI for the bots: copy .env.example to .env and add ANTHROPIC_API_KEY.

## Browser-only version
`browser-build/` compiles the same backend + frontend into static files (no server) - see `dist-ready/`.
Open `dist-ready/index.html` through any static host. Rebuild: `cd browser-build && npm i && node build.js && node assemble.js`.

## What changed in v2 (chat that really answers)
- New reply engine (server/brain.js + brain-facts.js): bots understand the question and answer from their role, with the actual business rules.
- Live answers: build status and next build, ticket status (ask "status of PROJ-131"), your open bugs, sprint board, release date.
- Follow-ups work ("why?", "explain more"), small talk, call requests, "who is the product owner?", "who should I ask?".
- Not their area? They say who owns it. Unknown? They ask a clarifying question instead of random tips.
- Voice calls and huddles use the same engine. Faster typing delay. Fixed: "easy" difficulty no longer makes bots busy.

## What changed in v3 (meetings you run yourself)
- Calendar > "Schedule meeting": 12 templates from real Scrum practice (standup, planning, refinement, review/demo, retro, bug triage, go/no-go,
  three amigos, test plan review, 1:1, post-mortem, custom) with realistic agendas and default attendees. Choose any teammates, day, time, duration, agenda.
- Invitees reply like real people: accept, decline (clash, lunch hour, no agenda, after hours) or tentative. Reminder 5 min before, a nudge if you are late.
- Join runs the meeting with the people who accepted. Bug triage uses your real open bugs; go/no-go decides from your real severity numbers.
- Minutes are mailed afterwards. New wiki pages: Scrum ceremonies and timeboxes, bug triage/SLAs, go/no-go gates, post-mortems. Bots can explain all of it.
