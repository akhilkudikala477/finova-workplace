const { PEOPLE, CHANNELS } = require('./people');

const STORIES = [
  ['PROJ-101','story','Registration: mobile + OTP + password','As a new customer, I want to register with my mobile number and set a password, so that I can create an account.','P0',5,'rahul','In Progress',
   ['User enters a 10-digit mobile number; system validates format and uniqueness.','OTP is sent to the number on registration; user enters a 6-digit OTP.','OTP expires after 5 minutes; expired OTP is rejected.','User sets a password meeting policy: min 8 chars, >=1 uppercase, >=1 digit, >=1 special char.','On successful registration, user is logged in and a wallet is auto-created.','On failure, clear error messages are shown; no partial account is created.']],
  ['PROJ-102','story','Dashboard: account overview','As a logged-in user, I want to view my account overview (balance, recent transactions, pending UPI requests), so that I know where my money stands.','P0',5,'ananya','In QA',
   ['Dashboard shows: account balance, available balance, last 5 transactions, pending UPI requests.','Balance reflects real-time; refreshes on pull-to-refresh / "Sync now".','Empty states shown when no transactions / no pending requests.','Loading skeleton shown during data fetch.','Currency is INR; amounts shown with proper formatting (e.g. Rs 1,23,456.78).']],
  ['PROJ-103','story','Money transfer by mobile number','As a customer, I want to transfer money to another internal Finova account using just a mobile number, so that I can move money quickly.','P0',8,'rahul','In Progress',
   ['User enters recipient mobile number; system validates it belongs to an active Finova account.','User enters amount (min Rs 1, max Rs 2,00,000 per transaction, Rs 5,00,000/day cap).','User adds an optional note (max 50 chars).','User confirms via PIN entry.','On success: debit sender, credit receiver, both get transaction receipts, status = SUCCESS.','On failure: money is NOT debited; user sees a clear error.','Recipient sees the credit in their dashboard / transaction history.']],
  ['PROJ-104','story','UPI payment integration (collect + send)','UPI collect and send via the NPCI sandbox. API contract still finalizing; spillover risk.','P1',8,'karthik','In Progress',['Collect request can be created for another user.','Payer sees pending requests on the dashboard.','Payer can approve a request; amount moves.']],
  ['PROJ-105','task','Login screen redesign','Apply the new design system to the login screen.','P2',3,'ananya','To Do',[]],
  ['PROJ-106','task','Set up test-finova-01 environment','Seeded data environment for QA.','P1',5,'sri','In Progress',[]],
  ['PROJ-107','task','Add rate limiting on auth endpoints','Throttle login and OTP endpoints.','P1',3,'priya','To Do',[]],
  ['PROJ-108','task','Flutter: biometric login spike','Spike for fingerprint login.','P3',3,'mohit','To Do',[]],
  ['PROJ-109','task','Swagger descriptions cleanup','Add examples and error codes to OpenAPI.','P2',2,'karthik','Done',[]],
  ['PROJ-110','task','Design: receipt screen','Final design for the transaction receipt.','P2',2,'fatima','Done',[]]
];

function fresh() {
  const issues = STORIES.map(s => ({
    id:s[0], type:s[1], title:s[2], description:s[3], priority:s[4], points:s[5], assignee:s[6], reporter:'sneha',
    status:s[7], labels:['sprint-1'], ac:s[8], comments:[], history:[], build:null, severity:null, createdSim:{day:0,minute:600}
  }));
  return {
    version: 1,
    clock: { day:1, minute: 9*60+25, running:true },
    settings: { botMode:'mixed', speed:10, sound:true, difficulty:'realistic' },
    users: PEOPLE, channels: CHANNELS,
    messages: [], mails: [], issues, tests: [], prs: [], builds: [],
    fired: {}, meeting: null, finovaBuild: 1, outage: false,
    nextIssue: 131, nextMsg: 1, nextMail: 1, nextTest: 1, nextPr: 1,
    rsvp: {}, notes: '', todos: [], tickets: [], flags: {}, attendance: [],
    onboarding: [
      { id:'laptop', label:'Collect laptop from IT desk and sign the asset form', done:false },
      { id:'email', label:'Confirm email account works (MailBox)', done:false },
      { id:'slack', label:'Join Slack channels (#finova-dev, #finova-qa)', done:false },
      { id:'vpn', label:'Set up VPN and access to staging', done:false },
      { id:'jira', label:'Log in to TrackBoard (Jira) and open the Sprint 1 board', done:false },
      { id:'postman', label:'Import the Postman collection in ApiPad', done:false },
      { id:'policy', label:'Read and acknowledge the Code of Conduct and Security Policy', done:false },
      { id:'payroll', label:'Submit payroll and bank details form', done:false },
      { id:'idcard', label:'Collect ID card from reception', done:false }
    ],
    assetSigned: false, policyAck: false,
    interview: { asked:[], last:null }, coach: { lastHintCat:null, hints:0, revealed:false },
    stats: { chatsSent:0, mailsSent:0 }
  };
}
module.exports = { fresh };
