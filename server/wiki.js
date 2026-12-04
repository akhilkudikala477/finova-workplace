// WikiPad pages (markdown-lite: #, ##, -, `code`, tables with |)
module.exports = [
{ id:'overview', title:'Finova - Product Overview', body:`# Finova - Product Overview
Finova is a digital banking platform for retail customers: neo-bank + UPI + wallet + basic investment.
Release 1.0 "First Public Launch": **15 Dec 2026**. Code freeze **11 Dec**.

## Surfaces
- Web app (React) - open **Finova Web** from the dock
- Mobile app (Flutter) - for this practice, test the web app at a 375px wide window
- REST API - base URL \`/finova-api\`, Swagger at \`/finova-api/swagger\`

## Sprint 1 scope
- PROJ-101 Registration (mobile + OTP + password + PIN)
- PROJ-102 Dashboard
- PROJ-103 Money transfer (internal Finova accounts)
- PROJ-104 UPI collect/send (in progress, NPCI sandbox mocked)

## Out of scope for 1.0
Investments, credit cards, international transfers, KYC document upload.` },

{ id:'env', title:'Environments & Test Data', body:`# Environments & Test Data
| Env | URL | Notes |
|---|---|---|
| staging | /finova/ and /finova-api | shared, new builds from develop |
| test-finova-01 | (being set up by Sri) | seeded data, coming soon |

## Seeded accounts on staging (password Test@1234)
| Mobile | Name | PIN | Notes |
|---|---|---|---|
| 9000000001 | Rahul Test | 1234 | ~1.25 lakh balance |
| 9000000002 | Ananya Test | 4321 | ~25 lakh balance, good for limit tests |
| 9000000003 | Low Balance | 1111 | Rs 100 balance |
| 9000000004 | Many Txns | 2222 | 120 transactions (history/perf tests) |
| 9000000005 | Empty User | 3333 | no transactions |

New registrations get a Rs 10,000 sign-up balance on staging.

## Staging helpers (not available in production)
- OTP SMS: **SMS inbox** in Finova Web, or \`GET /finova-api/dev/sms\`
- Time shift: \`POST /finova-api/dev/time-shift {"minutes":6}\` moves the server clock forward (OTP and token expiry tests)
- Admin page: /finova/admin.html (unlock accounts, add money, generate transactions)
- Logs: LogScope. Database: DataPeek (read-only)` },

{ id:'api', title:'Finova API Quick Reference', body:`# Finova API (v1)
Auth: \`Authorization: Bearer <token>\` from login.

| Method | Path | Purpose |
|---|---|---|
| POST | /v1/register/otp | send OTP to a mobile |
| POST | /v1/register/verify | verify OTP, set password + PIN, create wallet |
| POST | /v1/login | mobile + password |
| GET | /v1/dashboard | balance, last 5 txns, pending UPI requests |
| GET | /v1/transactions | own transaction history |
| POST | /v1/transfer | send money to a Finova mobile |
| GET | /v1/receipts/{id} | transaction receipt |
| POST | /v1/upi/collect | request money (UPI collect) |
| POST | /v1/upi/pay/{id} | pay a pending UPI request |

Open Swagger for schemas. Postman collection: open ApiPad, Collection tab.` },

{ id:'rules', title:'Business Rules (from BRD)', body:`# Business Rules
## Registration (PROJ-101)
- Mobile: 10 digits, unique. OTP: 6 digits, valid 5 minutes.
- Password: min 8 chars, 1 uppercase, 1 digit, 1 special character. PIN: 4 digits.
- On failure no partial account is created.
## Dashboard (PROJ-102)
- Balance, available balance, last 5 transactions, pending UPI requests. INR with Indian grouping (Rs 1,23,456.78).
## Transfer (PROJ-103)
- Min Rs 1, max Rs 2,00,000 per transaction, Rs 5,00,000 per day. Note max 50 characters.
- PIN required. On failure money is NOT debited.
## Security (Architecture)
- Tokens expire after 15 minutes. 5 wrong PINs lock the account. Passwords must never be logged.` },

{ id:'qa-onboarding', title:'QA Onboarding Guide', body:`# QA Onboarding Guide
1. Read the Product Overview and Business Rules.
2. Get the Postman seed collection (ApiPad) and test accounts (Environments page).
3. For each story: write test cases (positive, negative, boundary, security, usability) in TestVault and link them to the story.
4. Test every build: smoke first, then story testing, then regression.
5. Raise bugs in TrackBoard with the bug template. Retest fixes and close or reopen.
6. Send an EOD status mail to Meera every day.
## Severity guide
- **Critical**: money/data loss, security hole, app unusable
- **High**: major feature broken, no workaround
- **Medium**: feature broken but workaround exists
- **Low**: cosmetic or minor` },

{ id:'bug-template', title:'Bug Report Template', body:`# Bug Report Template
**Title**: [Area] short description of the failure
**Environment**: staging, build number, browser/device
**Steps to reproduce**:
1. ...
2. ...
**Expected result**: (cite the acceptance criterion)
**Actual result**:
**Evidence**: screenshot, API request/response, log lines
**Severity / Priority**
**Notes**: frequency, workaround, related bugs
Vague bugs get bounced back. Developers respond faster to bugs with an exact request, response and log line.` },

{ id:'test-strategy', title:'Test Strategy (Release 1.0)', body:`# Test Strategy
- **Smoke** on every build (register, login, dashboard, transfer)
- **Functional** per story using acceptance criteria
- **Negative & boundary**: min/max amounts, limits, expiry times
- **API** testing with Postman before UI
- **Security**: auth, IDOR, token expiry, sensitive data in logs
- **Concurrency**: double submit, parallel requests
- **Performance**: JMeter on dashboard/transfer before launch
- **Compatibility**: BrowserStack - Chrome, Safari, Android Chrome
- **Regression**: full cycle before go/no-go
Exit criteria: no open Critical/High bugs, all P0 stories verified.` },

{ id:'standards', title:'Coding & Testing Standards', body:`# Standards
- Test case naming: TC-<story>-<number>, e.g. TC-101-01
- One expected result per step, no vague words ("works fine")
- Automation: Playwright for UI, REST-assured/Postman for API. Page Object pattern. No hard sleeps.
- Pull requests need one review. Include what you tested.
- Never put real data or credentials in test scripts.` },


{ id:'ceremonies', title:'How real teams run Scrum (ceremonies and timeboxes)', body:`# How real teams run Scrum
Most product teams work in sprints (1 to 4 weeks, ours is 2). These are the standard meetings and their usual timeboxes for a 2 week sprint:
| Meeting | Purpose | Timebox | Output |
|---|---|---|---|
| Sprint planning | Decide what to deliver and how | about 2 hours | Sprint backlog |
| Daily standup | Share progress, surface blockers | 15 minutes or less, every morning | Aligned team, blockers visible |
| Backlog refinement | Clarify and estimate upcoming stories | about 1 hour per week | Stories that are Ready |
| Sprint review (demo) | Show Done work to stakeholders, collect feedback | about 90 minutes | Feedback, backlog changes |
| Retrospective | Improve how the team works | about 90 minutes | 2 or 3 actions with owners |

## Where QA fits
- Refinement: ask the "what if" questions (limits, failures, security) before code exists.
- Planning: give a test-effort estimate, not just dev estimates. Testing is part of Done.
- Standup: say what you tested, what you will test and what blocks you. It is not a status report for managers.
- Review: share quality status with numbers (cases run, bugs by severity, risks).
- Retro: bring facts (late builds, bugs without logs) and suggest one fix.

## Definition of Ready (story can enter a sprint)
Clear acceptance criteria, estimated, dependencies known, test data available, designs attached if needed.
## Definition of Done (story can be called finished)
Code reviewed and merged, unit tests pass, tested by QA against every acceptance criterion, no open Critical or High bugs on the story, deployed to staging, documentation updated.

Use **Calendar > Schedule meeting** to run any of these yourself.
Sources: Atlassian "A guide to agile ceremonies and scrum meetings" (atlassian.com/agile/scrum/ceremonies).` },

{ id:'triage', title:'Bug triage, severity, priority and SLAs', body:`# Bug triage
A triage meeting decides, for every open defect: fix now, defer (with conditions), mitigate, or hotfix. It is owned by the QA lead or release manager.
## Who attends and why
- QA: confirms reproduction and severity. Dev: root cause and fix effort. Product Owner: business impact. DevOps: deployment and rollback impact. Security joins for data exposure.
## What every bug needs
ID, title, environment and build, exact steps, expected vs actual, severity, customer impact, reproducibility, logs or screenshots.
## Severity vs priority
Severity is technical impact. Priority is business urgency. A typo on the login page is Low severity but may be a High priority.
## Example SLAs (teams set their own)
| Priority | Acknowledge | Fix |
|---|---|---|
| P0 / Critical | 15-30 minutes | hotfix within about 4 hours |
| P1 / High | 1 hour | 24-72 hours |
| P2 / Medium | next triage | next release or patch |
| P3 / Low | backlog | when scheduled |
## A 45 minute triage agenda
1. Scoreboard of open defects, new P0/P1, SLA misses (5 min)
2. Review the top 3-5 risks with repro and fix estimate (15 min)
3. Decide fix, defer, mitigate or hotfix, assign owner and date (10 min)
4. Dependencies, rollback, monitoring (10 min)
5. Confirm tracker updates, verification owners, next check-in (5 min)
Outputs: updated status and owner on each bug, a decision record, a readiness count by severity.
Source: published bug triage and go/no-go decision framework (dev.to, beefedai).` },

{ id:'gonogo', title:'Release go / no-go and readiness checklist', body:`# Go / No-Go
Release gates commonly used:
- **Feature complete (about T-7 days):** no open P0 bugs, P1s have a mitigation plan and an owner, monitoring defined.
- **Release candidate (about T-3 days):** no unresolved P0, P1 fixed and verified, remaining P2s have a deferral or rollback note.
- **Final decision (hours before deploy):** zero blockers, sign-off from release manager, QA lead, product owner, DevOps and security.
Rule of thumb: any defect that blocks money movement or exposes data is a No-Go unless a tested mitigation exists and the product owner accepts the residual risk.
## Readiness checklist
- Every open defect has severity, impact, steps and evidence
- Top 5 risks have owners and ETAs
- Rollback plan confirmed for the release candidate
- Monitoring dashboards and alert targets defined
- Stakeholders told the decision, with an action plan if it is No-Go
## QA's job in the meeting
Give a clear recommendation with numbers: open bugs by severity, test cases passed and failed, what is not tested yet, and the risks. Do not say "it looks fine".
Finova: code freeze 11 Dec, launch 15 Dec.` },

{ id:'postmortem', title:'Incidents and blameless post-mortems', body:`# Incident handling
1. Detect and acknowledge (alerts, a tester or a customer reports it).
2. Communicate in the incident channel with a short status every 30 minutes.
3. Mitigate first (restart, rollback), investigate after.
4. Write a post-mortem within a few days.
## Blameless post-mortem outline
Timeline, impact, root cause, what went well, what went badly, action items with owner and date. Fix the system, not the person.
## QA's part
Report with time, environment and error text. Afterwards add a regression test and a monitoring check so it is caught earlier next time.` },

{ id:'remote', title:'Remote Work Playbook (how to show your work)', body:`# Remote Work Playbook
Working remotely means your work is only visible if you make it visible.
## Daily rhythm
- **Start of day**: post in #standup: Yesterday / Today / Blockers (3 lines).
- **During the day**: keep your Jira tickets up to date. The board is the source of truth.
- **End of day**: EOD status mail to your lead: done, in progress, blocked, plan for tomorrow, risks.
## Communication rules
- Use chat for quick questions, **email** for decisions that need a record, **Jira comments** for anything about a ticket.
- After a call, write a 3-line summary in the channel so absent people can follow.
- Ask early. If you are blocked for more than an hour, say so with what you tried.
- Set your status (in a meeting, away) and reply within a reasonable time.
## Making your QA work visible
- Link every test case to a story. Link every bug to a story or test.
- Post a short "build verified" note in #finova-qa after each build: tested, passed, failed, open risks.
- Share your test plan and regression results before the release meeting, not during it.
## Status mail template
Subject: EOD Status - <date>
Done: ...
In progress: ...
Blockers/risks: ...
Plan for tomorrow: ...` }
];
