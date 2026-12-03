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
