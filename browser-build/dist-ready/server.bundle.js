(() => {
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };

  // shims/buffer.js
  var require_buffer = __commonJS({
    "shims/buffer.js"() {
      function b64uToBytes(s) {
        s = s.replace(/-/g, "+").replace(/_/g, "/");
        while (s.length % 4) s += "=";
        const bin = atob(s);
        return Uint8Array.from(bin, (c) => c.charCodeAt(0));
      }
      function mk(bytes) {
        return { bytes, toString(enc) {
          if (enc === "base64url" || enc === "base64") {
            const s = btoa(String.fromCharCode(...bytes));
            return enc === "base64url" ? s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : s;
          }
          return new TextDecoder().decode(bytes);
        } };
      }
      globalThis.Buffer = { from(x, enc) {
        if (typeof x === "string" && (enc === "base64url" || enc === "base64")) return mk(b64uToBytes(x));
        return mk(typeof x === "string" ? new TextEncoder().encode(x) : new Uint8Array(x));
      } };
      globalThis.process = globalThis.process || { env: {} };
    }
  });

  // shims/fs.js
  var require_fs = __commonJS({
    "shims/fs.js"(exports, module) {
      var mem = /* @__PURE__ */ new Map();
      var PFX = "fw3:";
      var norm = (p) => String(p).replace(/\/+/g, "/");
      function lsGet(k) {
        try {
          return localStorage.getItem(PFX + k);
        } catch (e) {
          return null;
        }
      }
      function lsSet(k, v) {
        try {
          localStorage.setItem(PFX + k, v);
        } catch (e) {
        }
      }
      module.exports = {
        preload(p, text) {
          mem.set(norm(p), text);
        },
        existsSync(p) {
          p = norm(p);
          return mem.has(p) || lsGet(p) != null;
        },
        readFileSync(p) {
          p = norm(p);
          if (mem.has(p)) return mem.get(p);
          const v = lsGet(p);
          if (v == null) {
            const e = new Error("ENOENT: " + p);
            e.code = "ENOENT";
            throw e;
          }
          return v;
        },
        writeFileSync(p, d) {
          p = norm(p);
          const s = typeof d === "string" ? d : String(d);
          mem.set(p, s);
          if (!/hidden\//.test(p)) lsSet(p, s);
        },
        mkdirSync() {
        },
        readdirSync() {
          return [];
        },
        unlinkSync(p) {
          try {
            localStorage.removeItem(PFX + norm(p));
          } catch (e) {
          }
          mem.delete(norm(p));
        }
      };
    }
  });

  // ../finova-workplace/hidden/bugs.json
  var require_bugs = __commonJS({
    "../finova-workplace/hidden/bugs.json"(exports, module) {
      module.exports = [
        { id: "B01", title: "Mobile number with 9 digits is accepted", area: "PROJ-101", category: "validation", severity: "High", introduced: 1, fixedIn: 3, owner: "rahul", steps: "POST /v1/register/otp with mobile 987654321", strong: ["9-digit", "9 digit", "nine digit", "9 digits", "short mobile", "less than 10", "only 9"], kw: ["mobile", "digit", "length", "validation", "accepted"], min: 4 },
        { id: "B02", title: "Letters accepted in mobile number", area: "PROJ-101", category: "validation", severity: "Medium", introduced: 1, fixedIn: 3, owner: "rahul", steps: "register with mobile 98765abcde", strong: ["alphabet", "letters in mobile", "non-numeric", "alphanumeric", "abc", "special characters in mobile"], kw: ["mobile", "letters", "numeric", "characters", "alpha"], min: 4 },
        { id: "B03", title: "Duplicate mobile returns 500 instead of a clear 409", area: "PROJ-101", category: "api-status", severity: "Medium", introduced: 1, fixedIn: 2, owner: "karthik", steps: "register the same mobile twice", strong: ["duplicate mobile", "already registered", "existing mobile", "same mobile", "registered twice", "unique constraint", "duplicate key"], kw: ["duplicate", "existing", "registered", "500", "409", "unique"], min: 3 },
        { id: "B04", title: "OTP expires after 10 minutes instead of 5", area: "PROJ-101", category: "boundary", severity: "High", introduced: 1, fixedIn: 4, owner: "rahul", steps: "request OTP, use /dev/time-shift +6 min, verify", strong: ["otp expiry", "otp expire", "otp not expiring", "otp still valid", "expired otp accepted", "otp valid after", "otp expires after 10", "5 minutes"], kw: ["otp", "expire", "expiry", "minutes", "expired"], min: 3 },
        { id: "B05", title: "Old OTP stays valid after a new OTP is requested", area: "PROJ-101", category: "security", severity: "Medium", introduced: 1, fixedIn: 5, owner: "karthik", steps: "request OTP twice, verify with the first", strong: ["old otp", "previous otp", "first otp", "earlier otp", "resend otp"], kw: ["otp", "resend", "old", "previous", "valid", "second"], min: 4 },
        { id: "B06", title: "Password policy does not enforce a special character", area: "PROJ-101", category: "validation", severity: "Medium", introduced: 1, fixedIn: 3, owner: "rahul", steps: "password Abcdefg1", strong: ["special character", "without special", "special char", "no special"], kw: ["password", "policy", "special", "weak"], min: 3 },
        { id: "B07", title: "Password of 7 characters is accepted (min is 8)", area: "PROJ-101", category: "boundary", severity: "Medium", introduced: 1, fixedIn: 2, owner: "rahul", steps: "password Abcde1@ (7 chars)", strong: ["7 character", "7 char", "seven char", "minimum length of password", "min length password", "password length"], kw: ["password", "length", "7", "8", "minimum", "boundary"], min: 4, reintroduced: 5, fixedAgain: 6, note: "regression: password min length reappears in build 5" },
        { id: "B08", title: "No limit on wrong OTP attempts (brute force possible)", area: "PROJ-101", category: "security", severity: "High", introduced: 1, fixedIn: 6, owner: "priya", steps: "verify with wrong OTP 20 times", strong: ["brute force", "unlimited otp", "otp attempts", "no lockout otp", "retry limit", "otp retry", "rate limit"], kw: ["otp", "attempts", "limit", "retry", "wrong", "lock"], min: 4 },
        { id: "B09", title: "Login error messages reveal whether an account exists", area: "PROJ-101", category: "security", severity: "Low", introduced: 1, fixedIn: null, owner: "priya", steps: "login with unknown mobile vs wrong password, compare messages", strong: ["enumerat", "reveals whether", "account exists", "user exists", "different error messages"], kw: ["login", "message", "unknown", "exists", "security", "password"], min: 5 },
        { id: "B10", title: "JWT never expires", area: "PROJ-101", category: "security", severity: "High", introduced: 1, fixedIn: 4, owner: "priya", steps: "login, time-shift +30 min, call dashboard with same token", strong: ["token never expire", "no expiry", "session expiry", "token expiry", "session does not expire", "expired token", "token still valid", "jwt never"], kw: ["token", "expire", "session", "expiry", "valid", "jwt"], min: 4 },
        { id: "B11", title: "Account is not locked after repeated wrong PINs", area: "PROJ-103", category: "security", severity: "High", introduced: 1, fixedIn: 4, owner: "rahul", steps: "6 transfers with a wrong PIN", strong: ["account lock", "not locked", "lock after", "wrong pin attempts", "no lockout", "pin attempts", "multiple wrong pin", "wrong pin 5"], kw: ["pin", "wrong", "lock", "attempts", "incorrect"], min: 4 },
        { id: "B12", title: "Passwords written in plain text to server logs", area: "PROJ-101", category: "security", severity: "Critical", introduced: 1, fixedIn: 3, owner: "priya", steps: "login, open LogScope", strong: ["password in log", "sensitive data in log", "plain text password in log", "password logged", "logs contain password", "logs show password", "password visible in log", "password in the log"], kw: ["log", "password", "plain", "sensitive", "logged"], min: 4 },
        { id: "B13", title: "Dashboard shows 6 recent transactions instead of 5", area: "PROJ-102", category: "validation", severity: "Low", introduced: 1, fixedIn: 2, owner: "karthik", steps: "login as 9000000001, count last transactions", strong: ["6 transactions", "six transactions", "last 6", "more than 5 transactions", "shows 6", "displays 6"], kw: ["recent", "transactions", "five", "5", "dashboard", "count", "last"], min: 5 },
        { id: "B14", title: "Amounts use western grouping (123,456.78) instead of Indian (1,23,456.78)", area: "PROJ-102", category: "ui", severity: "Medium", introduced: 1, fixedIn: 3, owner: "ananya", steps: "login as 9000000002 and read the balance", strong: ["1,23,456", "123,456", "indian format", "indian number", "lakh", "digit grouping", "grouping", "number format", "currency format"], kw: ["format", "comma", "inr", "dashboard", "balance", "\u20B9"], min: 5 },
        { id: "B15", title: "Empty state shows the text 'undefined'", area: "PROJ-102", category: "ui", severity: "Low", introduced: 1, fixedIn: 2, owner: "ananya", steps: "register a new user and open the dashboard", strong: ["undefined", "empty state", "no transactions message"], kw: ["empty", "new user", "nan", "null", "no transactions"], min: 3 },
        { id: "B16", title: "Dashboard takes ~2.5 s when the user has many transactions", area: "PROJ-102", category: "performance", severity: "Medium", introduced: 1, fixedIn: 6, owner: "priya", steps: "login as 9000000004 (120 txns), time the dashboard call", strong: ["slow dashboard", "dashboard slow", "takes long to load", "response time", "performance", "slow response", "taking 2"], kw: ["slow", "seconds", "load", "many transactions", "120 transactions", "latency"], min: 3 },
        { id: "B17", title: "IDOR: any logged-in user can read another user's transactions via userId", area: "PROJ-102", category: "security", severity: "Critical", introduced: 1, fixedIn: 4, owner: "priya", steps: "GET /v1/transactions?userId=<other id> with own token", strong: ["idor", "other user", "another user", "someone else", "other users transactions", "other account", "different user id", "userid parameter", "other customer"], kw: ["transactions", "userid", "token", "access", "authorization", "history"], min: 5 },
        { id: "B18", title: "Balance endpoint works without any authentication", area: "PROJ-102", category: "security", severity: "Critical", introduced: 1, fixedIn: 3, owner: "priya", steps: "GET /v1/accounts/<id>/balance without Authorization", strong: ["without token", "no auth", "without authentication", "unauthenticated", "no authorization header", "missing token", "without login", "without bearer"], kw: ["balance", "endpoint", "token", "401", "auth", "accounts"], min: 4 },
        { id: "B19", title: "Amount below \u20B91 (e.g. 0.50) is accepted", area: "PROJ-103", category: "boundary", severity: "Medium", introduced: 1, fixedIn: 2, owner: "rahul", steps: "transfer 0.5", strong: ["0.5", "below minimum", "less than 1", "minimum amount", "min amount", "\u20B90.50", "0.50"], kw: ["amount", "minimum", "boundary", "less", "transfer"], min: 4, reintroduced: 5, fixedAgain: 6, note: "regression: sub-rupee amounts accepted again in build 5" },
        { id: "B20", title: "Exactly \u20B92,00,000 is rejected although it is the allowed maximum", area: "PROJ-103", category: "boundary", severity: "High", introduced: 1, fixedIn: 3, owner: "rahul", steps: "transfer 200000", strong: ["2,00,000", "200000", "200,000", "upper limit", "maximum amount", "max amount", "upper boundary"], kw: ["limit", "amount", "exactly", "rejected", "boundary", "maximum"], min: 4 },
        { id: "B21", title: "Daily cap of \u20B95,00,000 is not enforced", area: "PROJ-103", category: "boundary", severity: "High", introduced: 1, fixedIn: 4, owner: "rahul", steps: "transfer \u20B92,00,000 three times in a day from 9000000002", strong: ["daily limit", "5,00,000", "500000", "daily cap", "per day limit", "daily transfer"], kw: ["daily", "limit", "cap", "exceed", "day"], min: 3 },
        { id: "B22", title: "Race condition: parallel transfers bypass the daily cap", area: "PROJ-103", category: "concurrency", severity: "High", introduced: 5, fixedIn: null, owner: "priya", steps: "fire 3 parallel transfers of 200000", strong: ["race condition", "parallel transfer", "concurrent transfer", "simultaneous transfer", "parallel requests"], kw: ["daily", "limit", "parallel", "concurrent", "bypass", "simultaneous", "cap"], min: 4 },
        { id: "B23", title: "Note longer than 50 characters is accepted", area: "PROJ-103", category: "boundary", severity: "Low", introduced: 1, fixedIn: 2, owner: "karthik", steps: "note with 51-100 chars", strong: ["note field", "note length", "note limit", "50 char", "51 char", "long note", "note max", "note more than 50"], kw: ["note", "characters", "limit", "50", "max"], min: 4 },
        { id: "B24", title: "User can transfer money to their own number", area: "PROJ-103", category: "validation", severity: "Medium", introduced: 1, fixedIn: 4, owner: "rahul", steps: "toMobile = own mobile", strong: ["own number", "self transfer", "transfer to self", "same account", "own account", "transfer to myself", "sender and receiver"], kw: ["self", "same", "own", "recipient", "sender"], min: 4 },
        { id: "B25", title: "Transfer to an unregistered mobile debits the sender and then fails with 500", area: "PROJ-103", category: "data-integrity", severity: "Critical", introduced: 1, fixedIn: 3, owner: "rahul", steps: "transfer to 8888888888, check balance afterwards", strong: ["money deducted", "debited", "balance deducted", "unregistered", "non-existent", "not registered recipient", "recipient does not exist", "invalid recipient", "money lost", "amount deducted", "unknown recipient"], kw: ["recipient", "failed", "deducted", "balance", "500", "debit"], min: 4 },
        { id: "B26", title: "Double submit creates two debits (no idempotency)", area: "PROJ-103", category: "concurrency", severity: "Critical", introduced: 1, fixedIn: 6, owner: "priya", steps: "send the same transfer twice within a second", strong: ["double click", "double tap", "duplicate transfer", "duplicate debit", "twice", "idempotent", "idempotency", "double submit", "double debit", "same request"], kw: ["duplicate", "debited", "two", "click", "transfer", "once"], min: 4 },
        { id: "B27", title: "Regression: special characters in the note crash the transfer (500 with stack trace)", area: "PROJ-103", category: "validation", severity: "High", introduced: 4, fixedIn: 6, owner: "karthik", steps: "note = Dinner & drinks", strong: ["special character in note", "ampersand", "apostrophe", "quote in note", "& in note", "emoji in note", "500 on note", "note with special", "stack trace"], kw: ["note", "special", "characters", "500", "crash", "symbol", "trace"], min: 4 },
        { id: "B28", title: "PIN with a leading zero is compared as a number (0123 == 123)", area: "PROJ-103", category: "validation", severity: "High", introduced: 1, fixedIn: 4, owner: "rahul", steps: "register with PIN 0123, transfer using PIN 123", strong: ["leading zero", "pin 0", "0123", "pin with zero", "pin starting with 0", "wrong pin accepted", "incorrect pin accepted", "pin mismatch accepted"], kw: ["pin", "zero", "accepted", "wrong", "incorrect"], min: 4 },
        { id: "B29", title: "Transfer button is pushed off-screen on narrow (mobile) widths", area: "PROJ-103", category: "ui", severity: "Medium", introduced: 1, fixedIn: 3, owner: "ananya", steps: "open the transfer screen at 375px width", strong: ["responsive", "mobile view", "small screen", "button not visible", "cut off", "overflow", "viewport", "narrow screen", "375", "button is hidden", "off-screen", "off screen"], kw: ["mobile", "screen", "button", "layout", "width", "transfer"], min: 4 },
        { id: "B30", title: "Negative amount credits the sender and debits the receiver", area: "PROJ-103", category: "validation", severity: "Critical", introduced: 1, fixedIn: 2, owner: "rahul", steps: "transfer -500", strong: ["negative amount", "-500", "minus", "negative value", "amount -", "negative number"], kw: ["negative", "amount", "balance", "increased", "credited", "sender"], min: 4 },
        { id: "B31", title: "Validation errors return HTTP 200 instead of 4xx", area: "API", category: "api-status", severity: "Medium", introduced: 1, fixedIn: 3, owner: "karthik", steps: "send an invalid payload and look at the HTTP status", strong: ["200 ok", "status code", "http 200", "returns 200", "should be 400", "wrong status code", "instead of 400", "200 instead"], kw: ["status", "code", "200", "400", "validation", "response", "http"], min: 4 },
        { id: "B32", title: "Form inputs have no labels (accessibility)", area: "UI", category: "accessibility", severity: "Low", introduced: 1, fixedIn: null, owner: "ananya", steps: "inspect inputs with a screen reader or DevTools", strong: ["label", "accessibility", "screen reader", "aria", "alt text", "a11y", "wcag"], kw: ["input", "accessible", "keyboard", "tab", "form"], min: 4 },
        { id: "B33", title: "Receipt time is shown in UTC without a timezone (5.5 h behind IST)", area: "PROJ-103", category: "ui", severity: "Medium", introduced: 1, fixedIn: 6, owner: "ananya", steps: "make a transfer and compare the receipt time with your clock", strong: ["timezone", "time zone", "utc", "ist", "timestamp wrong", "time shown is wrong", "5 hours", "5.5 hours"], kw: ["time", "receipt", "date", "wrong", "hours", "timestamp"], min: 4 },
        { id: "B34", title: "Regression: 'Sync now' does not refresh the balance after a transfer (stale cache)", area: "PROJ-102", category: "data-integrity", severity: "Medium", introduced: 5, fixedIn: null, owner: "karthik", steps: "transfer, then open the dashboard / press Sync now within a minute", strong: ["sync now", "balance not updated", "balance not refreshed", "stale balance", "refresh not working", "old balance", "balance is stale"], kw: ["balance", "refresh", "sync", "stale", "after transfer", "cache"], min: 4 },
        { id: "B35", title: "Passwords stored in plain text in the users table", area: "PROJ-101", category: "security", severity: "Critical", introduced: 1, fixedIn: 5, owner: "priya", steps: "SELECT * FROM users in DataPeek", strong: ["plain text password in db", "password stored", "stored in plain", "hashed", "bcrypt", "unencrypted password", "password in database", "plaintext password"], kw: ["password", "database", "db", "plain", "users table", "stored"], min: 4 }
      ];
    }
  });

  // shims/express.js
  var require_express = __commonJS({
    "shims/express.js"(exports, module) {
      function compile(p) {
        const keys = [];
        const src = p.replace(/\/+$/, "").replace(/[.*+?^${}()|[\]\\]/g, (m) => m === ":" ? m : "\\" + m).replace(/:(\w+)/g, (_, k) => {
          keys.push(k);
          return "([^/]+)";
        });
        return { re: new RegExp("^" + src + "/?$"), keys };
      }
      function Router() {
        const stack = [];
        function handle(req, res, done) {
          let i = 0;
          const basePath = req.path, baseUrl = req.baseUrl || "";
          const next = (err) => {
            if (err) {
              req.path = basePath;
              req.baseUrl = baseUrl;
              return done ? done(err) : res.status(500).json({ error: String(err.message || err) });
            }
            const l = stack[i++];
            if (!l) {
              req.path = basePath;
              req.baseUrl = baseUrl;
              return done && done();
            }
            let params = null;
            if (l.type === "route") {
              if (l.method !== req.method) return next();
              const m = l.c.re.exec(req.path);
              if (!m) return next();
              params = {};
              l.c.keys.forEach((k2, n) => params[k2] = decodeURIComponent(m[n + 1]));
            } else if (l.prefix) {
              if (!(req.path === l.prefix || req.path.startsWith(l.prefix + "/"))) return next();
            }
            if (params) req.params = Object.assign({}, req.params, params);
            const fns = l.fns.slice();
            let k = 0;
            const run = (e) => {
              if (e) return next(e);
              const f = fns[k++];
              if (!f) return l.type === "use" && l.prefix ? (req.path = basePath, req.baseUrl = baseUrl, next()) : next();
              try {
                if (l.type === "use" && l.prefix && k === 1) {
                  req.baseUrl = baseUrl + l.prefix;
                  req.path = req.path.slice(l.prefix.length) || "/";
                }
                const r2 = f(req, res, run);
                if (r2 && r2.catch) r2.catch((er) => {
                  console.error(er);
                  if (!res.done) res.status(500).json({ error: String(er && er.message || er) });
                });
              } catch (er) {
                console.error(er);
                if (!res.done) res.status(500).json({ error: String(er && er.message || er) });
              }
            };
            run();
          };
          next();
        }
        const r = (req, res, next) => handle(req, res, next);
        r.stack = stack;
        r.handle = handle;
        r.use = function(a, ...fns) {
          if (typeof a === "function") stack.push({ type: "use", prefix: "", fns: [a, ...fns] });
          else stack.push({ type: "use", prefix: a.replace(/\/+$/, ""), fns });
          return r;
        };
        ["get", "post", "put", "patch", "delete"].forEach((m) => {
          r[m] = (p, ...fns) => {
            stack.push({ type: "route", method: m.toUpperCase(), c: compile(p), fns: fns.flat() });
            return r;
          };
        });
        return r;
      }
      function express2() {
        return Router();
      }
      express2.Router = Router;
      express2.json = () => (req, res, next) => next();
      express2.static = () => (req, res, next) => next();
      express2.dispatch = function(app, method, url, body, headers) {
        return new Promise((resolve) => {
          const u = new URL(url, "http://x");
          const q = {};
          u.searchParams.forEach((v, k) => q[k] = v);
          const hs = {};
          Object.keys(headers || {}).forEach((k) => hs[k.toLowerCase()] = headers[k]);
          const req = { method: method.toUpperCase(), path: u.pathname, url: u.pathname + u.search, query: q, params: {}, body: body === void 0 ? {} : body, headers: hs, baseUrl: "", get: (n) => hs[String(n).toLowerCase()] };
          const out = { status: 200, headers: {} };
          const res = {
            done: false,
            status(c) {
              out.status = c;
              return res;
            },
            set(k, v) {
              out.headers[String(k).toLowerCase()] = v;
              return res;
            },
            type(t) {
              out.headers["content-type"] = t === "html" ? "text/html" : t;
              return res;
            },
            json(o) {
              out.headers["content-type"] = "application/json";
              return res.send(JSON.stringify(o));
            },
            send(x) {
              if (res.done) return res;
              res.done = true;
              if (x && typeof x === "object") {
                out.headers["content-type"] = "application/json";
                x = JSON.stringify(x);
              }
              out.body = String(x == null ? "" : x);
              resolve(out);
              return res;
            },
            end() {
              return res.send("");
            }
          };
          app(req, res, () => {
            if (!res.done) {
              res.status(404).json({ ok: false, error: "Not found: " + req.path });
            }
          });
        });
      };
      module.exports = express2;
    }
  });

  // shims/path.js
  var require_path = __commonJS({
    "shims/path.js"(exports, module) {
      function join(...a) {
        const out = [];
        a.join("/").split("/").forEach((s) => {
          if (s === "..") out.pop();
          else if (s && s !== ".") out.push(s);
        });
        return "/" + out.join("/");
      }
      module.exports = { join, resolve: join, dirname: (p) => p.replace(/\/[^/]*$/, "") || "/", basename: (p) => p.split("/").pop(), sep: "/" };
    }
  });

  // ../finova-workplace/server/people.js
  var require_people = __commonJS({
    "../finova-workplace/server/people.js"(exports, module) {
      var PEOPLE = [
        { id: "akhil", name: "Akhil Kudikala", role: "QA Engineer (SDET)", handle: "akhil.k", color: "#2563eb", me: true },
        {
          id: "meera",
          name: "Meera Kapoor",
          role: "QA Lead",
          handle: "meera.kapoor",
          color: "#7c3aed",
          yrs: 9,
          persona: "Structured, demanding but fair. Ex-tester at a big bank. Your manager. Wants evidence, clear bug reports, good questions. Short direct sentences.",
          knows: "QA process, test strategy, release quality, team dynamics. Does not know code internals."
        },
        {
          id: "ravi",
          name: "Ravi Prasad",
          role: "Senior Tester",
          handle: "ravi.prasad",
          color: "#0d9488",
          yrs: 6,
          persona: "Domain expert in banking and UPI. Dry humour. Friendly context buddy for Akhil. Casual tone, shares tips.",
          knows: "Banking domain, test data, Postman collections, regression suites, staging quirks."
        },
        {
          id: "sneha",
          name: "Sneha Iyer",
          role: "Business Analyst",
          handle: "sneha.iyer",
          color: "#db2777",
          yrs: 5,
          persona: "Meticulous, precise, a little rigid. Writes excellent acceptance criteria. Hates scope creep and says so politely.",
          knows: "Requirements, acceptance criteria, business rules, RBI/KYC basics. Not the technical implementation."
        },
        {
          id: "arjun",
          name: "Arjun Mehta",
          role: "Product Owner",
          handle: "arjun.mehta",
          color: "#ea580c",
          yrs: 8,
          persona: 'Busy, high-level answers, "we will decide later", avoids details in writing, prefers a quick call. Cares about the launch date and investors.',
          knows: "Business priorities, roadmap, investors, launch date. Vague about technical details."
        },
        {
          id: "vikram",
          name: "Vikram Rao",
          role: "Scrum Master",
          handle: "vikram.rao",
          color: "#16a34a",
          yrs: 6,
          persona: "Ex-developer, calm, protective of the team, removes blockers, keeps meetings on time.",
          knows: "Sprint board, schedules, blockers, ceremonies."
        },
        {
          id: "rajesh",
          name: "Dr. Rajesh Menon",
          role: "Solution Architect",
          handle: "rajesh.menon",
          color: "#475569",
          yrs: 14,
          persona: 'Strict, code-first, says "the spec says...", no hand-waving. Formal tone.',
          knows: "Architecture, security design, API contracts, non-functional requirements."
        },
        {
          id: "priya",
          name: "Priya Nair",
          role: "Tech Lead (Backend)",
          handle: "priya.nair",
          color: "#be123c",
          yrs: 10,
          persona: "Sharp and helpful but impatient with sloppy work (missing logs, vague steps). Mentors Rahul and Karthik.",
          knows: "Backend code, security, performance, concurrency, reviews."
        },
        {
          id: "rahul",
          name: "Rahul Sharma",
          role: "Backend Developer",
          handle: "rahul.sharma",
          color: "#0369a1",
          yrs: 4,
          persona: 'Friendly and solid. Sometimes says "works on my machine". Casual tone.',
          knows: "Spring Boot services for registration, transfer and limits."
        },
        {
          id: "karthik",
          name: "Karthik R",
          role: "Backend Developer",
          handle: "karthik.r",
          color: "#65a30d",
          yrs: 2,
          persona: "Junior, eager, makes mistakes, asks many questions, apologises quickly.",
          knows: "UPI integration, dashboard APIs. Still learning."
        },
        {
          id: "ananya",
          name: "Ananya Das",
          role: "Frontend Developer",
          handle: "ananya.das",
          color: "#c026d3",
          yrs: 5,
          persona: "Meticulous about UI and edge-case visuals. Polite, detailed.",
          knows: "React UI, formatting, responsive layout, accessibility."
        },
        {
          id: "mohit",
          name: "Mohit Sen",
          role: "Mobile Developer (Flutter)",
          handle: "mohit.sen",
          color: "#d97706",
          yrs: 3,
          persona: 'Fast but sloppy. Gets defensive when bugs are raised ("it works on my Pixel"). Short, slightly curt messages.',
          knows: "Flutter app, UPI intents. Weak on backend."
        },
        {
          id: "fatima",
          name: "Fatima Sheikh",
          role: "UI/UX Designer",
          handle: "fatima.sheikh",
          color: "#e11d48",
          yrs: 6,
          persona: "Great work, slow turnaround, hates last-minute design changes. Thoughtful tone.",
          knows: "Figma designs, design system, user flows."
        },
        {
          id: "sri",
          name: 'Srinivas "Sri"',
          role: "DevOps Engineer",
          handle: "sri.devops",
          color: "#0891b2",
          yrs: 7,
          persona: "Calm, owns Jenkins, environments and access. Precise, terse, helpful.",
          knows: "Environments, VPN, builds, deployments, logs."
        },
        {
          id: "pooja",
          name: "Pooja Nair",
          role: "HR / Admin",
          handle: "pooja.nair",
          color: "#f59e0b",
          yrs: 5,
          persona: "Warm, organised, onboarding only. Uses emojis.",
          knows: "Onboarding, policies, leave, payroll forms, assets."
        },
        {
          id: "it",
          name: "Dev (IT Support)",
          role: "IT Support",
          handle: "it.support",
          color: "#64748b",
          yrs: 4,
          persona: "Helpful helpdesk person, ticket-driven, asks for ticket numbers.",
          knows: "Laptops, VPN, email, access requests."
        }
      ];
      var CHANNELS = [
        { id: "general", name: "general", topic: "Company-wide announcements and welcomes" },
        { id: "finova-dev", name: "finova-dev", topic: "Finova engineering - builds, bugs, blockers" },
        { id: "finova-qa", name: "finova-qa", topic: "QA team - test plans, regression, bug triage" },
        { id: "standup", name: "standup", topic: "Async daily standup updates" },
        { id: "releases", name: "releases", topic: "Build and release announcements" },
        { id: "random", name: "random", topic: "Lunch polls, memes, chai" }
      ];
      module.exports = { PEOPLE, CHANNELS, byId: (id) => PEOPLE.find((p) => p.id === id) };
    }
  });

  // ../finova-workplace/server/seed.js
  var require_seed = __commonJS({
    "../finova-workplace/server/seed.js"(exports, module) {
      var { PEOPLE, CHANNELS } = require_people();
      var STORIES = [
        [
          "PROJ-101",
          "story",
          "Registration: mobile + OTP + password",
          "As a new customer, I want to register with my mobile number and set a password, so that I can create an account.",
          "P0",
          5,
          "rahul",
          "In Progress",
          ["User enters a 10-digit mobile number; system validates format and uniqueness.", "OTP is sent to the number on registration; user enters a 6-digit OTP.", "OTP expires after 5 minutes; expired OTP is rejected.", "User sets a password meeting policy: min 8 chars, >=1 uppercase, >=1 digit, >=1 special char.", "On successful registration, user is logged in and a wallet is auto-created.", "On failure, clear error messages are shown; no partial account is created."]
        ],
        [
          "PROJ-102",
          "story",
          "Dashboard: account overview",
          "As a logged-in user, I want to view my account overview (balance, recent transactions, pending UPI requests), so that I know where my money stands.",
          "P0",
          5,
          "ananya",
          "In QA",
          ["Dashboard shows: account balance, available balance, last 5 transactions, pending UPI requests.", 'Balance reflects real-time; refreshes on pull-to-refresh / "Sync now".', "Empty states shown when no transactions / no pending requests.", "Loading skeleton shown during data fetch.", "Currency is INR; amounts shown with proper formatting (e.g. Rs 1,23,456.78)."]
        ],
        [
          "PROJ-103",
          "story",
          "Money transfer by mobile number",
          "As a customer, I want to transfer money to another internal Finova account using just a mobile number, so that I can move money quickly.",
          "P0",
          8,
          "rahul",
          "In Progress",
          ["User enters recipient mobile number; system validates it belongs to an active Finova account.", "User enters amount (min Rs 1, max Rs 2,00,000 per transaction, Rs 5,00,000/day cap).", "User adds an optional note (max 50 chars).", "User confirms via PIN entry.", "On success: debit sender, credit receiver, both get transaction receipts, status = SUCCESS.", "On failure: money is NOT debited; user sees a clear error.", "Recipient sees the credit in their dashboard / transaction history."]
        ],
        ["PROJ-104", "story", "UPI payment integration (collect + send)", "UPI collect and send via the NPCI sandbox. API contract still finalizing; spillover risk.", "P1", 8, "karthik", "In Progress", ["Collect request can be created for another user.", "Payer sees pending requests on the dashboard.", "Payer can approve a request; amount moves."]],
        ["PROJ-105", "task", "Login screen redesign", "Apply the new design system to the login screen.", "P2", 3, "ananya", "To Do", []],
        ["PROJ-106", "task", "Set up test-finova-01 environment", "Seeded data environment for QA.", "P1", 5, "sri", "In Progress", []],
        ["PROJ-107", "task", "Add rate limiting on auth endpoints", "Throttle login and OTP endpoints.", "P1", 3, "priya", "To Do", []],
        ["PROJ-108", "task", "Flutter: biometric login spike", "Spike for fingerprint login.", "P3", 3, "mohit", "To Do", []],
        ["PROJ-109", "task", "Swagger descriptions cleanup", "Add examples and error codes to OpenAPI.", "P2", 2, "karthik", "Done", []],
        ["PROJ-110", "task", "Design: receipt screen", "Final design for the transaction receipt.", "P2", 2, "fatima", "Done", []]
      ];
      function fresh() {
        const issues = STORIES.map((s) => ({
          id: s[0],
          type: s[1],
          title: s[2],
          description: s[3],
          priority: s[4],
          points: s[5],
          assignee: s[6],
          reporter: "sneha",
          status: s[7],
          labels: ["sprint-1"],
          ac: s[8],
          comments: [],
          history: [],
          build: null,
          severity: null,
          createdSim: { day: 0, minute: 600 }
        }));
        return {
          version: 1,
          clock: { day: 1, minute: 9 * 60 + 25, running: true },
          settings: { botMode: "mixed", speed: 10, sound: true, difficulty: "realistic" },
          users: PEOPLE,
          channels: CHANNELS,
          messages: [],
          mails: [],
          issues,
          tests: [],
          prs: [],
          builds: [],
          fired: {},
          meeting: null,
          finovaBuild: 1,
          outage: false,
          nextIssue: 131,
          nextMsg: 1,
          nextMail: 1,
          nextTest: 1,
          nextPr: 1,
          rsvp: {},
          notes: "",
          todos: [],
          tickets: [],
          flags: {},
          attendance: [],
          onboarding: [
            { id: "laptop", label: "Collect laptop from IT desk and sign the asset form", done: false },
            { id: "email", label: "Confirm email account works (MailBox)", done: false },
            { id: "slack", label: "Join Slack channels (#finova-dev, #finova-qa)", done: false },
            { id: "vpn", label: "Set up VPN and access to staging", done: false },
            { id: "jira", label: "Log in to TrackBoard (Jira) and open the Sprint 1 board", done: false },
            { id: "postman", label: "Import the Postman collection in ApiPad", done: false },
            { id: "policy", label: "Read and acknowledge the Code of Conduct and Security Policy", done: false },
            { id: "payroll", label: "Submit payroll and bank details form", done: false },
            { id: "idcard", label: "Collect ID card from reception", done: false }
          ],
          assetSigned: false,
          policyAck: false,
          interview: { asked: [], last: null },
          coach: { lastHintCat: null, hints: 0, revealed: false },
          stats: { chatsSent: 0, mailsSent: 0 }
        };
      }
      module.exports = { fresh };
    }
  });

  // ../finova-workplace/server/store.js
  var require_store = __commonJS({
    "../finova-workplace/server/store.js"(exports, module) {
      var fs2 = require_fs();
      var path = require_path();
      var DIR = path.join("/app/server", "..", "data");
      var FILE = path.join(DIR, "state.json");
      var state = null;
      var timer = null;
      function save(now) {
        if (now) {
          try {
            fs2.writeFileSync(FILE, JSON.stringify(state));
          } catch (e) {
            console.error("save failed", e.message);
          }
          return;
        }
        clearTimeout(timer);
        timer = setTimeout(() => save(true), 500);
      }
      function load() {
        if (!fs2.existsSync(DIR)) fs2.mkdirSync(DIR, { recursive: true });
        if (fs2.existsSync(FILE)) {
          try {
            state = JSON.parse(fs2.readFileSync(FILE, "utf8"));
            return state;
          } catch (e) {
            console.error("state.json unreadable, starting fresh");
          }
        }
        state = require_seed().fresh();
        save(true);
        return state;
      }
      function reset() {
        state = require_seed().fresh();
        save(true);
        return state;
      }
      module.exports = { get: () => state, load, save, reset, DIR };
    }
  });

  // ../finova-workplace/server/hub.js
  var require_hub = __commonJS({
    "../finova-workplace/server/hub.js"(exports, module) {
      var wss2 = null;
      module.exports = {
        set(w) {
          wss2 = w;
        },
        broadcast(obj) {
          if (!wss2) return;
          const s = JSON.stringify(obj);
          wss2.clients.forEach((c) => {
            if (c.readyState === 1) c.send(s);
          });
        }
      };
    }
  });

  // shims/ai.js
  var require_ai = __commonJS({
    "shims/ai.js"(exports, module) {
      var usage = { calls: 0, inChars: 0, outChars: 0, errors: 0, lastError: null };
      var hasKey = () => typeof window !== "undefined" && !!window.__sample;
      async function ask(system, messages, maxTokens) {
        if (!hasKey()) return null;
        usage.calls++;
        const convo = messages.map((m) => ({ role: m.role, content: m.content }));
        convo[0] = { role: "user", content: "INSTRUCTIONS (follow exactly, reply with only the message text):\n" + system + "\n\n---\n" + convo[0].content };
        usage.inChars += system.length + messages.reduce((s, m) => s + m.content.length, 0);
        try {
          const r = await window.__sample(convo.length === 1 ? convo[0].content : convo, { modelTier: "quick", cache: false });
          const t = String(r.text || "").trim();
          if (t) {
            usage.outChars += t.length;
            return t;
          }
          usage.errors++;
          return null;
        } catch (e) {
          usage.errors++;
          usage.lastError = e && e.message || String(e);
          if (e && e.code === "not_granted") window.__sample = null;
          return null;
        }
      }
      module.exports = { ask, hasKey, cost: () => ({ ...usage, approxUSD: 0, hasKey: hasKey() }) };
    }
  });

  // ../finova-workplace/server/lines.js
  var require_lines = __commonJS({
    "../finova-workplace/server/lines.js"(exports, module) {
      var SHARED = {
        greet: ["Hi Akhil! \u{1F44B}", "Morning Akhil.", "Hey, what is up?"],
        thanks: ["Anytime.", "No problem \u{1F642}", "Sure, ping me if you need more."],
        lunch: ["Biryani today I think \u{1F604}", "Lunch at 1, same place."],
        generic: ["Can you share more detail?", "Hmm, let me think about that and get back to you.", "Not sure I follow, can you give an example?"]
      };
      var L = {
        meera: {
          greet: ["Morning. Anything blocking you?", "Hi Akhil. What is the plan for today?"],
          req: ["Good that you are asking. Write the question on the story in TrackBoard so it is on record, then ping Sneha.", "If the acceptance criteria are vague, flag it before testing, not after. Which line is unclear?"],
          bug: ["Check it against the bug template: steps, expected, actual, environment, evidence. Then post it in TrackBoard.", "If a dev says cannot reproduce, bring me the evidence before it gets closed."],
          build: ['Smoke test every new build first. Post a short "build verified" note in #finova-qa when done.', "Which build are you on? Tell me what passed and what is open."],
          env: ["Sri owns the environments. Raise it with him and put it in the channel so everyone sees the block."],
          status: ["Send it as an EOD mail: done, in progress, blocked, plan. I read those every evening.", "Post a short update in #standup. Short is fine but be specific."],
          review: ["Use Request Review in TestVault. I check for negative, boundary and security coverage, not just happy paths."],
          release: ["Release readiness is about open Critical/High bugs and verified P0 stories. Know your numbers before the meeting."],
          generic: ["Be specific and I can help. What have you tried?", "Think about what would make a customer angry. Start there."]
        },
        ravi: {
          greet: ["Hey Akhil. Coffee still terrible, FYI \u2615", "Morning. Shout if you get stuck."],
          req: ["AC says one thing, bank reality is another. Think limits, expiry, rollback. Those are where banking apps bleed.", "Ask Sneha, but also try the API first. Often the API answers it."],
          bug: ["Add the exact request and response. Devs love copy-paste evidence.", "Check severity honestly. Money moving wrongly is Critical, a typo is not."],
          build: ["New build means smoke first: register, login, dashboard, one transfer. 10 minutes, saves you hours."],
          env: ["Staging is shared so data gets messy. Make your own accounts. Seeded ones are on the Environments wiki page.", "Postman collection is in ApiPad. Seeded password is Test@1234."],
          status: ["Keep a running list in your notes, makes the EOD mail 2 minutes."],
          review: ["Send me your test cases, I will look. Make sure each has a single clear expected result."],
          generic: ["Hmm. What does the AC say exactly?", "Try it in Postman first, then the UI. Different layers lie differently."]
        },
        sneha: {
          greet: ["Hi Akhil.", "Good morning."],
          req: ["Please quote the acceptance criterion number you are questioning. I will clarify in writing on the story.", "If it is not in the AC, it is not in scope for this sprint. I can add it to the backlog though.", "Valid question. Let me check with Arjun and update the story."],
          bug: ["If it contradicts an AC, it is a bug. If the AC is silent, it is a requirement gap. Tell me which."],
          status: ["Stories are updated in TrackBoard, that is the source of truth."],
          generic: ["Please put it on the story so it is documented.", "Which story is this for?"]
        },
        arjun: {
          greet: ["Hey! Busy day, will be quick.", "Morning Akhil."],
          req: ["Let us not over-think it, go with what is in the story for now. We can decide later.", "Good point, but can we take that offline? Quick call maybe.", "Sneha will know the details. Priority is the launch date."],
          bug: ["Just tell me, is it a launch blocker? Yes or no. Details I will leave with the team."],
          status: ["As long as the P0 stories are on track I am happy. Dec 15 is fixed."],
          release: ["Dec 15 is fixed. Investors are watching. What do you need from me?"],
          generic: ["Let us discuss on a call.", "We will decide that later."]
        },
        vikram: {
          greet: ["Morning Akhil! Standup at 10.", "Hi! Need anything unblocked?"],
          status: ["Put it on the board and in #standup. If blocked, tell me and I will chase."],
          build: ["Builds are announced in #releases. If it is late I will let you know."],
          env: ["Tell me exactly what is blocked and I will get Sri on it."],
          generic: ["Is something blocking you? I can help clear it.", "Let us take it in standup if it is not urgent."]
        },
        rajesh: {
          greet: ["Good morning."],
          req: ["The specification is explicit on this. Please reread the API contract in Swagger before raising it.", "Do not assume behaviour. Cite the section."],
          bug: ["Security findings need a reproducible request and the expected control. Attach both."],
          generic: ["Please be precise. What does the spec say?", "That is a design decision documented in the architecture note."]
        },
        priya: {
          greet: ["Hi Akhil.", "Morning."],
          bug: ['Send me the request, response and log line. "It did not work" does not help me.', "Which build and which user? I cannot debug a feeling."],
          build: ["Check the commit list in BuildBot CI before you test, so you know what changed."],
          req: ["Check the API contract first. If the contract is silent, ask Sneha."],
          generic: ["Give me specifics and I will look.", "Check logs first, then ping me."]
        },
        rahul: {
          greet: ["Hey Akhil! \u{1F44B}", "Morning!"],
          bug: ["Hmm, works on my machine \u{1F605} Which build and what exact input? Share the request and I will look.", "Got it, can you add logs? Then I can reproduce quickly.", "Thanks for flagging. Which user did you try it with?"],
          build: ["Build is on staging, check #releases for the notes."],
          req: ["AC is what I coded against. If you think it is wrong, check with Sneha."],
          generic: ["Sure, what do you need?", "Let me check and revert."]
        },
        karthik: {
          greet: ["Hi Akhil! Welcome \u{1F642}", "Hello!"],
          bug: ["Oh no, sorry! I will check right away. Can you tell me the exact steps?", "Thanks for finding this, I will fix it. Is it a blocker?"],
          req: ["I am not 100% sure, let me ask Priya and tell you.", "I think the contract says that but I will double check."],
          generic: ["Can I ask you something too? How do you usually test the UPI flow?", "I will find out and let you know!"]
        },
        ananya: {
          greet: ["Hi Akhil, welcome!", "Good morning."],
          bug: ["Could you attach a screenshot and the viewport size? Then I can match it to the design.", "Thanks. Which browser and zoom level? Small visual details matter."],
          req: ["The design spec is in Figma, Fatima has the latest. I follow that exactly."],
          generic: ["Share a screenshot and I will take a look.", "Which screen size?"]
        },
        mohit: {
          greet: ["yo", "Hey."],
          bug: ["It works on my Pixel. Are you sure it is not your setup?", "Not sure that is a bug, was it in the design? Send screenshot.", "Fine, send details, I will look when I get time."],
          build: ["Mobile build follows the API build, check #releases."],
          generic: ["Busy right now, can it wait?", "Send me details in Jira."]
        },
        fatima: {
          greet: ["Hi Akhil! Welcome to the team."],
          req: ["The final designs are in Figma. Please avoid asking for changes now, we are close to freeze.", "I need a day to update the screens if the flow changes."],
          generic: ["Let me look at the design file and get back to you.", "Happy to walk you through the screens."]
        },
        sri: {
          greet: ["Hi Akhil.", "Morning."],
          env: ["Staging is Finova Web in the dock, API at /finova-api. VPN is only needed for the real internal hosts. Staging helpers: /dev/sms and /dev/time-shift.", "Access issues: raise an IT ticket in PeopleDesk and tag me. I will approve fast."],
          build: ["Builds deploy from develop via Jenkins. Check BuildBot CI for the commit list and logs.", "Nothing new merged yet. I will announce in #releases."],
          generic: ["Tell me the environment and time and I will check logs.", "Check LogScope first, then ping me."]
        },
        pooja: {
          greet: ["Hi Akhil! \u{1F60A} Welcome!", "Good morning! \u{1F31E}"],
          generic: ["Please check PeopleDesk, your onboarding checklist is there. \u{1F642}", "Let me know if you need anything from HR!"]
        },
        it: {
          greet: ["Hi, IT Support here."],
          env: ["Please raise a ticket in PeopleDesk and I will pick it up. Include your laptop asset tag."],
          generic: ["Can you raise a ticket in PeopleDesk? Then I can track it.", "Did you try restarting once? Then share the ticket number."]
        }
      };
      function topic(t) {
        t = t.toLowerCase();
        if (/\b(bug|defect|issue|jira|proj-\d+|ticket|reproduce|repro|broken|fail)/.test(t)) return "bug";
        if (/\b(release|go.?no.?go|sign.?off|launch|ready)/.test(t)) return "release";
        if (/\b(build|deploy|version|release notes)/.test(t)) return "build";
        if (/\b(env|staging|vpn|access|credential|postman|token|test data|server|down|outage)/.test(t)) return "env";
        if (/\b(test case|testcase|review my|test plan)/.test(t)) return "review";
        if (/\b(requirement|acceptance|criteria|unclear|clarif|spec|scope|story|edge case|what happens|should it|confirm)/.test(t)) return "req";
        if (/\b(status|update|progress|eta|estimate|when will|plan)/.test(t)) return "status";
        if (/\b(thank|thanks|thx|ty)\b/.test(t)) return "thanks";
        if (/\b(lunch|coffee|chai|tea|food)/.test(t)) return "lunch";
        if (/\b(hi|hello|hey|morning|afternoon|good day)\b/.test(t)) return "greet";
        return "generic";
      }
      var pick = (a) => a[Math.floor(Math.random() * a.length)];
      function scripted(botId, text) {
        const t = topic(text), b = L[botId] || {};
        return pick(b[t] || SHARED[t] || b.generic || SHARED.generic);
      }
      module.exports = { scripted, topic, pick, L };
    }
  });

  // shims/crypto.js
  var require_crypto = __commonJS({
    "shims/crypto.js"(exports, module) {
      var K = new Uint32Array([1116352408, 1899447441, 3049323471, 3921009573, 961987163, 1508970993, 2453635748, 2870763221, 3624381080, 310598401, 607225278, 1426881987, 1925078388, 2162078206, 2614888103, 3248222580, 3835390401, 4022224774, 264347078, 604807628, 770255983, 1249150122, 1555081692, 1996064986, 2554220882, 2821834349, 2952996808, 3210313671, 3336571891, 3584528711, 113926993, 338241895, 666307205, 773529912, 1294757372, 1396182291, 1695183700, 1986661051, 2177026350, 2456956037, 2730485921, 2820302411, 3259730800, 3345764771, 3516065817, 3600352804, 4094571909, 275423344, 430227734, 506948616, 659060556, 883997877, 958139571, 1322822218, 1537002063, 1747873779, 1955562222, 2024104815, 2227730452, 2361852424, 2428436474, 2756734187, 3204031479, 3329325298]);
      var utf8 = (s) => new TextEncoder().encode(s);
      function sha256(bytes) {
        const l = bytes.length, n = l + 9 + 63 >> 6 << 6, m = new Uint8Array(n);
        m.set(bytes);
        m[l] = 128;
        const dv = new DataView(m.buffer);
        dv.setUint32(n - 4, l * 8 >>> 0);
        dv.setUint32(n - 8, Math.floor(l * 8 / 4294967296));
        const H = new Uint32Array([1779033703, 3144134277, 1013904242, 2773480762, 1359893119, 2600822924, 528734635, 1541459225]), w = new Uint32Array(64);
        const rr = (x, c) => x >>> c | x << 32 - c;
        for (let o = 0; o < n; o += 64) {
          for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
          for (let i = 16; i < 64; i++) {
            const a2 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ w[i - 15] >>> 3, b2 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ w[i - 2] >>> 10;
            w[i] = w[i - 16] + a2 + w[i - 7] + b2 >>> 0;
          }
          let [a, b, c, d, e, f, g, h] = H;
          for (let i = 0; i < 64; i++) {
            const t1 = h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + (e & f ^ ~e & g) + K[i] + w[i] >>> 0, t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + (a & b ^ a & c ^ b & c) >>> 0;
            h = g;
            g = f;
            f = e;
            e = d + t1 >>> 0;
            d = c;
            c = b;
            b = a;
            a = t1 + t2 >>> 0;
          }
          H[0] += a;
          H[1] += b;
          H[2] += c;
          H[3] += d;
          H[4] += e;
          H[5] += f;
          H[6] += g;
          H[7] += h;
        }
        const out = new Uint8Array(32);
        const od = new DataView(out.buffer);
        H.forEach((v, i) => od.setUint32(i * 4, v));
        return out;
      }
      function hmac(key, msg) {
        let k = utf8(key);
        if (k.length > 64) k = sha256(k);
        const ip = new Uint8Array(64 + msg.length), op = new Uint8Array(96);
        ip.fill(54, 0, 64);
        op.fill(92, 0, 64);
        k.forEach((v, i) => {
          ip[i] ^= v;
          op[i] ^= v;
        });
        ip.set(msg, 64);
        op.set(sha256(ip), 64);
        return sha256(op);
      }
      var hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
      var b64u = (b) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      var enc = (b, e) => e === "hex" ? hex(b) : e === "base64url" ? b64u(b) : btoa(String.fromCharCode(...b));
      function mk(fn) {
        let buf = "";
        const o = { update(s) {
          buf += s;
          return o;
        }, digest(e) {
          return enc(fn(utf8(buf)), e);
        } };
        return o;
      }
      module.exports = { createHash: () => mk(sha256), createHmac: (a, key) => mk((m) => hmac(String(key), m)), randomBytes: (n) => crypto.getRandomValues(new Uint8Array(n)) };
    }
  });

  // ../finova-workplace/server/finova.js
  var require_finova = __commonJS({
    "../finova-workplace/server/finova.js"(exports, module) {
      var express2 = require_express();
      var fs2 = require_fs();
      var path = require_path();
      var crypto2 = require_crypto();
      var store = require_store();
      var BUGS = JSON.parse(fs2.readFileSync(path.join("/app/server", "..", "hidden", "bugs.json"), "utf8"));
      var FILE = path.join(store.DIR, "finova.json");
      var SECRET = "finova-staging-secret";
      var db = null;
      var saveTimer = null;
      var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      var build = () => store.get() ? store.get().finovaBuild : 1;
      var outage = () => !!(store.get() && store.get().outage);
      var isActive = (b, n) => n >= b.introduced && (b.fixedIn == null || n < b.fixedIn) || !!b.reintroduced && n >= b.reintroduced && (b.fixedAgain == null || n < b.fixedAgain);
      var on = (id) => {
        const b = BUGS.find((x) => x.id === id);
        return !!b && isActive(b, build());
      };
      var now = () => Date.now() + db.offsetMs;
      var r2 = (n) => Math.round(n * 100) / 100;
      function seedDb() {
        const mk = (i, mobile, name, bal, pin) => ({ id: "U" + (1e3 + i), mobile, name, password: "Test@1234", pin, balance: bal, locked: false, failedPins: 0, createdAt: Date.now() - 864e5 * 30 });
        const d = {
          users: [
            mk(1, "9000000001", "Rahul Test", 125000.5, "1234"),
            mk(2, "9000000002", "Ananya Test", 251234567e-2, "4321"),
            mk(3, "9000000003", "Low Balance", 100, "1111"),
            mk(4, "9000000004", "Many Txns", 8e4, "2222"),
            mk(5, "9000000005", "Empty User", 5e3, "3333")
          ],
          txns: [],
          otps: [],
          upi: [],
          logs: [],
          sms: [],
          offsetMs: 0,
          nextTxn: 5e3,
          nextUser: 1006,
          nextUpi: 1
        };
        for (let i = 0; i < 120; i++) {
          const out = i % 3 !== 0;
          d.txns.push({ id: "T" + d.nextTxn++, fromId: out ? "U1004" : "U1001", toId: out ? "U1001" : "U1004", amount: 50 + i * 37 % 900, note: i % 4 ? "Payment " + i : "", status: "SUCCESS", type: "TRANSFER", ts: Date.now() - (i + 1) * 36e5 * 5 });
        }
        for (let i = 0; i < 4; i++) d.txns.push({ id: "T" + d.nextTxn++, fromId: "U1002", toId: "U1001", amount: 1e3 * (i + 1) + 0.5, note: "Rent share", status: "SUCCESS", type: "TRANSFER", ts: Date.now() - (i + 1) * 864e5 });
        d.upi.push({ id: "UPI1", requesterId: "U1002", payerId: "U1001", amount: 750, note: "Dinner split", status: "PENDING", ts: Date.now() - 36e5 });
        d.nextUpi = 2;
        return d;
      }
      function loadDb() {
        try {
          db = JSON.parse(fs2.readFileSync(FILE, "utf8"));
        } catch (e) {
          db = seedDb();
          persist(true);
        }
      }
      function persist(now_) {
        if (now_) {
          try {
            fs2.writeFileSync(FILE, JSON.stringify(db));
          } catch (e) {
          }
          return;
        }
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => persist(true), 600);
      }
      function resetDb() {
        db = seedDb();
        persist(true);
        dashCache = {};
        recent.clear();
      }
      var dashCache = {};
      var recent = /* @__PURE__ */ new Map();
      function log(level, msg) {
        db.logs.push({ ts: new Date(now()).toISOString(), level, msg });
        if (db.logs.length > 600) db.logs.shift();
        persist();
      }
      var money = (n) => "\u20B9" + Number(n).toLocaleString(on("B14") ? "en-US" : "en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      function timeText(ts) {
        const d = new Date(ts + db.offsetMs);
        if (on("B33")) return d.toISOString().replace("T", " ").slice(0, 19);
        return d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true }) + " IST";
      }
      function b64(o) {
        return Buffer.from(JSON.stringify(o)).toString("base64url");
      }
      function sign(payload) {
        const h = b64({ alg: "HS256", typ: "JWT" }), p = b64(payload);
        return h + "." + p + "." + crypto2.createHmac("sha256", SECRET).update(h + "." + p).digest("base64url");
      }
      function verify(tok) {
        const parts = (tok || "").split(".");
        if (parts.length !== 3) return null;
        const sig = crypto2.createHmac("sha256", SECRET).update(parts[0] + "." + parts[1]).digest("base64url");
        if (sig !== parts[2]) return null;
        try {
          return JSON.parse(Buffer.from(parts[1], "base64url").toString());
        } catch (e) {
          return null;
        }
      }
      function fail(res, status, code, message, extra) {
        const soft = on("B31") && [400, 409, 422].includes(status);
        return res.status(soft ? 200 : status).json(Object.assign({ success: false, error: { code, message } }, extra || {}));
      }
      var userById = (id) => db.users.find((u) => u.id === id);
      var userByMobile = (m) => db.users.find((u) => u.mobile === String(m));
      var validMobile = (m) => /^\d{10}$/.test(m) || on("B01") && /^\d{9}$/.test(m) || on("B02") && /^[a-z0-9]{10}$/i.test(m);
      function userView(u) {
        return { id: u.id, name: u.name, mobile: u.mobile };
      }
      function txView(t, uid) {
        const out = t.fromId === uid, other = userById(out ? t.toId : t.fromId);
        return {
          id: t.id,
          direction: out ? "DEBIT" : "CREDIT",
          counterpartyName: other ? other.name : "Unknown",
          counterpartyMobile: other ? other.mobile : null,
          amount: t.amount,
          amountDisplay: money(t.amount),
          note: t.note,
          status: t.status,
          displayTime: timeText(t.ts)
        };
      }
      var userTxns = (uid) => db.txns.filter((t) => t.fromId === uid || t.toId === uid).sort((a, b) => b.ts - a.ts);
      var istDay = (ts) => new Date(ts + db.offsetMs + 198e5).toISOString().slice(0, 10);
      function gate(req, res, next) {
        if (store.get() && !store.get().builds.length) return res.status(503).json({ success: false, error: { code: "NO_BUILD", message: "No build has been deployed to staging yet. Sri will announce it in #releases." } });
        if (outage()) return res.status(503).json({ success: false, error: { code: "SERVICE_UNAVAILABLE", message: "Staging is down for maintenance (503)" } });
        next();
      }
      function auth(req, res, next) {
        const h = req.headers.authorization || "";
        const p = verify(h.replace(/^Bearer\s+/i, ""));
        if (!p) return res.status(401).json({ success: false, error: { code: "UNAUTHORIZED", message: "Missing or invalid token" } });
        if (p.exp && now() > p.exp) return res.status(401).json({ success: false, error: { code: "TOKEN_EXPIRED", message: "Session expired. Please login again." } });
        const u = userById(p.sub);
        if (!u) return res.status(401).json({ success: false, error: { code: "UNAUTHORIZED", message: "Unknown user" } });
        req.user = u;
        next();
      }
      function issue(u) {
        const payload = { sub: u.id, mobile: u.mobile, iat: now() };
        if (!on("B10")) payload.exp = now() + 15 * 60 * 1e3;
        return sign(payload);
      }
      var router = express2.Router();
      router.use(express2.json());
      router.use(gate);
      router.get("/health", (req, res) => res.json({ status: "UP", build: build(), offsetMinutes: Math.round(db.offsetMs / 6e4), ui: { layout: on("B29") ? "v1" : "v2", forms: on("B32") ? "plain" : "plain" } }));
      router.post("/v1/register/otp", (req, res) => {
        const mobile = String((req.body || {}).mobile || "");
        if (!validMobile(mobile)) return fail(res, 400, "INVALID_MOBILE", "Enter a valid 10-digit mobile number");
        if (userByMobile(mobile)) {
          if (on("B03")) {
            log("ERROR", 'ERROR duplicate key value violates unique constraint "users_mobile_key" Detail: Key (mobile)=(' + mobile + ") already exists.");
            return res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: "could not execute statement; SQL [n/a]; constraint [users_mobile_key]" } });
          }
          return fail(res, 409, "MOBILE_EXISTS", "This mobile number is already registered");
        }
        const code = String(Math.floor(1e5 + Math.random() * 9e5));
        db.otps.push({ mobile, code, createdAt: now(), used: false, attempts: 0 });
        db.sms.unshift({ ts: now(), mobile, text: "Your Finova OTP is " + code + ". Valid for 5 minutes. Do not share it." });
        log("INFO", "OTP generated for " + mobile + " (sms queued)");
        persist();
        res.json({ success: true, message: "OTP sent", expiresInSeconds: 300 });
      });
      router.post("/v1/register/verify", (req, res) => {
        const { mobile, otp, password, pin } = req.body || {};
        if (!validMobile(String(mobile || ""))) return fail(res, 400, "INVALID_MOBILE", "Enter a valid 10-digit mobile number");
        const list = db.otps.filter((o) => o.mobile === String(mobile) && !o.used);
        if (!list.length) return fail(res, 400, "OTP_NOT_FOUND", "Request an OTP first");
        const latest = list[list.length - 1];
        if (!on("B08") && latest.attempts >= 5) return fail(res, 429, "TOO_MANY_ATTEMPTS", "Too many wrong OTP attempts. Request a new OTP.");
        const limit = (on("B04") ? 10 : 5) * 6e4;
        const cand = on("B05") ? list.find((o) => o.code === String(otp)) : latest.code === String(otp) ? latest : null;
        if (!cand) {
          latest.attempts++;
          persist();
          return fail(res, 400, "OTP_INVALID", "Incorrect OTP");
        }
        if (now() - cand.createdAt > limit) return fail(res, 400, "OTP_EXPIRED", "OTP has expired. Request a new one.");
        const pw = String(password || "");
        const minLen = on("B07") ? 7 : 8;
        if (pw.length < minLen || !/[A-Z]/.test(pw) || !/\d/.test(pw) || !on("B06") && !/[^A-Za-z0-9]/.test(pw))
          return fail(res, 400, "WEAK_PASSWORD", "Password needs min 8 characters with an uppercase letter, a digit and a special character");
        if (!/^\d{4}$/.test(String(pin || ""))) return fail(res, 400, "INVALID_PIN", "PIN must be 4 digits");
        if (userByMobile(mobile)) return fail(res, 409, "MOBILE_EXISTS", "This mobile number is already registered");
        cand.used = true;
        const u = { id: "U" + db.nextUser++, mobile: String(mobile), name: "Customer " + String(mobile).slice(-4), password: pw, pin: String(pin), balance: 1e4, locked: false, failedPins: 0, createdAt: Date.now() };
        db.users.push(u);
        db.txns.push({ id: "T" + db.nextTxn++, fromId: "BANK", toId: u.id, amount: 1e4, note: "Sign-up bonus", status: "SUCCESS", type: "BONUS", ts: now() });
        log("INFO", on("B12") ? "REGISTER ok mobile=" + mobile + " password=" + pw + " pin=" + pin : "REGISTER ok mobile=" + mobile + " password=*** pin=***");
        persist();
        res.status(201).json({ success: true, token: issue(u), user: userView(u), wallet: { balance: u.balance, balanceDisplay: money(u.balance) } });
      });
      router.post("/v1/login", (req, res) => {
        const { mobile, password } = req.body || {};
        const u = userByMobile(mobile);
        if (!u) return fail(res, 401, "INVALID_CREDENTIALS", on("B09") ? "No account found for this mobile number" : "Invalid mobile or password");
        if (u.locked) return fail(res, 423, "ACCOUNT_LOCKED", "Account locked. Contact support.");
        log("INFO", on("B12") ? "LOGIN attempt mobile=" + mobile + " password=" + password : "LOGIN attempt mobile=" + mobile + " password=***");
        if (u.password !== password) return fail(res, 401, "INVALID_CREDENTIALS", on("B09") ? "Incorrect password" : "Invalid mobile or password");
        res.json({ success: true, token: issue(u), user: userView(u) });
      });
      router.post("/v1/logout", (req, res) => res.json({ success: true }));
      router.get("/v1/dashboard", auth, async (req, res) => {
        const u = req.user;
        const txs = userTxns(u.id);
        if (on("B16") && txs.length > 50) await sleep(2500);
        let bal = u.balance;
        if (on("B34")) {
          const c = dashCache[u.id];
          if (c && Date.now() - c.ts < 6e4) bal = c.balance;
          else dashCache[u.id] = { balance: bal, ts: Date.now() };
        }
        const N = on("B13") ? 6 : 5;
        const pending = db.upi.filter((x) => x.payerId === u.id && x.status === "PENDING").map((x) => ({ id: x.id, from: (userById(x.requesterId) || {}).name, amount: x.amount, amountDisplay: money(x.amount), note: x.note }));
        const out = {
          success: true,
          user: userView(u),
          balance: bal,
          balanceDisplay: money(bal),
          availableBalance: bal,
          availableDisplay: money(bal),
          lastTransactions: txs.slice(0, N).map((t) => txView(t, u.id)),
          pendingUpiRequests: pending,
          emptyUpiText: "No pending requests",
          syncedAt: timeText(Date.now())
        };
        if (!on("B15")) out.emptyText = "No transactions yet";
        res.json(out);
      });
      router.get("/v1/transactions", auth, (req, res) => {
        const target = req.query.userId || req.user.id;
        if (target !== req.user.id && !on("B17")) return fail(res, 403, "FORBIDDEN", "You cannot view another user's transactions");
        res.json({ success: true, userId: target, transactions: userTxns(target).slice(0, Number(req.query.limit) || 50).map((t) => txView(t, target)) });
      });
      router.get("/v1/accounts/:userId/balance", (req, res, next) => on("B18") ? next() : auth(req, res, next), (req, res) => {
        const u = userById(req.params.userId);
        if (!u) return fail(res, 404, "NOT_FOUND", "Account not found");
        if (req.user && req.user.id !== u.id) return fail(res, 403, "FORBIDDEN", "Not your account");
        res.json({ success: true, userId: u.id, balance: u.balance, balanceDisplay: money(u.balance) });
      });
      router.get("/v1/receipts/:id", auth, (req, res) => {
        const t = db.txns.find((x) => x.id === req.params.id && (x.fromId === req.user.id || x.toId === req.user.id));
        if (!t) return fail(res, 404, "NOT_FOUND", "Receipt not found");
        res.json({ success: true, receipt: Object.assign(txView(t, req.user.id), { reference: "FNV" + t.id.slice(1) + "X" }) });
      });
      async function doTransfer(u, body) {
        const R = (status, code, message, extra) => ({ status, body: Object.assign({ success: false, error: { code, message } }, extra || {}), soft: [400, 409, 422].includes(status) });
        const amount = Number(body.amount), note = body.note == null ? "" : String(body.note), toMobile = String(body.toMobile || ""), pin = String(body.pin == null ? "" : body.pin);
        if (!isFinite(amount) || body.amount === "" || body.amount == null) return R(400, "INVALID_AMOUNT", "Enter a valid amount");
        if (amount <= 0 && !on("B30")) return R(400, "INVALID_AMOUNT", "Amount must be greater than zero");
        if (amount > 0 && amount < 1 && !on("B19")) return R(400, "AMOUNT_TOO_LOW", "Minimum transfer amount is \u20B91");
        if (on("B20") ? amount >= 2e5 : amount > 2e5) return R(422, "LIMIT_EXCEEDED", "Maximum \u20B92,00,000 per transaction");
        if (note.length > (on("B23") ? 100 : 50)) return R(400, "NOTE_TOO_LONG", "Note can be at most 50 characters");
        if (on("B27") && /[&'"<>]/.test(note)) {
          log("ERROR", 'java.lang.NullPointerException: Cannot invoke "String.trim()" at com.finova.transfer.NoteSanitizer.clean(NoteSanitizer.java:41)');
          return { status: 500, body: { success: false, error: { code: "INTERNAL_ERROR", message: "java.lang.NullPointerException at com.finova.transfer.NoteSanitizer.clean(NoteSanitizer.java:41)" } } };
        }
        if (!validMobile(toMobile)) return R(400, "INVALID_MOBILE", "Enter a valid 10-digit recipient mobile number");
        if (u.locked) return R(423, "ACCOUNT_LOCKED", "Account locked after too many wrong PIN attempts");
        const pinOk = on("B28") ? /^\d+$/.test(pin) && Number(pin) === Number(u.pin) : pin === u.pin;
        if (!pinOk) {
          u.failedPins++;
          persist();
          if (!on("B11") && u.failedPins >= 5) {
            u.locked = true;
            log("WARN", "Account locked for " + u.mobile);
            return R(423, "ACCOUNT_LOCKED", "Account locked after 5 wrong PIN attempts");
          }
          return R(401, "WRONG_PIN", "Incorrect PIN");
        }
        u.failedPins = 0;
        const to = userByMobile(toMobile);
        if (to && to.id === u.id && !on("B24")) return R(400, "SELF_TRANSFER", "You cannot transfer to your own number");
        if (amount > u.balance) return R(422, "INSUFFICIENT_FUNDS", "Insufficient balance");
        if (!on("B21")) {
          const today = istDay(now());
          const used = db.txns.filter((t2) => t2.fromId === u.id && t2.status === "SUCCESS" && t2.type === "TRANSFER" && istDay(t2.ts) === today).reduce((s, t2) => s + t2.amount, 0);
          if (used + amount > 5e5) return R(422, "DAILY_LIMIT_EXCEEDED", "Daily limit of \u20B95,00,000 exceeded");
          if (on("B22")) await sleep(150);
        }
        if (!to) {
          if (on("B25")) {
            u.balance = r2(u.balance - amount);
            db.txns.push({ id: "T" + db.nextTxn++, fromId: u.id, toId: "UNKNOWN", amount, note, status: "FAILED", type: "TRANSFER", ts: now() });
            persist();
            log("ERROR", "Credit failed: recipient " + toMobile + " not found after debit of " + amount + " from " + u.id);
            return { status: 500, body: { success: false, error: { code: "INTERNAL_ERROR", message: "Transfer failed" } } };
          }
          return R(404, "RECIPIENT_NOT_FOUND", "No active Finova account for this mobile number");
        }
        u.balance = r2(u.balance - amount);
        to.balance = r2(to.balance + amount);
        const t = { id: "T" + db.nextTxn++, fromId: u.id, toId: to.id, amount, note, status: "SUCCESS", type: "TRANSFER", ts: now() };
        db.txns.push(t);
        log("INFO", "TRANSFER " + t.id + " " + u.mobile + " -> " + to.mobile + " amount=" + amount);
        persist();
        const v = txView(t, u.id);
        return { status: 201, body: { success: true, receipt: Object.assign(v, { reference: "FNV" + t.id.slice(1) + "X", balanceAfter: u.balance, balanceAfterDisplay: money(u.balance) }) } };
      }
      function send(res, r) {
        const soft = on("B31") && r.soft;
        res.status(soft ? 200 : r.status).json(r.body);
      }
      router.post("/v1/transfer", auth, async (req, res) => {
        const u = req.user, b = req.body || {};
        if (on("B26")) return send(res, await doTransfer(u, b));
        const key = req.headers["idempotency-key"] || [u.id, b.toMobile, b.amount, b.note].join("|");
        const e = recent.get(key);
        if (e && Date.now() - e.ts < 3e3) {
          const r = await e.p;
          res.set("X-Idempotent-Replay", "true");
          return send(res, r);
        }
        const p = doTransfer(u, b);
        recent.set(key, { ts: Date.now(), p });
        send(res, await p);
      });
      router.post("/v1/upi/collect", auth, (req, res) => {
        const { payerMobile, amount, note } = req.body || {};
        const payer = userByMobile(payerMobile), a = Number(amount);
        if (!payer) return fail(res, 404, "PAYER_NOT_FOUND", "Payer is not a Finova customer");
        if (!isFinite(a) || a < 1 || a > 1e4) return fail(res, 400, "INVALID_AMOUNT", "UPI collect amount must be between \u20B91 and \u20B910,000");
        const x = { id: "UPI" + db.nextUpi++, requesterId: req.user.id, payerId: payer.id, amount: a, note: String(note || ""), status: "PENDING", ts: now() };
        db.upi.push(x);
        persist();
        res.status(201).json({ success: true, request: x });
      });
      router.post("/v1/upi/pay/:id", auth, async (req, res) => {
        if (build() < 5) return res.status(501).json({ success: false, error: { code: "NOT_IMPLEMENTED", message: "UPI pay is waiting for the NPCI sandbox contract" } });
        const x = db.upi.find((v) => v.id === req.params.id && v.payerId === req.user.id && v.status === "PENDING");
        if (!x) return fail(res, 404, "NOT_FOUND", "No pending request");
        const r = await doTransfer(req.user, { toMobile: userById(x.requesterId).mobile, amount: x.amount, note: "UPI " + x.id, pin: req.body && req.body.pin });
        if (r.body.success) {
          x.status = "PAID";
          persist();
        }
        send(res, r);
      });
      router.get("/admin/users", (req, res) => res.json({ users: db.users.map((u) => ({ id: u.id, mobile: u.mobile, name: u.name, balance: u.balance, locked: u.locked, failedPins: u.failedPins })) }));
      router.post("/admin/unlock", (req, res) => {
        const u = userByMobile((req.body || {}).mobile);
        if (!u) return res.status(404).json({ error: "not found" });
        u.locked = false;
        u.failedPins = 0;
        persist();
        res.json({ ok: true });
      });
      router.post("/admin/credit", (req, res) => {
        const u = userByMobile((req.body || {}).mobile);
        if (!u) return res.status(404).json({ error: "not found" });
        u.balance = r2(u.balance + Number(req.body.amount || 0));
        persist();
        res.json({ ok: true, balance: u.balance });
      });
      router.post("/admin/generate-txns", (req, res) => {
        const u = userByMobile((req.body || {}).mobile);
        if (!u) return res.status(404).json({ error: "not found" });
        const n = Math.min(Number(req.body.count) || 100, 500);
        for (let i = 0; i < n; i++) db.txns.push({ id: "T" + db.nextTxn++, fromId: i % 2 ? u.id : "U1001", toId: i % 2 ? "U1001" : u.id, amount: 10 + i, note: "Generated " + i, status: "SUCCESS", type: "TRANSFER", ts: Date.now() - i * 18e5 });
        persist();
        res.json({ ok: true, added: n });
      });
      router.post("/dev/time-shift", (req, res) => {
        db.offsetMs += (Number((req.body || {}).minutes) || 0) * 6e4;
        persist();
        res.json({ ok: true, offsetMinutes: Math.round(db.offsetMs / 6e4) });
      });
      router.post("/dev/time-reset", (req, res) => {
        db.offsetMs = 0;
        persist();
        res.json({ ok: true });
      });
      router.get("/dev/sms", (req, res) => res.json({ messages: db.sms.filter((s) => !req.query.mobile || s.mobile === req.query.mobile).slice(0, 30).map((s) => ({ time: new Date(s.ts + db.offsetMs).toISOString(), mobile: s.mobile, text: s.text })) }));
      router.get("/dev/logs", (req, res) => res.json({ logs: db.logs.slice(-300) }));
      var openapi = () => ({
        openapi: "3.0.3",
        info: { title: "Finova API", version: "1.0.0-rc" },
        servers: [{ url: "/finova-api" }],
        components: { securitySchemes: { bearer: { type: "http", scheme: "bearer", bearerFormat: "JWT" } } },
        paths: {
          "/v1/register/otp": { post: { summary: "Send OTP", requestBody: ex({ mobile: "9876543210" }), responses: { 200: { description: "OTP sent" }, 400: { description: "Invalid mobile" }, 409: { description: "Mobile exists" } } } },
          "/v1/register/verify": { post: { summary: "Verify OTP and create account", requestBody: ex({ mobile: "9876543210", otp: "123456", password: "Abcdef1@", pin: "1234" }), responses: { 201: { description: "Account created" }, 400: { description: "Validation error" } } } },
          "/v1/login": { post: { summary: "Login", requestBody: ex({ mobile: "9000000001", password: "Test@1234" }), responses: { 200: { description: "Token" }, 401: { description: "Invalid credentials" } } } },
          "/v1/dashboard": { get: { summary: "Account overview", security: [{ bearer: [] }], responses: { 200: { description: "OK" }, 401: { description: "Unauthorized" } } } },
          "/v1/transactions": { get: { summary: "Transaction history", security: [{ bearer: [] }], parameters: [{ name: "userId", in: "query", schema: { type: "string" } }], responses: { 200: { description: "OK" } } } },
          "/v1/accounts/{userId}/balance": { get: { summary: "Balance for an account", parameters: [{ name: "userId", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } } },
          "/v1/transfer": { post: { summary: "Transfer to a Finova mobile number", security: [{ bearer: [] }], requestBody: ex({ toMobile: "9000000001", amount: 100, note: "Lunch", pin: "4321" }), responses: { 201: { description: "Success" }, 400: { description: "Validation" }, 422: { description: "Limit / funds" } } } },
          "/v1/receipts/{id}": { get: { summary: "Receipt", security: [{ bearer: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } } },
          "/v1/upi/collect": { post: { summary: "Create UPI collect request", security: [{ bearer: [] }], requestBody: ex({ payerMobile: "9000000001", amount: 500, note: "Split" }), responses: { 201: { description: "Created" } } } },
          "/v1/upi/pay/{id}": { post: { summary: "Pay a UPI request", security: [{ bearer: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], requestBody: ex({ pin: "1234" }), responses: { 200: { description: "Paid" } } } },
          "/dev/time-shift": { post: { summary: "STAGING ONLY: move server clock forward", requestBody: ex({ minutes: 6 }), responses: { 200: { description: "OK" } } } },
          "/dev/sms": { get: { summary: "STAGING ONLY: SMS inbox", responses: { 200: { description: "OK" } } } }
        }
      });
      function ex(example) {
        return { content: { "application/json": { schema: { type: "object" }, example } } };
      }
      router.get("/openapi.json", (req, res) => res.json(openapi()));
      router.get("/swagger", (req, res) => res.type("html").send(`<!doctype html><html><head><title>Finova API - Swagger</title><link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css"></head><body><div id="ui"></div><script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"><\/script><script>SwaggerUIBundle({url:'/finova-api/openapi.json',dom_id:'#ui'})<\/script><noscript>Open /finova-api/openapi.json</noscript><p style="font:14px sans-serif;padding:10px">If this page is blank (no internet), read the spec at <a href="/finova-api/openapi.json">/finova-api/openapi.json</a> or the WikiPad API page.</p></body></html>`));
      function tables() {
        const hash = (p) => "$2b$10$" + crypto2.createHash("sha256").update("s" + p).digest("hex").slice(0, 40);
        return {
          users: db.users.map((u) => ({ id: u.id, mobile: u.mobile, name: u.name, password: on("B35") ? u.password : hash(u.password), pin: "****", balance: u.balance, locked: u.locked ? 1 : 0, failed_pins: u.failedPins, created_at: new Date(u.createdAt).toISOString() })),
          transactions: db.txns.map((t) => ({ id: t.id, from_user: t.fromId, to_user: t.toId, amount: t.amount, note: t.note, status: t.status, type: t.type, created_at: new Date(t.ts).toISOString() })),
          otps: db.otps.map((o) => ({ mobile: o.mobile, code: o.code, used: o.used ? 1 : 0, attempts: o.attempts, created_at: new Date(o.createdAt).toISOString() })),
          upi_requests: db.upi.map((x) => ({ id: x.id, requester: x.requesterId, payer: x.payerId, amount: x.amount, status: x.status, note: x.note })),
          audit_log: db.logs.slice(-200).map((l) => ({ ts: l.ts, level: l.level, message: l.msg }))
        };
      }
      function query(sql) {
        const m = String(sql).trim().replace(/;$/, "").match(/^select\s+(.+?)\s+from\s+(\w+)(?:\s+where\s+(.+?))?(?:\s+order\s+by\s+(\w+)(?:\s+(asc|desc))?)?(?:\s+limit\s+(\d+))?$/i);
        if (!m) return { error: "Only simple SELECT queries are supported: SELECT cols FROM table [WHERE col = value AND ...] [ORDER BY col [DESC]] [LIMIT n]" };
        const T = tables();
        const name = m[2].toLowerCase();
        if (!T[name]) return { error: "Unknown table " + name + ". Tables: " + Object.keys(T).join(", ") };
        let rows = T[name];
        if (m[3]) {
          const conds = m[3].split(/\s+and\s+/i).map((c) => c.trim().match(/^(\w+)\s*(=|!=|<>|>=|<=|>|<|like)\s*(.+)$/i));
          if (conds.some((c) => !c)) return { error: "Could not parse WHERE clause" };
          rows = rows.filter((r) => conds.every((c) => {
            const col = c[1], op = c[2].toLowerCase(), raw = c[3].trim().replace(/^'|'$/g, "");
            if (!(col in r)) return false;
            const a = r[col], num = !isNaN(raw) && raw !== "" && typeof a === "number";
            const x = num ? Number(raw) : raw, y = num ? a : String(a);
            if (op === "=") return y == x;
            if (op === "!=" || op === "<>") return y != x;
            if (op === ">") return y > x;
            if (op === "<") return y < x;
            if (op === ">=") return y >= x;
            if (op === "<=") return y <= x;
            return new RegExp("^" + raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*") + "$", "i").test(String(a));
          }));
        }
        if (m[4]) {
          const k = m[4], d = (m[5] || "asc").toLowerCase() === "desc" ? -1 : 1;
          rows = rows.slice().sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * d);
        }
        if (/^count\(\*\)$/i.test(m[1].trim())) return { columns: ["count"], rows: [{ count: rows.length }] };
        rows = rows.slice(0, m[6] ? Number(m[6]) : 100);
        let cols = m[1].trim() === "*" ? Object.keys(T[name][0] || {}) : m[1].split(",").map((s) => s.trim());
        if (cols.some((c) => !(T[name][0] && c in T[name][0])) && T[name][0]) return { error: "Unknown column in: " + m[1] };
        return { columns: cols, rows: rows.map((r) => Object.fromEntries(cols.map((c) => [c, r[c]]))) };
      }
      function init() {
        loadDb();
      }
      module.exports = { router, init, resetDb, query, BUGS, isActive, logs: () => db.logs.slice(-300), onFor: (n) => (id) => {
        const b = BUGS.find((x) => x.id === id);
        return !!b && isActive(b, n);
      } };
    }
  });

  // ../finova-workplace/server/jira.js
  var require_jira = __commonJS({
    "../finova-workplace/server/jira.js"(exports, module) {
      var store = require_store();
      var hub = require_hub();
      var fin = require_finova();
      var people = require_people();
      var world = require_world();
      var BUGS = fin.BUGS;
      var RANK = { Low: 1, Medium: 2, High: 3, Critical: 4 };
      var rand = (a, b) => a + Math.random() * (b - a);
      var textOf = (i) => [i.title, i.description, i.steps, i.expected, i.actual, (i.comments || []).filter((c) => c.by === "akhil").map((c) => c.text).join(" ")].join(" ").toLowerCase();
      function quality(i) {
        const t = textOf(i), missing = [];
        let score = 0;
        if ((i.title || "").trim().length >= 15) score += 15;
        else missing.push("a more descriptive title");
        if (/(\b1[.)]|step|navigate|click|enter|open|send|post|login|register|call)/.test((i.steps || "") + " " + (i.description || "")) && ((i.steps || "") + (i.description || "")).length > 30) score += 20;
        else missing.push("clear steps to reproduce");
        if ((i.expected || "").trim().length >= 8) score += 15;
        else missing.push("the expected result");
        if ((i.actual || "").trim().length >= 8) score += 15;
        else missing.push("the actual result");
        if ((i.env || "").trim().length >= 3) score += 10;
        else missing.push("environment and build");
        if (i.severity) score += 5;
        if ((i.attachments || []).length || /(screenshot|log|response|request|curl|postman|status \d{3}|\{.*\}|http\/|evidence|payload)/.test(t)) score += 20;
        else missing.push("evidence (request/response, log line or screenshot)");
        return { score, missing };
      }
      function matchHidden(S, i) {
        const t = textOf(i);
        let best = null;
        for (const b of BUGS) {
          const sh = (b.strong || []).filter((k) => t.includes(k.toLowerCase())).length, kw = (b.kw || []).filter((k) => t.includes(k.toLowerCase())).length;
          if (sh >= 1 || kw >= (b.min || 4)) {
            const sc = sh * 3 + kw;
            if (!best || sc > best.sc) best = { bug: b, sc };
          }
        }
        return best && best.bug;
      }
      var BY_DESIGN = [
        [/otp.*(log|sms inbox|visible|shown on)/, "The OTP shows in the SMS inbox on staging by design, there is no real SMS gateway here."],
        [/(time.?shift|time.?travel)/, "The time-shift helper is a staging-only tool, it is not part of the product."],
        [/(10,?000.*(balance|bonus)|sign.?up bonus)/, "The \u20B910,000 sign-up balance is a staging convenience, it is documented on the Environments page."]
      ];
      function addComment(S, issue, by, text) {
        const c = { id: Date.now() + "" + Math.floor(Math.random() * 99), by, text, sim: world.simNow(), ts: Date.now() };
        issue.comments.push(c);
        issue.updatedAt = Date.now();
        store.save();
        hub.broadcast({ type: "issue", id: issue.id });
        if (by !== "akhil") world.toast("Comment on " + issue.id, (people.byId(by) || {}).name + ": " + text.slice(0, 70), { app: "board", issue: issue.id });
        return c;
      }
      function setStatus(S, issue, status, resolution, by) {
        const old = issue.status;
        issue.history.push({ at: world.simNow(), by: by || "system", change: "status " + old + " -> " + status + (resolution ? " (" + resolution + ")" : "") });
        issue.status = status;
        issue.resolution = resolution || null;
        issue.updatedAt = Date.now();
        store.save();
        hub.broadcast({ type: "issue", id: issue.id });
      }
      var tone = {
        priya: { ask: (m) => "Not enough to work with. Missing: " + m + ". Add it and I will look.", ok: (n) => "Reproduced on build " + n + ". Good catch, taking it." },
        rahul: { ask: (m) => "Hmm, works on my machine \u{1F605} Can you add: " + m + "?", ok: (n) => "Okay, reproduced on build " + n + ", my bad. Will fix." },
        karthik: { ask: (m) => "Sorry, I could not reproduce from this. Could you add: " + m + "?", ok: (n) => "Oh no, yes I can see it on build " + n + ". Sorry! Fixing now." },
        ananya: { ask: (m) => "Could you add: " + m + "? I need it to compare against the design.", ok: (n) => "Confirmed on build " + n + ", it deviates from the design. I will fix it." },
        mohit: { ask: (m) => "Not clear what is wrong. Add: " + m + ".", ok: (n) => "Ugh fine, reproduced on build " + n + ". Will fix." }
      };
      var T = (d) => tone[d] || tone.priya;
      function ownerFor(i, bug) {
        if (bug && bug.owner) {
          if (/mobile|android|flutter/.test(textOf(i)) && bug.category === "ui") return "mohit";
          return bug.owner;
        }
        const t = textOf(i);
        if (/mobile|android|flutter/.test(t)) return "mohit";
        if (/ui|screen|button|layout|format|css|label/.test(t)) return "ananya";
        return "rahul";
      }
      function reply(S, issue, dev, text, delay) {
        setTimeout(() => {
          if (!S.issues.includes(issue)) return;
          addComment(S, issue, dev, text);
        }, delay == null ? rand(14e3, 4e4) : delay);
      }
      function evaluate(S, issue) {
        const q = quality(issue);
        issue.quality = q.score;
        issue.missing = q.missing;
        const build = S.finovaBuild, bug = matchHidden(S, issue);
        const dev = ownerFor(issue, bug), T_ = T(dev), diff = S.settings.difficulty;
        issue.assignee = dev;
        if (q.score < 60) {
          setStatus(S, issue, "To Do", "Needs Info", dev);
          return reply(S, issue, dev, T_.ask(q.missing.slice(0, 3).join(", ")) + " (Quality " + q.score + "/100)");
        }
        if (!bug) {
          const bd = BY_DESIGN.find((r) => r[0].test(textOf(issue)));
          if (bd) {
            setStatus(S, issue, "Done", "Not a Bug", dev);
            return reply(S, issue, dev, bd[1]);
          }
          issue.attempts = (issue.attempts || 0) + 1;
          if (issue.attempts === 1) {
            setStatus(S, issue, "To Do", "Needs Info", dev);
            return reply(S, issue, dev, "I cannot reproduce this on build " + build + " with these steps. Can you add the exact request/response and the time so I can check the logs? Also re-check the acceptance criteria.");
          }
          setStatus(S, issue, "Done", "Cannot Reproduce", dev);
          return reply(S, issue, dev, "Still cannot reproduce. Closing as Cannot Reproduce for now. If you have a reliable repro, reopen with the evidence and show Meera.");
        }
        const dup = S.issues.find((x) => x !== issue && x.type === "bug" && x.hiddenId === bug.id && x.resolution !== "Cannot Reproduce" && x.resolution !== "Needs Info" && !(x.status === "Done" && x.resolution === "Fixed"));
        const regress = S.issues.find((x) => x !== issue && x.type === "bug" && x.hiddenId === bug.id && x.status === "Done" && x.resolution === "Fixed");
        if (dup) {
          issue.hiddenId = bug.id;
          setStatus(S, issue, "Done", "Duplicate", dev);
          return reply(S, issue, dev, "Duplicate of " + dup.id + ". Please add details there if something is missing.");
        }
        if (!fin.isActive(bug, build)) {
          setStatus(S, issue, "To Do", "Needs Info", dev);
          return reply(S, issue, dev, "This passes for me on build " + build + ". Which build did you see it on? It may have been fixed already.");
        }
        if (diff === "hard" && !issue.pushed && Math.random() < 0.35 && !(issue.attachments || []).length) {
          issue.pushed = true;
          setStatus(S, issue, "To Do", "Needs Info", dev);
          return reply(S, issue, dev, "Cannot reproduce this at my end. Attach a screenshot or the raw request/response and I will look again.");
        }
        issue.hiddenId = bug.id;
        let txt = regress ? "This is a regression of " + regress.id + ", reproduced on build " + build + ". Sorry, my change brought it back. Fixing again." : T_.ok(build);
        if (issue.severity && RANK[issue.severity] - RANK[bug.severity] >= 2) txt += " I would rate it " + bug.severity + " though, not " + issue.severity + ", the impact is limited. We can discuss in triage.";
        else if (issue.severity && RANK[issue.severity] - RANK[bug.severity] <= -2) txt += " I think this is worse than " + issue.severity + ". Please review the severity.";
        issue.severityDev = bug.severity;
        setStatus(S, issue, "In Progress", null, dev);
        reply(S, issue, dev, txt);
      }
      function createBug(S, d) {
        const id = "PROJ-" + S.nextIssue++;
        const issue = {
          id,
          type: "bug",
          title: d.title || "",
          description: d.description || "",
          steps: d.steps || "",
          expected: d.expected || "",
          actual: d.actual || "",
          env: d.env || "staging, build " + S.finovaBuild,
          severity: d.severity || "Medium",
          priority: d.priority || "P1",
          status: "To Do",
          resolution: null,
          reporter: "akhil",
          assignee: null,
          labels: d.labels || [],
          story: d.story || null,
          attachments: d.attachments || [],
          comments: [],
          history: [{ at: world.simNow(), by: "akhil", change: "created" }],
          build: S.finovaBuild,
          createdSim: world.simNow(),
          createdAt: Date.now(),
          updatedAt: Date.now(),
          points: null
        };
        S.issues.push(issue);
        store.save();
        hub.broadcast({ type: "issue", id });
        evaluate(S, issue);
        return issue;
      }
      function onUserComment(S, issue, text) {
        addComment(S, issue, "akhil", text);
        if (issue.type === "bug" && issue.resolution && ["Needs Info", "Cannot Reproduce"].includes(issue.resolution)) evaluate(S, issue);
      }
      function onStatusChange(S, issue, to, was) {
        if (issue.type !== "bug") return;
        const dev = issue.assignee || "rahul";
        if (to === "Done" && was === "In QA") {
          issue.resolution = "Fixed";
          issue.closedBuild = S.finovaBuild;
          return;
        }
        if (to === "Done" && was !== "In QA" && !issue.resolution) {
          reply(S, issue, "meera", "Why is this closed without a verified fix? Please retest on the current build and add the result in a comment.", 8e3);
        }
        if (to === "To Do" && ["Cannot Reproduce", "Not a Bug", "Duplicate"].includes(was)) {
          issue.resolution = "Needs Info";
          issue.attempts = 1;
          return reply(S, issue, dev, "Reopened, okay. Add the evidence in a comment and I will check again.");
        }
        if (to === "In Progress" && was === "In QA") {
          const bug = BUGS.find((b) => b.id === issue.hiddenId);
          if (bug && fin.isActive(bug, S.finovaBuild)) return reply(S, issue, dev, "Reopened. Reproduced, will look again.");
          issue.resolution = "Needs Info";
          return reply(S, issue, dev, "It passes for me on build " + S.finovaBuild + ". Can you share the request/response from your retest?");
        }
      }
      function onBuild(S, n) {
        S.issues.filter((i) => i.type === "bug" && i.hiddenId && ["In Progress", "To Do"].includes(i.status) && !["Needs Info", "Cannot Reproduce", "Duplicate", "Not a Bug"].includes(i.resolution)).forEach((i, k) => {
          const bug = BUGS.find((b) => b.id === i.hiddenId);
          if (!bug) return;
          const dev = i.assignee || bug.owner;
          if (bug.fixedIn != null && n >= bug.fixedIn) {
            setStatus(S, i, "In QA", null, dev);
            reply(S, i, dev, "Fixed in build " + n + ". Please retest and close or reopen.", 4e3 + k * 1500);
          } else if (bug.fixedIn == null && n >= 6) {
            if (RANK[bug.severity] <= 2) reply(S, i, dev, "Not fixing this one for 1.0. Moving to backlog as post-launch. Please agree on severity.", 6e3 + k * 1500);
            else reply(S, i, dev, "This needs a design change and about two days. We should discuss it at go/no-go, it should not ship silently.", 6e3 + k * 1500);
          }
        });
      }
      var openBugCount = (S) => S.issues.filter((i) => i.type === "bug" && i.reporter === "akhil" && i.status !== "Done").length;
      var userBugs = (S) => S.issues.filter((i) => i.type === "bug" && i.reporter === "akhil");
      var openBySeverity = (S, sevs) => userBugs(S).filter((i) => i.status !== "Done" && sevs.includes(i.severityDev || i.severity));
      module.exports = { createBug, evaluate, addComment, setStatus, onUserComment, onStatusChange, onBuild, openBugCount, userBugs, openBySeverity, quality, matchHidden, RANK };
    }
  });

  // ../finova-workplace/server/coach.js
  var require_coach = __commonJS({
    "../finova-workplace/server/coach.js"(exports, module) {
      var fin = require_finova();
      var jira = require_jira();
      var ai = require_ai();
      var BUGS = fin.BUGS;
      var CATS = {
        negative: /(invalid|wrong|incorrect|reject|error|fail|empty|blank|missing|negative)/i,
        boundary: /(boundary|minimum|maximum|\bmin\b|\bmax\b|limit|exactly|just below|just above|2,00,000|200000|500000|50 char|51|\b0\.5\b|expir)/i,
        security: /(token|auth|idor|inject|log|password|session|lock|unauthor|encrypt|hash|permission)/i,
        concurrency: /(double|parallel|concurrent|twice|duplicate|idempot|simultan)/i,
        performance: /(slow|load|performance|response time|latency|seconds)/i,
        usability: /(label|format|message|empty state|responsive|screen|skeleton|₹|rs\.? )/i
      };
      function foundSet(S) {
        const set = /* @__PURE__ */ new Set();
        jira.userBugs(S).forEach((i) => {
          if (i.hiddenId && i.resolution !== "Duplicate") set.add(i.hiddenId);
        });
        return set;
      }
      function progress(S) {
        const bugs = jira.userBugs(S), found = foundSet(S), b = S.finovaBuild;
        const seen = BUGS.filter((x) => x.introduced <= b);
        const bySev = { Critical: [0, 0], High: [0, 0], Medium: [0, 0], Low: [0, 0] };
        seen.forEach((x) => {
          bySev[x.severity][1]++;
          if (found.has(x.id)) bySev[x.severity][0]++;
        });
        const activeUnfound = seen.filter((x) => fin.isActive(x, b) && !found.has(x.id));
        const slipped = seen.filter((x) => !fin.isActive(x, b) && !found.has(x.id));
        const rejected = bugs.filter((i) => ["Cannot Reproduce", "Not a Bug"].includes(i.resolution)).length;
        const dup = bugs.filter((i) => i.resolution === "Duplicate").length;
        const q = bugs.length ? Math.round(bugs.reduce((s, i) => s + (i.quality || 0), 0) / bugs.length) : 0;
        const stories = ["PROJ-101", "PROJ-102", "PROJ-103", "PROJ-104"].map((id) => {
          const tcs = S.tests.filter((t) => t.story === id);
          const cats = Object.keys(CATS).filter((c) => tcs.some((t) => CATS[c].test(t.title + " " + t.steps + " " + t.expected)));
          return { story: id, cases: tcs.length, executed: tcs.filter((t) => t.result).length, categories: cats };
        });
        return {
          build: b,
          day: S.clock.day,
          bugsReported: bugs.length,
          validFound: found.size,
          rejected,
          duplicates: dup,
          avgQuality: q,
          bySeverity: Object.fromEntries(Object.entries(bySev).map(([k, v]) => [k, { found: v[0], total: v[1] }])),
          missedActive: activeUnfound.length,
          missedSlipped: slipped.length,
          missedByCategory: countBy(activeUnfound.concat(slipped), "category"),
          testCases: S.tests.length,
          tcPassed: S.tests.filter((t) => t.result === "Pass").length,
          tcFailed: S.tests.filter((t) => t.result === "Fail").length,
          stories,
          chatsSent: S.stats.chatsSent,
          mailsSent: S.stats.mailsSent,
          eodDays: Object.keys(S.flags).filter((k) => /^eod\d+$/.test(k)).length,
          decision: S.flags.gonogo || null
        };
      }
      function countBy(a, k) {
        const o = {};
        a.forEach((x) => o[x[k]] = (o[x[k]] || 0) + 1);
        return o;
      }
      var HINTS = {
        validation: "Try inputs the happy path never uses: too short, too long, wrong characters, negative, empty. Compare each one against the acceptance criteria.",
        boundary: "Take every number in the acceptance criteria (5 minutes, 8 chars, \u20B91, \u20B92,00,000, \u20B95,00,000, 50 chars) and test just below, exactly on, and just above it.",
        security: "Think like someone who wants to steal money: other users' ids, calls without a token, tokens that live too long, secrets in logs, what the database stores.",
        concurrency: "Real users double-tap buttons and open two tabs. What happens when two requests arrive at the same moment?",
        "data-integrity": "Follow the money. Check balances before and after a failed operation, and check the DB (DataPeek) as well as the screen.",
        performance: "Try an account with a lot of history (see the Environments page) and time the dashboard call in Postman.",
        ui: "Read what the screen actually shows against the AC: number formats, empty states, small screens (375px).",
        "api-status": "Look at the HTTP status codes and error bodies in Postman, not just the message on screen. Do errors return 4xx?",
        accessibility: "Try the form with a keyboard only, or inspect the markup. Can a screen reader tell what each field is?"
      };
      function hint(S) {
        const p = progress(S), b = S.finovaBuild;
        const found = foundSet(S);
        const pool = BUGS.filter((x) => fin.isActive(x, b) && !found.has(x.id));
        const cats = countBy(pool, "category");
        let list = Object.keys(cats).sort((a, c) => cats[c] - cats[a]);
        if (!list.length) return "Nothing obvious left in this build. Now retest fixes, look for regressions in the new build, and write more test cases for the areas the devs changed.";
        const pick = list.find((c) => c !== S.coach.lastHintCat) || list[0];
        S.coach.lastHintCat = pick;
        S.coach.hints++;
        return "Hint (" + pick + "): " + (HINTS[pick] || HINTS.validation);
      }
      function feedbackFacts(S) {
        const p = progress(S), bugs = jira.userBugs(S), last = bugs[bugs.length - 1];
        const goods = [], bads = [];
        if (p.testCases >= 8) goods.push("You wrote " + p.testCases + " test cases.");
        else bads.push("Only " + p.testCases + " test case(s) written. Cover each story with positive, negative and boundary cases (aim for 8+ per P0 story).");
        const weak = p.stories.filter((s) => s.story !== "PROJ-104" && s.cases > 0 && s.categories.length < 3);
        if (weak.length) bads.push("Test coverage is narrow for " + weak.map((s) => s.story).join(", ") + " (categories seen: " + (weak[0].categories.join(", ") || "none") + "). Add negative, boundary and security cases.");
        const empty = p.stories.filter((s) => s.story !== "PROJ-104" && s.cases === 0).map((s) => s.story);
        if (empty.length) bads.push("No test cases yet for " + empty.join(", ") + ".");
        if (p.bugsReported === 0) bads.push("You have not raised any bugs yet. Testing finds things, so start exploring with Postman and the Finova web app.");
        else {
          if (p.avgQuality >= 80) goods.push("Your bug reports are well written (average quality " + p.avgQuality + "/100).");
          else bads.push("Average bug quality is " + p.avgQuality + "/100. Always include steps, expected, actual, environment/build and evidence" + (last && last.missing && last.missing.length ? " (your latest bug was missing: " + last.missing.join(", ") + ")" : "") + ".");
          if (p.rejected > 1) bads.push(p.rejected + " of your bugs were rejected. Check the acceptance criteria and your assumptions before raising.");
          if (p.validFound >= 6) goods.push("You found " + p.validFound + " real defects, including " + (p.bySeverity.Critical.found + p.bySeverity.High.found) + " Critical/High.");
          if (!p.bySeverity.Critical.found && p.build >= 3) bads.push("No Critical bug found so far. Think about money moving wrongly, security and data integrity.");
        }
        if (p.eodDays < Math.max(1, p.day - 1)) bads.push("You sent EOD status mails on " + p.eodDays + " of " + p.day + " days. Make this a daily habit, it is how remote work stays visible.");
        else goods.push("Your EOD status mails are consistent.");
        if (p.chatsSent < 5) bads.push("You have barely talked to the team. Ask Sneha about unclear AC, ping Ravi, post in #finova-qa.");
        const miss = Object.entries(p.missedByCategory).sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]);
        if (miss.length) bads.push("Areas where defects are still hiding (categories only): " + miss.join(", ") + ". Use /hint for guidance.");
        return { p, goods, bads };
      }
      async function feedback(S) {
        const f = feedbackFacts(S);
        const score = Math.max(30, Math.min(98, 40 + f.goods.length * 10 + Math.round(f.p.avgQuality / 5) + Math.min(f.p.validFound, 10) * 2 - f.bads.length * 3));
        let text = "Score: " + score + "/100\n\nWhat you did well:\n" + (f.goods.map((g) => "- " + g).join("\n") || "- Showing up and starting. Keep going.") + "\n\nWhat to improve:\n" + (f.bads.map((g) => "- " + g).join("\n") || "- Nothing major. Try Hard difficulty.");
        if (ai.hasKey() && S.settings.botMode !== "scripted") {
          const out = await ai.ask("You are a supportive but honest QA mentor. Write a short review (max 10 lines) of a QA engineer's work. Do not name specific hidden defects.", [{ role: "user", content: "Facts:\n" + JSON.stringify({ progress: f.p, goods: f.goods, improvements: f.bads }) }], 450);
          if (out) text = "Score: " + score + "/100\n\n" + out;
        }
        return text;
      }
      var QUESTIONS = [
        (s) => s.issues.some((i) => i.type === "bug" && i.reporter === "akhil") ? "Tell me about the most serious bug you found in Finova. How did you decide its severity and what evidence did you attach?" : "How do you decide the severity of a bug in a money-transfer feature? Give an example.",
        () => 'A developer says "cannot reproduce" on your bug. What do you do, step by step?',
        () => "Walk me through how you would test a money transfer feature. What categories of tests do you design?",
        () => 'The product owner says "we will decide later" about a vague requirement. How do you handle it?',
        () => "Would you sign off a release with an open High-severity bug? How do you decide and communicate it?",
        () => "You work remotely. How do you make sure your team and manager can see your work?",
        () => "What would you automate first in Finova and why? What would you keep manual?",
        () => "Tell me about a time a bug leaked to production (or could have). How would you prevent it?"
      ];
      function interviewQuestions(S) {
        const asked = S.interview.asked;
        const rest = QUESTIONS.map((q, i) => i).filter((i) => !asked.includes(i));
        const idx = (rest.length >= 5 ? rest : QUESTIONS.map((q, i) => i)).slice(0, 5);
        S.interview.asked = asked.concat(idx).slice(-8);
        return idx.map((i) => ({ n: i, q: QUESTIONS[i](S) }));
      }
      async function interviewAnswer(S, q, answer) {
        const words = answer.trim().split(/\s+/).length, a = answer.toLowerCase(), notes = [];
        let sc = 2;
        if (words >= 50) sc += 2;
        else notes.push("Too short. Aim for 60-120 words with a concrete example.");
        if (/(situation|task|when i|in my|at finova|for example|for instance)/.test(a)) sc += 2;
        else notes.push("Open with the situation or a real example.");
        if (/(i (checked|raised|logged|attached|verified|escalated|tested|asked|wrote|reproduced)|my approach|first|then)/.test(a)) sc += 2;
        else notes.push("Describe the actions YOU took, in order.");
        if (/(result|outcome|fixed|resolved|so that|because|impact|customer)/.test(a)) sc += 2;
        else notes.push("End with the result or impact.");
        let text = "Score: " + Math.min(10, sc) + "/10" + (notes.length ? "\n- " + notes.join("\n- ") : "\nGood structure. Add numbers or specifics to make it stronger.");
        if (ai.hasKey() && S.settings.botMode !== "scripted") {
          const out = await ai.ask("You are a QA interviewer. Rate the answer out of 10 and give 3 concrete improvements in under 8 lines.", [{ role: "user", content: "Question: " + q + "\nAnswer: " + answer }], 350);
          if (out) text = out;
        }
        return text;
      }
      function exportMarkdown(S) {
        const p = progress(S);
        let md = "# QA Portfolio - Finova (practice project)\n\nFictional company and product. Built for QA practice.\n\n";
        md += "## Summary\n- Test cases: " + p.testCases + "\n- Bugs reported: " + p.bugsReported + " (valid " + p.validFound + ", rejected " + p.rejected + ")\n- Average bug quality: " + p.avgQuality + "/100\n- EOD status mails: " + p.eodDays + "\n\n";
        md += "## Test cases\n" + (S.tests.map((t) => "### " + t.code + " - " + t.title + "\nStory: " + t.story + " | Priority: " + t.priority + " | Result: " + (t.result || "not run") + "\nSteps:\n" + t.steps + "\nExpected: " + t.expected + "\n").join("\n") || "_none_\n");
        md += "\n## Bug reports\n" + (jira.userBugs(S).map((i) => "### " + i.id + " - " + i.title + "\nSeverity: " + i.severity + " | Status: " + i.status + (i.resolution ? " (" + i.resolution + ")" : "") + " | Build: " + i.build + "\nSteps: " + i.steps + "\nExpected: " + i.expected + "\nActual: " + i.actual + "\nEnvironment: " + i.env + "\nDiscussion:\n" + i.comments.map((c) => "- " + c.by + ": " + c.text).join("\n") + "\n").join("\n") || "_none_\n");
        md += "\n## Status mails sent\n" + (S.mails.filter((m) => m.from === "akhil").map((m) => "### " + m.subject + "\n" + m.body + "\n").join("\n") || "_none_\n");
        return md;
      }
      module.exports = { progress, hint, feedback, interviewQuestions, interviewAnswer, exportMarkdown, foundSet, CATS };
    }
  });

  // ../finova-workplace/server/script.js
  var require_script = __commonJS({
    "../finova-workplace/server/script.js"(exports, module) {
      var store = require_store();
      var hub = require_hub();
      var people = require_people();
      var world = require_world();
      var lines = require_lines();
      var S = () => store.get();
      var P = (id) => (people.byId(id) || { name: id }).name;
      var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      var jira = () => require_jira();
      var coach = () => require_coach();
      var KB = [
        { who: ["sneha", "arjun", "rajesh"], re: /otp.*(resend|new otp|again|second|old|previous|invalidat)|(resend|new).*otp/i, ans: { sneha: "Good catch, the AC is silent here. Decision: only the latest OTP is valid, a new OTP invalidates the earlier one. I am adding it to PROJ-101 now.", arjun: "Sneha will confirm, but obviously only the newest one should work.", rajesh: "Security requirement: a new OTP supersedes the previous one. Only one active OTP per mobile." } },
        { who: ["sneha", "rajesh", "priya"], re: /otp.*(attempt|wrong|retry|brute|limit|lock)|wrong otp/i, ans: { sneha: "Not in the AC, but the security note says 5 wrong OTP attempts and then the user must request a new OTP. I will add it to the story.", rajesh: "Architecture requires a retry cap of 5 per OTP. Beyond that: HTTP 429 and a new OTP must be requested.", priya: "Cap is 5 attempts per OTP per the security design. Return 429 after that." } },
        { who: ["sneha", "rajesh", "priya"], re: /(token|session|jwt).*(expire|expiry|timeout|valid|lifetime)|(expire|expiry|timeout).*(token|session)/i, ans: { sneha: "Session timeout is a security design item. Ask Dr. Menon.", rajesh: "Tokens expire after 15 minutes. After that the API must return 401 with TOKEN_EXPIRED. The spec says so.", priya: "Access tokens: 15 minutes. After that 401 TOKEN_EXPIRED." } },
        { who: ["sneha", "arjun", "rajesh", "priya"], re: /(daily|per day|5,?00,?000).*(limit|cap|reset|day|midnight|ist|time ?zone)|day boundary|which day/i, ans: { sneha: "The daily cap is per calendar day in IST and resets at midnight IST. Only SUCCESSFUL transfers count. I will make the AC explicit.", arjun: "Daily limit is a regulatory thing, Sneha has the exact rule.", rajesh: "Per IST calendar day. Failed transfers do not count. The check and the debit must be atomic.", priya: "IST calendar day, successful transfers only. The check and debit should be atomic, yes." } },
        { who: ["sneha", "arjun"], re: /(available balance).*(balance)|difference between (available )?balance/i, ans: { sneha: "For Release 1.0 both are the same value. They diverge only when UPI holds are introduced later. Both must be shown.", arjun: "Same number for now, we show both because the design has both." } },
        { who: ["sneha", "ananya", "arjun"], re: /note.*(special|character|symbol|emoji|allowed|accept|format|&|apostrophe)|(special|symbol).*note/i, ans: { sneha: "Not specified in the AC. Decision: letters, digits, spaces and common punctuation including & and apostrophes must be accepted. Emojis are out of scope. Max 50 characters.", ananya: "UI allows 50 characters. Whether special characters are allowed is a Sneha decision.", arjun: "Notes are a nice-to-have, just do not let it break the transfer." } },
        { who: ["sneha", "priya", "rahul"], re: /(own|same|self|myself).*(number|account|mobile)|transfer to (self|myself)/i, ans: { sneha: 'Transfers to your own number are not allowed. Error: "You cannot transfer to your own number".', priya: "Self-transfer is rejected with a 400. It is in the BRD.", rahul: "Self transfer should be blocked, yes, per the BRD." } },
        { who: ["sneha", "arjun", "rajesh", "priya"], re: /pin.*(lock|wrong|attempt|fail|unlock)|(lock|locked).*(account|pin)/i, ans: { sneha: "After 5 consecutive wrong PINs the account locks. Unlocking is through support or the admin page. The wrong-PIN counter resets after a correct PIN.", arjun: "Five wrong PINs then locked. Support unlocks.", rajesh: "Lockout after 5 consecutive wrong PINs. Locked accounts get 423.", priya: "Five wrong PINs, then 423 ACCOUNT_LOCKED. Counter resets on success." } },
        { who: ["sneha", "arjun"], re: /(mobile|number).*(start|6|7|8|9|prefix|first digit)|indian number|country code/i, ans: { sneha: "Real Indian mobiles start with 6, 7, 8 or 9, but the AC only says 10 digits. Let me check with Arjun.", arjun: "Just 10 digits for 1.0. We will tighten it later." } },
        { who: ["sneha", "arjun", "priya", "rahul"], re: /(decimal|paise|fraction|0\.5|0\.50|minimum|₹1\b|min amount)/i, ans: { sneha: "Minimum is \u20B91.00. Amounts are limited to 2 decimal places. Anything below \u20B91 is rejected.", arjun: "Minimum is one rupee, that is the rule.", priya: "Reject below 1.00. Amount is a decimal with 2 places.", rahul: "Minimum is \u20B91, anything lower must be a 400." } },
        { who: ["sneha", "ananya", "arjun"], re: /(empty state|no transactions|new user).*(text|message|show)|what.*empty/i, ans: { sneha: 'Empty state text: "No transactions yet" and "No pending requests". Please check the design in Figma.', ananya: 'Design shows "No transactions yet" with an illustration.' } },
        { who: ["sneha", "ananya"], re: /(indian|lakh|comma|grouping|format).*(amount|currency|inr|₹)|1,23,456/i, ans: { sneha: "INR must use Indian digit grouping: \u20B91,23,456.78. It is in AC 5 of PROJ-102.", ananya: "We use the Indian grouping, as in the design spec." } },
        { who: ["sneha", "arjun", "priya"], re: /(sign.?up|welcome).*(bonus|balance)|10,?000/i, ans: { sneha: "The \u20B910,000 starting balance exists only on staging for testing. Production wallets start at zero.", arjun: "Staging convenience only, production starts at zero.", priya: "Staging only. It is a config flag." } },
        { who: ["sneha", "arjun", "vikram"], re: /(upi|collect).*(scope|include|test|sprint|ready)|prof?-?104/i, ans: { sneha: "PROJ-104 is not yours this sprint. The API contract with the NPCI sandbox is not final. You can test what is there, but do not raise bugs on unfinished parts.", arjun: "UPI is stretch for this release, focus on 101 to 103.", vikram: "PROJ-104 is at risk of spilling to Sprint 2. Do not spend much time on it." } },
        { who: ["sneha", "arjun", "priya", "rajesh"], re: /(double|twice|duplicate).*(tap|click|submit|debit|transfer)|idempoten/i, ans: { sneha: "Not explicitly in the AC, but a user must never be debited twice for one action. I will add it.", priya: "Transfers should be idempotent per request. We use an Idempotency-Key header.", rajesh: "Duplicate submissions must be idempotent. Duplicate debit is a Critical defect by definition." } },
        { who: ["sneha", "arjun", "rahul"], re: /(leading zero|pin.*0|0123)/i, ans: { sneha: "PIN is 4 digits and is a string, not a number. Leading zeros are valid.", rahul: "PIN is stored as a string, leading zeros allowed." } }
      ];
      function clarify(text, botId) {
        if (WORK_RE.test(text) && botId !== "akhil") return workBrief(botId).slice(0, 3).join(" ");
        for (const k of KB) if (k.re.test(text) && k.ans[botId]) return k.ans[botId];
        return null;
      }
      function factsFor(botId) {
        const s = S(), f = [];
        f.push("Staging accounts (password Test@1234): 9000000001 PIN 1234, 9000000002 PIN 4321, 9000000003 (\u20B9100), 9000000004 (120 txns), 9000000005 (empty). Docs are in WikiPad.");
        KB.filter((k) => k.ans[botId]).forEach((k) => f.push("- " + k.ans[botId]));
        if (botId !== "akhil") {
          try {
            f.push("- Your current work (explain it when asked): " + workBrief(botId).slice(0, 3).join(" "));
          } catch (e) {
          }
        }
        if (botId === "arjun") f.push("- Launch 15 Dec is fixed. Investors are watching. Prefer short, vague answers.");
        if (botId === "sri") f.push('- Staging is "Finova Web" in the dock; API under /finova-api. Builds come from develop via Jenkins (BuildBot CI). Currently on build ' + s.finovaBuild + ".");
        if (botId === "ravi") f.push("- Seeded accounts and Postman collection are in ApiPad / Environments wiki. Retest every fix on the new build.");
        return f.join("\n");
      }
      function mailSpecial(mail, to, s) {
        const t = (mail.subject + " " + mail.body).toLowerCase();
        if (/(eod|status)/.test(mail.subject.toLowerCase())) {
          s.flags["eod" + s.clock.day] = 1;
          store.save();
          const has = (k) => new RegExp(k, "i").test(mail.body), miss = [];
          if (!has("done|completed|finished|worked on")) miss.push("what you completed");
          if (!has("progress|ongoing|working on|in-progress")) miss.push("what is in progress");
          if (!has("block|risk|issue|dependency|none")) miss.push('blockers/risks (write "none" if none)');
          if (!has("tomorrow|plan|next")) miss.push("plan for tomorrow");
          const open = jira().userBugs(s).filter((i) => i.status !== "Done").length;
          let body = "Hi Akhil,\n\nThanks for the update.";
          if (miss.length) body += " It is missing: " + miss.join(", ") + ". I read these every evening and I want the same four parts each day.";
          else body += " Good structure, clear and easy to read.";
          if (s.tests.length === 0 && s.clock.day <= 2) body += " I do not see test cases in TestVault yet. I need them for PROJ-101 before the refinement.";
          if (open > 6) body += " You have " + open + " open bugs. Please make sure each has a severity argument ready for triage.";
          return body + "\n\nRegards,\nMeera";
        }
        if (/test case|test plan|review/.test(t) && to === "meera") {
          const tc = s.tests.length;
          return "Hi Akhil,\n\nI looked at TestVault. You have " + tc + " test case(s). " + (tc < 8 ? "That is thin for three P0 stories, please add more." : "Volume is fine.") + ' Use "Request Review" on a story and I will check coverage of negative, boundary and security cases.\n\nRegards,\nMeera';
        }
        return null;
      }
      function reviewTests(s, story) {
        const tcs = s.tests.filter((t) => t.story === story);
        const C = coach().CATS;
        const cats = Object.keys(C).filter((c) => tcs.some((t) => C[c].test(t.title + " " + t.steps + " " + t.expected)));
        const miss = Object.keys(C).filter((c) => !cats.includes(c) && (story !== "PROJ-102" || !["concurrency"].includes(c)));
        const weak = tcs.filter((t) => (t.expected || "").trim().length < 8 || /works? (fine|properly)|as expected|correctly\b/i.test(t.expected));
        let txt = story + ": " + tcs.length + " test case(s) reviewed. ";
        if (!tcs.length) return txt + "Nothing to review yet. Write cases first, positive and negative.";
        txt += "Covered: " + (cats.join(", ") || "only basic flows") + ". ";
        if (miss.length) txt += "Missing: " + miss.join(", ") + ". Think about limits, expiry, retries and what a malicious user would try. ";
        if (weak.length) txt += weak.length + ' case(s) have vague expected results ("works properly" is not a result). ';
        if (tcs.length < 8) txt += "Aim for 8+ cases for a P0 story. ";
        if (!miss.length && !weak.length && tcs.length >= 8) txt += "Solid. Approved.";
        return txt.trim();
      }
      var WORK_RE = /(what (are|r) you (working|doing)|what('s| is| are) (your|ur) (work|task|status|progress|plan)|(explain|tell|walk|brief|update|share|give).{0,30}(work|task|progress|status)|your (work|tasks?|status|progress)|what have you (been )?(doing|done)|how('s| is) your (work|sprint))/i;
      var queueOf = (s, id) => s.issues.filter((i) => i.type === "bug" && i.assignee === id && i.status !== "Done" && i.reporter === "akhil");
      var workOf = (s, id) => s.issues.filter((i) => i.type !== "bug" && i.assignee === id && i.status !== "Done");
      var listIssues = (a, n) => a.slice(0, n || 3).map((i) => i.id + ", " + i.title).join("; ");
      function workBrief(id) {
        const s = S(), b = s.finovaBuild, day = s.clock.day, mine = workOf(s, id), q = queueOf(s, id), prog = coach().progress(s);
        const nb = EVENTS.filter((e) => e.type === "build" && !s.fired[e.id]).sort((a, c) => a.day - c.day || a.min - c.min)[0];
        const open = jira().userBugs(s).filter((i) => i.status !== "Done").length;
        const tasks = mine.length ? "On the board I own " + listIssues(mine, 3) + "." : "Nothing big is assigned to me on the board right now.";
        const qline = q.length ? "I also have " + q.length + (q.length > 1 ? " bugs" : " bug") + " from you in my queue: " + listIssues(q, 3) + "." : "I have no open bugs from you at the moment.";
        const nextBuild = nb ? "The next build, number " + nb.n + ", is planned for day " + nb.day + " around " + world.fmtMin(nb.min) + "." : "The release candidate is already out.";
        const done = s.onboarding.filter((o) => o.done).length;
        const B = {
          meera: [
            "I am responsible for the quality of Release 1.0. We are on day " + day + ", staging runs build " + b + ", and the launch is on the fifteenth of December.",
            "From QA I can see " + prog.bugsReported + " bugs raised by you and " + prog.testCases + " test cases. " + (open ? "You have " + open + " bugs still open, and I want each of them ready for the Tuesday triage." : "Your bug list is empty, and that worries me on a banking app."),
            "My focus is the go or no-go meeting. I will ask you for open Critical and High bugs, regression results and a clear recommendation backed by evidence."
          ],
          ravi: [
            "I am running regression for onboarding and the dashboard, and I look after the Postman collection and the seeded test accounts. The domain rules I watch most are limits, expiry times and what happens to money when something fails.",
            "Test data on staging is messy because test-finova-01 is still not ready. Accounts 9000000001 to 9000000005 are the stable ones. " + nextBuild,
            "When a new build lands I run a ten minute smoke first, register, login, dashboard and one transfer, and only then go deeper."
          ],
          sneha: [
            "I own the requirements for PROJ-101 to 103. I keep the acceptance criteria current and I record every decision on the story, so nothing lives only in chat.",
            "Recent decisions: only the latest OTP is valid, five wrong OTP attempts end that OTP, the daily cap follows the Indian calendar day, and notes must accept ampersands and apostrophes. PROJ-104 is waiting for the NPCI contract.",
            "If something is not in the acceptance criteria it is not in this sprint. Ask me in writing on the story and I will answer there."
          ],
          arjun: [
            "My job is the outcome, a launch on the fifteenth with the investors happy. The three P0 stories are registration, dashboard and transfer, and UPI is a stretch.",
            "I am also handling the partner bank. They are watching speed and security closely, so I will lean on QA for a straight answer on risk.",
            "Details I leave to Sneha and the team. I just need to know whether something blocks the launch."
          ],
          vikram: [
            "I run the sprint. " + s.issues.filter((i) => i.status === "To Do").length + " items are To Do, " + s.issues.filter((i) => i.status === "In Progress").length + " in progress, " + s.issues.filter((i) => i.status === "In QA").length + " in QA and " + s.issues.filter((i) => i.status === "Done").length + " done.",
            "My priorities are unblocking people, keeping builds on a schedule, and protecting the team from late scope changes. " + nextBuild,
            "If you are blocked for more than an hour, tell me and I will chase whoever is needed."
          ],
          rajesh: [
            "I own the architecture. Spring Boot services sit behind an API gateway, PostgreSQL runs on RDS, and everything is containerised on EKS.",
            "The security rules are fixed. Tokens live fifteen minutes, OTP retries are capped, secrets never reach the logs, the daily limit check and the debit must be atomic, and transfers must be idempotent.",
            "Any change to the API contract comes through me. I expect precise reports that cite the spec."
          ],
          priya: [
            "I lead backend. Right now I am reviewing pull requests, working on rate limiting for the auth endpoints, and looking at the dashboard query for customers with long histories.",
            tasks + " " + qline,
            "Send me the request, the response and the log line. With those I can usually reproduce within minutes."
          ],
          rahul: [
            "I build the registration and transfer services, OTP handling, limits and the transfer flow itself. " + tasks,
            qline + " " + (q.length ? "I will pick them up in order of severity." : ""),
            "Tell me the build number and the exact input and I will look right away."
          ],
          karthik: [
            "I am on the UPI collect and pay APIs and the Swagger documentation. The NPCI sandbox contract keeps changing, so that part is slow. " + tasks,
            qline,
            "I am still learning, so if my explanation is unclear please ask again, I do not mind."
          ],
          ananya: [
            "I build the web UI, the dashboard, the transfer screen, empty states and number formatting. " + tasks,
            qline + " Design is final in Figma, so I match it exactly.",
            "For UI bugs, please send a screenshot and the screen width."
          ],
          mohit: [
            "I build the Flutter app, mostly the dashboard and the UPI intent. " + tasks,
            qline,
            "I sync with the API whenever it changes, so please announce contract changes in the dev channel."
          ],
          fatima: [
            "I design the screens. The receipt screen is final, the transfer flow is final, and I am holding the system consistent.",
            "Every late change costs me about a day and costs QA a recheck of every screen, so I ask everyone to stop changing things before freeze.",
            "I am happy to walk you through any screen in Figma."
          ],
          sri: [
            "I own the environments, Jenkins and access. Staging is on build " + b + (s.outage ? ", but it is down right now and I am working on it." : " and is healthy.") + " test-finova-01 with seeded data is still in progress.",
            nextBuild,
            "If you see a 503 or a strange environment problem, tell me the time and I will check the logs."
          ],
          pooja: [
            "I handle your onboarding. You have completed " + done + " of " + s.onboarding.length + " checklist items in the people portal" + (s.assetSigned ? ", and your asset form is signed." : ", and your asset form is still unsigned."),
            "I also look after leave, payroll forms and policies.",
            "Tell me if anything is missing and I will chase IT."
          ],
          it: ["I handle laptops, VPN, email and access. Raise a ticket in the people portal and I will pick it up.", "For VPN problems, share the error text and your asset tag."]
        };
        const out = (B[id] || ["I am working on my tasks for Release 1.0. " + tasks]).slice();
        out.push("Want me to go deeper on any of that?");
        return out;
      }
      var PICKUP = {
        meera: "Meera here. Go ahead, Akhil.",
        ravi: "Hey Akhil, Ravi. What is up?",
        sneha: "Hi Akhil, Sneha speaking.",
        arjun: "Hey, I have only a few minutes. What is it?",
        vikram: "Hi Akhil, Vikram. Need something unblocked?",
        rajesh: "Rajesh Menon speaking.",
        priya: "Priya here. Quickly please.",
        rahul: "Hey Akhil! Rahul here.",
        karthik: "Hi Akhil! Karthik here, how can I help?",
        ananya: "Hi Akhil, Ananya here.",
        mohit: "Yeah, Mohit. Tell me.",
        fatima: "Hi Akhil, Fatima here.",
        sri: "Sri here. Go ahead.",
        pooja: "Hi Akhil! Pooja here, how can I help?",
        it: "IT Support, Dev speaking. What is the problem?"
      };
      function nameTokens(id) {
        return P(id).replace(/["'.]/g, " ").split(/\s+/).filter((w) => w.length > 2 && w.toLowerCase() !== "dr").map((w) => w.toLowerCase());
      }
      function callScript(opts, s) {
        const ids = opts.with, first = ids[0], multi = ids.length > 1, st = world.statusOf(first);
        const sc = [{ ring: 2600 }, { who: first, text: (st === "away" ? "I am at lunch, but go ahead, a quick one. " : "") + (PICKUP[first] || "Hi Akhil, " + P(first).split(" ")[0] + " here.") }];
        if (multi) ids.slice(1).forEach((id) => sc.push({ who: id, text: id === "ravi" ? "Joined. Hey all." : "Hi, " + P(id).split(" ")[0] + " here, I just joined." }));
        sc.push({ who: first, text: multi ? "We are all here. Ask any of us by name, or ask what everyone is working on." : "Ask me anything, or ask what I am working on right now." }, { pause: 1 });
        return { title: multi ? "Huddle: " + ids.map((i) => P(i).split(" ")[0]).join(", ") : "Call with " + P(first), agenda: [multi ? "Group huddle" : "Voice call"], script: sc, noTimeout: true, kind: "call" };
      }
      var WITH = { standup: ["vikram", "meera", "ravi", "rahul", "karthik", "ananya", "priya", "sri", "mohit"], intro: ["meera"], kt: ["sneha", "ravi"], refine: ["sneha", "arjun", "priya", "meera", "vikram"], triage: ["vikram", "meera", "rahul", "priya", "ananya", "karthik", "mohit"], checkin: ["meera"], review: ["arjun", "vikram", "meera", "priya", "ananya", "sneha"], retro: ["vikram", "meera", "ravi", "rahul", "ananya", "priya"], gonogo: ["arjun", "meera", "priya", "vikram", "rajesh", "sri"] };
      var SLIDES_KT = [
        { title: "Finova - what are we building?", lines: ["Digital bank for retail customers (neo-bank + UPI + wallet)", "Web + Flutter mobile + REST API", 'Release 1.0 "First Public Launch" - 15 Dec 2026', "Code freeze: 11 Dec"] },
        { title: "Customer journey", lines: ["1. Register with mobile number + OTP", "2. Set password and 4-digit PIN, wallet auto-created", "3. See dashboard: balance, last 5 transactions, UPI requests", "4. Send money to another Finova number with PIN", "5. Receipt for both sides"] },
        { title: "PROJ-101 Registration", lines: ["10-digit unique mobile, 6-digit OTP, 5 minute expiry", "Password: min 8, 1 uppercase, 1 digit, 1 special", "No partial account on failure"] },
        { title: "PROJ-102 Dashboard", lines: ["Balance + available balance, last 5 transactions", "Pending UPI requests, empty states, skeleton loading", "INR format with Indian grouping: \u20B91,23,456.78"] },
        { title: "PROJ-103 Money transfer", lines: ["Recipient mobile, amount \u20B91 to \u20B92,00,000 per transaction", "\u20B95,00,000 per day cap", "Note up to 50 chars, PIN to confirm", "Failure = no debit. Success = both get receipts"] },
        { title: "Environments & tools", lines: ["Staging: Finova Web + /finova-api (Swagger)", "OTP -> SMS inbox, logs -> LogScope, DB -> DataPeek", "Test accounts on the WikiPad Environments page", "Jira board = TrackBoard, test cases = TestVault"] }
      ];
      function buildMeeting(mid, s, opts) {
        const d = s.clock.day, prog = coach().progress(s), bugs = jira().userBugs(s);
        const M = {
          call: () => callScript(opts, s),
          standup: () => {
            const up = { rahul: ["Working on OTP and transfer limits for 101 and 103. No blockers.", "Fixing review comments on transfer. Waiting for Priya on the limits logic.", "Bug fixes from QA, then the PIN lock work."], karthik: ["UPI collect API, the sandbox contract is still changing, a bit blocked.", "Swagger examples and the dashboard query, almost done.", "Fixing a few small bugs. Sorry, slow yesterday!"], ananya: ["Dashboard skeleton and formatting. No blockers.", "Responsive fixes for the transfer screen.", "Polishing the empty states."], priya: ["Code reviews and rate limiting for auth endpoints.", "Performance look at the dashboard query.", "Security hardening, will pick up QA bugs after."], sri: ["Setting up test-finova-01. Builds go out from develop after the nightly.", "Jenkins is stable. Next build planned today.", "Working on the environment. Staging stays up unless I say otherwise."], mohit: ["Flutter screens for dashboard. Will sync with API changes.", "Biometric spike on hold, the UPI intent is first.", "Mobile build is ready for the next API build."], ravi: ["Regression pack for onboarding, helping Akhil with data.", "Updating regression cases for the new build.", "Exploratory on transfer, nothing blocking."] };
            const pickU = (k) => up[k][(d + k.length) % up[k].length];
            const sc = [{ who: "vikram", text: d === 1 ? "Morning everyone. Quick standup. First, we have a new joiner in QA today, Akhil Kudikala. Akhil, say hi and a line about yourself." : "Morning all. Standup. Updates in two lines please. Rahul, you first." }];
            if (d === 1) sc.push({ pause: 1 }, { who: "meera", text: "Welcome Akhil. He owns QA for onboarding, dashboard and transfer. Be kind to him in code reviews and bug replies \u{1F642}" }, { who: "rahul", text: "Welcome! Ping me anytime. Just send the request and response with your bugs, saves time." }, { who: "priya", text: "Welcome. Logs are your friend, always attach them." }, { who: "ananya", text: "Hi Akhil! For UI bugs, add the screen size and a screenshot please." }, { who: "mohit", text: "Hey." }, { who: "vikram", text: "Great. Sprint 1 is in flight, launch 15 Dec. Updates tomorrow onwards. Thanks everyone." });
            else {
              ["rahul", "ananya", "priya", "sri", "mohit", "ravi"].forEach((k) => sc.push({ who: k, text: pickU(k) }));
              if (d === 7) sc.splice(2, 0, { who: "karthik", text: "I am on leave today, sorry, posting async: UPI API and Swagger done, handover note is in the board." });
              else sc.push({ who: "karthik", text: pickU("karthik") });
              sc.push({ who: "vikram", text: "Akhil, yesterday, today, blockers?" }, { pause: 1 }, { who: "vikram", text: "Thanks. If something is blocked, tell me now, not at 4 PM." });
              const open = bugs.filter((i) => i.status !== "Done").length;
              if (open > 0 && d > 2) sc.push({ who: "meera", text: "Akhil, you have " + open + " open bug(s). Please keep them updated. Devs, please respond to your tickets before lunch." });
            }
            return { title: "Daily Standup", agenda: ["Yesterday / today / blockers"], script: sc };
          },
          intro: () => ({ title: "1:1 Intro with Meera", agenda: ["Product", "How we run QA", "Ground rules", "First tasks"], script: [
            { who: "meera", text: "Akhil, good. Let us not waste time. Three things today. One, the product. Finova is a digital bank. Launch is Dec 15, we are in Sprint 1. You own QA for the onboarding, dashboard and money-transfer workstream. Ravi is your context buddy." },
            { who: "meera", text: "Two, how we run. Two-week sprints, builds drop on develop. You test and raise bugs in TrackBoard with steps, expected vs actual, environment, severity and evidence. Vague bugs get bounced back. Developers triage in the Tuesday bug meeting and you defend your bugs there." },
            { who: "meera", text: "If a dev says cannot reproduce, you come to me with evidence before it gets marked invalid." },
            { who: "meera", text: "Three, the ground rule. I do not want you to just find what is broken. I want what is broken and would make a customer angry. Ask questions when requirements are fuzzy. That is a good tester, not a slow one." },
            { who: "meera", text: "Test data: no seeded environment yet, Sri is setting up test-finova-01. Use staging and your own accounts. Write first test cases today and put them in TestVault by EOD. Questions?" },
            { pause: 1 },
            { who: "meera", text: "Good. Also come to the product walkthrough at 11:30 with Sneha. We have the investor advisory board demo tomorrow, so I need you sharp." }
          ] }),
          kt: () => ({ title: "Product Walkthrough (KT) with Sneha", agenda: ["Product & users", "Customer journey", "Sprint 1 stories", "Environments & tools"], slides: SLIDES_KT, script: [
            { who: "sneha", slide: 0, text: "Hi Akhil. I will walk you through the product. Finova is a digital bank for retail customers. Web, mobile and API. Release 1.0 is the first public launch on 15 December. Code freeze is 11 December." },
            { who: "sneha", slide: 1, text: "The customer journey: register with a mobile number and OTP, set a password and PIN, land on the dashboard, and send money to another Finova number. Both sides get receipts." },
            { pause: 1 },
            { who: "sneha", slide: 2, text: "PROJ-101, registration. Ten digit unique mobile, six digit OTP with five minute expiry, password policy, and no partial account on failure." },
            { who: "sneha", slide: 3, text: "PROJ-102, the dashboard. Balance, available balance, last five transactions, pending UPI requests, empty states, and the Indian number format." },
            { who: "sneha", slide: 4, text: "PROJ-103, transfers. \u20B91 minimum, \u20B92,00,000 per transaction and \u20B95,00,000 per day. Note up to 50 characters. PIN to confirm. On failure the money must not leave the account." },
            { pause: 1 },
            { who: "ravi", slide: 5, text: "Tools: Finova Web and the API are on staging. OTPs land in the SMS inbox. Logs are in LogScope and the DB in DataPeek, read only. Accounts are on the Environments wiki page." },
            { who: "sneha", slide: 5, text: "Anything unclear in the AC, write it as a question on the story. I will answer in writing. Any questions now?" },
            { pause: 1 },
            { who: "sneha", text: "Good. Start with PROJ-101 test cases. We refine tomorrow at 11." }
          ] }),
          refine: () => ({ title: "Sprint 1 Backlog Refinement", agenda: ["PROJ-101 open points", "PROJ-102", "PROJ-103", "PROJ-104 spillover"], script: [
            { who: "vikram", text: "Refinement time. Sneha, take us through the stories. Akhil, this is where you flag unclear acceptance criteria." },
            { who: "sneha", text: "PROJ-101 first. Any questions on the AC?" },
            { pause: 1 },
            { who: "arjun", text: "Let us not over-engineer registration. The AC is fine for 1.0, we can decide later on the edge cases." },
            { who: "priya", text: "We need decisions on OTP retries and token lifetime though. I do not want to guess in code." },
            { who: "sneha", text: "PROJ-102 and 103. Questions, Akhil?" },
            { pause: 1 },
            { who: "meera", text: "Akhil, what is the biggest risk you see in these three stories?" },
            { pause: 1 },
            { who: "vikram", text: "PROJ-104 will probably spill to Sprint 2, the NPCI contract is moving. QA: do not spend time there. Thanks all." }
          ] }),
          triage: () => {
            const open = bugs.filter((i) => i.status !== "Done" || i.resolution && ["Cannot Reproduce", "Not a Bug", "Duplicate"].includes(i.resolution));
            const sc = [{ who: "vikram", text: "Bug triage. We go through Akhil's open bugs one by one. Akhil defends, dev responds, Meera decides." }];
            if (!bugs.length) sc.push({ who: "meera", text: "Akhil, I see no bugs in TrackBoard. Build " + s.finovaBuild + " has been on staging for days. What have you been testing? Be honest." }, { pause: 1 }, { who: "priya", text: "Not complaining, but zero bugs on a banking app is not a good sign." });
            open.slice(0, 5).forEach((i) => {
              const dev = i.assignee || "rahul", bug = require_finova().BUGS.find((b) => b.id === i.hiddenId);
              sc.push({ who: "vikram", text: i.id + ": " + i.title + ". Severity " + i.severity + ", status " + i.status + (i.resolution ? " (" + i.resolution + ")" : "") + ". Akhil?" }, { pause: 1 });
              if (i.resolution === "Cannot Reproduce" || i.resolution === "Needs Info") sc.push({ who: dev, text: "I could not reproduce this with the steps provided. Which build and what exact data?" }, { who: "meera", text: "Akhil, did you attach the request and response? If yes, I back you. If not, that is on you." });
              else if (bug && i.severity !== bug.severity) sc.push({ who: dev, text: "Fair bug, but I see it as " + bug.severity + ", not " + i.severity + "." }, { who: "meera", text: "Akhil, justify your severity with customer impact. What is the worst case?" }, { pause: 1 });
              else sc.push({ who: dev, text: bug ? "Agreed, I can reproduce it. I will take it." : "I will check it." }, { who: "meera", text: "Good. Fix and send it back to QA." });
            });
            sc.push({ who: "vikram", text: "That is it. Devs, update your tickets today. Thanks." });
            return { title: "Bug Triage (Tuesday)", agenda: ["Open bugs", "Severity", "Cannot reproduce / disputes"], script: sc };
          },
          checkin: () => {
            const sc = [
              { who: "meera", text: "Mid-sprint check-in. Casual, but I want honest answers. How are you finding it so far, and where do you feel stuck?" },
              { pause: 1 },
              { who: "meera", text: "Estimates. If I ask you to do a full regression of PROJ-101 to 103 on a new build, how long, and why?" },
              { pause: 1 }
            ];
            const v = coach().progress(s);
            sc.push({ who: "meera", text: "My view: you have raised " + v.bugsReported + " bugs with an average quality of " + v.avgQuality + " out of 100, and written " + v.testCases + " test cases. " + (v.avgQuality >= 80 ? "Your bug reports are good, keep that standard." : "Bug quality needs work: always steps, expected, actual, environment and evidence.") });
            if (v.eodDays < v.day - 2) sc.push({ who: "meera", text: "You missed EOD mails on some days. When we are remote, that mail is how I know what you did. Please make it daily." });
            sc.push({ who: "meera", text: "What do you want from me, anything blocking your growth here? Be direct." }, { pause: 1 }, { who: "meera", text: "Noted. Good. Keep going, and use the Coach feedback to check yourself. Thanks." });
            return { title: "Mid-sprint Check-in with Meera", agenda: ["How it is going", "Estimates", "Feedback"], script: sc };
          },
          review: () => ({ title: "Sprint Review & Demo", agenda: ["Demo", "QA status", "Open risks"], script: [
            { who: "vikram", text: "Sprint review. Arjun, Ananya will demo the flows on build " + s.finovaBuild + "." },
            { who: "ananya", text: "Demoing registration, dashboard and transfer on staging now." },
            { who: "arjun", text: "Looks good. QA, what is the quality status? Keep it short, are we on track for the 15th?" },
            { pause: 1 },
            { who: "meera", text: "We will give the full picture at the go/no-go. Akhil, please have your numbers ready: open Critical and High bugs, verified stories, regression status." },
            { who: "sneha", text: "Stories 101, 102 and 103 are functionally complete. 104 moves to Sprint 2." }
          ] }),
          retro: () => ({ title: "Sprint Retrospective", agenda: ["What went well", "What to improve", "Actions"], script: [
            { who: "vikram", text: "Retro time. What went well this sprint? Akhil, you are new, your outside view is gold." },
            { pause: 1 },
            { who: "rahul", text: "Bugs with logs attached were fixed fast. Please keep that." },
            { who: "priya", text: "Improve: builds arriving late and test data missing. Let us agree on a build schedule." },
            { who: "vikram", text: "And what should we improve, Akhil? Process, communication, anything." },
            { pause: 1 },
            { who: "meera", text: "Action: QA to get seeded data on test-finova-01, devs to announce builds by 11 AM. Good retro, thanks." }
          ] }),
          gonogo: () => {
            const hid = require_finova().BUGS, b = s.finovaBuild, found = coach().foundSet(s);
            const mine = bugs.filter((i) => i.status !== "Done");
            const crit = mine.filter((i) => ["Critical", "High"].includes(i.severityDev || i.severity));
            return { title: "Release Readiness / Go-No-Go", agenda: ["Quality status", "Open Critical/High", "Decision"], script: [
              { who: "vikram", text: "Go/no-go for Release 1.0. Candidate build is " + b + ". Meera, QA status please." },
              { who: "meera", text: "Akhil prepared QA status. Akhil, give us the numbers: open Critical and High bugs, what is verified, and what is risky." },
              { pause: 1 },
              { who: "meera", text: "For the record, TrackBoard shows " + mine.length + " open bug(s) from QA, " + crit.length + " of them Critical or High. Test cases: " + s.tests.length + ", " + s.tests.filter((t) => t.result === "Pass").length + " passed, " + s.tests.filter((t) => t.result === "Fail").length + " failed." },
              { who: "arjun", text: "We cannot slip the 15th. Investors are expecting it. Can we ship with known issues and patch after launch?" },
              { who: "rajesh", text: "No Critical security defects may ship. That is a non-negotiable architecture requirement." },
              { who: "priya", text: "Engineering can fix issues in two days if needed, but that moves the date." },
              { who: "vikram", text: "QA owns the recommendation. Akhil, Go or No-Go, and why? After you speak, choose your recommendation with the buttons." },
              { pause: 1 },
              { decision: 1 }
            ] };
          }
        };
        const m = M[mid]();
        m.id = mid;
        m.with = opts && opts.with || WITH[mid] || ["meera"];
        return m;
      }
      var chain = Promise.resolve();
      var runId = 0;
      function snapshot() {
        const l = S().live;
        return l && { id: l.id, title: l.title, with: l.with, agenda: l.agenda, slides: l.slides || null, slide: l.slide || 0, transcript: l.transcript, kind: l.kind || "meeting", over: l.over, waiting: !!l.waiting, decision: !!l.decision, started: l.startedAt };
      }
      function pushLine(who, text, slide) {
        const l = S().live;
        if (!l) return;
        const line = { who, text, ts: Date.now() };
        l.transcript.push(line);
        if (slide != null) l.slide = slide;
        hub.broadcast({ type: "meetLine", line, slide: l.slide || 0 });
        store.save();
      }
      async function speak(me, who, text, slide) {
        if (me !== runId || !S().live) return false;
        hub.broadcast({ type: "meetTyping", who });
        await sleep(1200 + text.length * 22);
        if (me !== runId || !S().live) return false;
        pushLine(who, text, slide);
        return true;
      }
      async function play(me, m) {
        const l = S().live;
        for (const step of m.script) {
          if (me !== runId || !S().live) return;
          if (step.ring) {
            hub.broadcast({ type: "meetRing", who: m.with[0] });
            await sleep(step.ring);
            continue;
          }
          if (step.pause) {
            l.waiting = true;
            l.waitUntil = Date.now() + (m.noTimeout ? 1e12 : 8e4);
            hub.broadcast({ type: "meetWait", on: true });
            let t = 0;
            while (l.waiting && me === runId && S().live && Date.now() < l.waitUntil) await sleep(400);
            if (me !== runId || !S().live) return;
            if (l.waiting) {
              l.waiting = false;
              hub.broadcast({ type: "meetWait", on: false });
              await speak(me, m.with[0], "We are short on time, let us take that offline.");
            }
            continue;
          }
          if (step.decision) {
            l.decision = true;
            hub.broadcast({ type: "meetDecision" });
            return;
          }
          if (!await speak(me, step.who, step.text, step.slide)) return;
          await sleep(500);
        }
        if (S().live && me === runId && m.kind !== "call") {
          hub.broadcast({ type: "meetDone" });
        }
      }
      function startMeeting(mid, opts) {
        const s = S();
        if (s.live && !s.live.over) endMeeting(true);
        const m = buildMeeting(mid, s, opts);
        runId++;
        const me = runId;
        s.live = { id: mid, title: m.title, with: m.with, agenda: m.agenda, slides: m.slides || null, slide: 0, transcript: [], over: false, waiting: false, startedAt: Date.now(), day: s.clock.day, userLines: 0, kind: m.kind || "meeting" };
        if (m.kind !== "call") s.flags["att_" + mid + "_" + s.clock.day] = 1;
        store.save();
        hub.broadcast({ type: "meetStart", live: snapshot() });
        play(me, m);
        return snapshot();
      }
      function userSay(text) {
        const s = S(), l = s.live;
        if (!l || l.over) return;
        pushLine("akhil", text);
        l.userLines++;
        s.stats.chatsSent++;
        const was = l.waiting;
        l.waiting = false;
        hub.broadcast({ type: "meetWait", on: false });
        const me = runId;
        chain = chain.then(async () => {
          if (me !== runId || !S().live) return;
          const topic = lines.topic(text);
          let who = l.with[0];
          if (/\b(requirement|criteria|ac\b|scope|story|clarif|spec)/i.test(text) && l.with.includes("sneha")) who = "sneha";
          else if (topic === "req" && l.with.includes("sneha")) who = "sneha";
          else if (topic === "bug" && l.with.includes("priya")) who = "priya";
          else if (/\b(priorit|date|launch|ship|investor)/i.test(text) && l.with.includes("arjun")) who = "arjun";
          else if (/\b(build|environment|staging|deploy)/i.test(text) && l.with.includes("sri")) who = "sri";
          else if (l.with.includes("meera") && topic !== "req") who = "meera";
          if (l.id === "kt" && who === "meera") who = "sneha";
          if (l.id === "standup" && !was) who = "vikram";
          const low = text.toLowerCase(), addressed = l.with.find((id) => nameTokens(id).some((t) => new RegExp("\\b" + t + "\\b").test(low)));
          if (addressed) who = addressed;
          if (l.kind === "call" && l.with.length === 1) who = l.with[0];
          if (WORK_RE.test(text)) {
            const asked = l.kind === "call" && l.with.length > 1 && /\b(everyone|all of you|each)\b/i.test(text) ? l.with : [who];
            for (const w of asked) for (const part of workBrief(w)) {
              if (!await speak(me, w, part)) return;
              await sleep(250);
            }
            return;
          }
          const reply = await world.compose(who, text, { kind: "chat", transcript: l.transcript.slice(-8).map((x) => P(x.who) + ": " + x.text).join("\n") });
          await speak(me, who, reply);
        });
      }
      function endMeeting(silent) {
        const s = S(), l = s.live;
        if (!l || l.over) return;
        l.over = true;
        runId++;
        const first = l.with[0], lines_ = l.transcript.filter((x) => x.who !== "akhil").slice(0, 14), mine = l.transcript.filter((x) => x.who === "akhil");
        const body = 'Hi all,\n\nMinutes of "' + l.title + '" (Day ' + l.day + ").\n\nAttendees: Akhil, " + l.with.map(P).join(", ") + "\nAgenda: " + (l.agenda || []).join("; ") + "\n\nKey points:\n" + lines_.map((x) => "- " + P(x.who) + ": " + x.text).join("\n") + "\n\nQuestions/inputs from Akhil:\n" + (mine.map((x) => "- " + x.text).join("\n") || "- (none)") + "\n\nAction items: owners please update TrackBoard.\n\nRegards,\n" + P(first);
        if (l.kind !== "call") world.sendMail({ from: first, subject: "Minutes: " + l.title, body });
        store.save();
        hub.broadcast({ type: "meetEnd" });
        setTimeout(() => {
          if (S().live && S().live.over) {
            S().live = null;
            store.save();
          }
        }, 2e3);
        return true;
      }
      function decide(decision) {
        const s = S(), l = s.live;
        if (!l || l.id !== "gonogo") return false;
        const b = s.finovaBuild, active = require_finova().BUGS.filter((x) => require_finova().isActive(x, b));
        const hi = active.filter((x) => ["Critical", "High"].includes(x.severity)), found = coach().foundSet(s);
        const leaked = hi.filter((x) => !found.has(x.id));
        s.flags.gonogo = { decision, hiOpen: hi.length, leaked: leaked.map((x) => x.id), day: s.clock.day };
        store.save();
        l.decision = false;
        const me = runId;
        const L = [];
        if (decision === "GO") {
          if (leaked.length) L.push(["arjun", "Good. Go it is, thank you QA. Let us ship."], ["meera", "Decision noted: GO. I hope you are sure about quality. Everyone, launch prep starts now."]);
          else L.push(["arjun", "Great, go."], ["meera", "Decision noted: GO. Evidence is on the table, I am fine with it."]);
        } else {
          if (hi.length) L.push(["arjun", "I do not love it, but I hear you. Meera, what do we need to move?"], ["meera", "No-Go is the right call if Critical or High defects are open. Priya, scope a two-day fix."], ["rajesh", "Agreed. No Critical defects may ship."]);
          else L.push(["arjun", "Hmm. Are you sure? The numbers look fine to me, and the date is fixed."], ["meera", "No-Go needs a concrete reason, a named open Critical or High defect with evidence. Do you have one? In the future bring it to the meeting."], ["priya", "From engineering, I am fine to ship."]);
        }
        L.push(["vikram", "Decision recorded. Minutes will follow. Thanks all."]);
        chain = chain.then(async () => {
          for (const [w, t] of L) await speak(me, w, t);
          hub.broadcast({ type: "meetDone" });
        });
        return true;
      }
      var mtg = (id, day, min, mid, dur) => ({ id, day, min, type: "meeting", mid, dur: dur || 30 });
      var EVENTS = [
        { id: "d1-hr-mail", day: 1, min: 9 * 60 + 28, type: "mail", from: "pooja", subject: "Welcome aboard, Akhil! - Day 1 schedule", body: "Hi Akhil,\n\nGlad to have you on board. Your laptop and access credentials (Jira, GitHub, VPN, Postman, BrowserStack) will be ready by 10 AM. IT is installing the Finova-secure image as we speak.\n\nYour schedule today:\n10:00 AM  Daily standup (video on)\n10:30 AM  Intro meeting with Meera Kapoor (QA Lead, your manager)\n11:30 AM  Product walkthrough with Sneha (BA) + product KT\n1:00 PM   Lunch (team treat, poll is in #random)\n2:00 PM   Set up your machine, repo and the build\n4:00 PM   EOD status mail to Meera\n\nPlease complete the checklist in PeopleDesk (sign the asset form, acknowledge policies). Slack handles: @meera.kapoor, @ravi.prasad\n\nWelcome to Finova! \u{1F680}\n- Pooja" },
        { id: "d1-pre", day: 1, min: 9 * 60 + 45, type: "chats", list: [["finova-dev", "vikram", "Morning all. Standup at 10:00 sharp. Akhil, welcome! You are on video. Meera will intro you."], ["finova-dev", "meera", "@akhil.k morning. See you at standup, then 10:30 in my office. Bring questions, lots of them.", 4e3], ["finova-dev", "ravi", "@akhil.k hey. If you get lost today, ping me. Also: coffee is terrible on our floor, bring your own \u2615", 8e3]] },
        mtg("m-standup-1", 1, 10 * 60, "standup", 20),
        { id: "d1-it", day: 1, min: 10 * 60 + 5, type: "mail", from: "it", subject: "Laptop handover - Ticket IT-2231", body: "Hi Akhil,\n\nYour laptop (asset tag FNV-LT-0457) is ready at the IT desk, 3rd floor. Please collect it, check that it boots, and sign the asset form in PeopleDesk (Onboarding tab).\n\nVPN profile and Slack invite will follow by mail.\n\nThanks,\nDev, IT Support" },
        { id: "d1-pooja", day: 1, min: 10 * 60 + 8, type: "chat", ch: "dm:pooja", from: "pooja", text: "Hi Akhil! \u{1F60A} Please sign the asset form and acknowledge the policies in PeopleDesk when you get a minute. Let me know once done!" },
        { id: "d1-intro", day: 1, min: 10 * 60 + 15, type: "fn", fn: (s) => {
          world.postMessage("general", "meera", "Team, please welcome Akhil Kudikala, our new QA engineer. He will own QA for onboarding, dashboard and transfer in Finova. @akhil.k is in #finova-dev and #finova-qa. Be nice \u{1F642}");
          [["ravi", "Welcome Akhil! \u{1F389}"], ["sneha", "Welcome to the team, Akhil. I will see you in the product walkthrough."], ["rahul", "Welcome Akhil! \u{1F44B}"], ["ananya", "Hi Akhil, welcome!"], ["vikram", "Welcome aboard Akhil \u{1F680}"], ["priya", "Welcome."], ["karthik", "Welcome Akhil!! \u{1F604}"], ["pooja", "Welcome Akhil! \u{1F338}"]].forEach((x, i) => setTimeout(() => world.postMessage("general", x[0], x[1]), 3500 + i * 5e3 + Math.random() * 3e3));
        } },
        { id: "d1-email-slack", day: 1, min: 10 * 60 + 20, type: "mail", from: "it", subject: "Your accounts: email, Slack, VPN, Jira", body: "Hi Akhil,\n\nAccess is ready:\n- Email: akhil.kudikala@finova.example (you are using it now)\n- Slack: invite accepted, you are in #general, #finova-dev, #finova-qa, #standup, #releases, #random\n- VPN: profile finova-vpn-hyd (credentials in PeopleDesk > Onboarding)\n- Jira (TrackBoard), GitHub (CodeHub), Postman (ApiPad), BrowserStack: single sign-on\n\nIf anything fails, raise a ticket in PeopleDesk.\n\nThanks,\nDev, IT Support" },
        mtg("m-intro-1", 1, 10 * 60 + 30, "intro", 30),
        mtg("m-kt-1", 1, 11 * 60 + 30, "kt", 45),
        { id: "d1-lunch", day: 1, min: 12 * 60 + 55, type: "fn", fn: (s) => world.postMessage("random", "pooja", "\u{1F35B} Team lunch is on the company today! Vote for where, we leave at 1:00 PM.", { poll: { q: "Lunch today?", options: [{ t: "Biryani place", votes: ["ravi", "rahul", "karthik"] }, { t: "South Indian thali", votes: ["ananya", "sneha"] }, { t: "Pizza", votes: ["mohit"] }, { t: "Salad bar", votes: [] }] } }) },
        { id: "d1-ravi-lunch", day: 1, min: 13 * 60 + 5, type: "chat", ch: "random", from: "ravi", text: "Akhil, biryani. Trust me \u{1F604}" },
        { id: "d1-sri", day: 1, min: 14 * 60, type: "chat", ch: "dm:sri", from: "sri", text: 'Hi Akhil, Sri here (DevOps). For the build: staging is "Finova Web" in your dock and the API is under /finova-api, Swagger at /finova-api/swagger. Seeded accounts are on the WikiPad Environments page. test-finova-01 is not ready yet. Ping me for anything.' },
        { id: "d1-build1", day: 1, min: 14 * 60 + 20, type: "build", n: 1, notes: ["PROJ-101 registration with OTP (first cut)", "PROJ-102 dashboard (first cut)", "PROJ-103 transfer by mobile number", "PROJ-104 UPI collect (API only, pay not ready)"], commits: ["a1b2c3 feat(auth): OTP registration", "d4e5f6 feat(dashboard): account overview", "78a9b0 feat(transfer): transfer by mobile number", "c1d2e3 chore: swagger examples"] },
        { id: "d1-ravi-docs", day: 1, min: 15 * 60, type: "fn", fn: (s) => {
          world.botSay("dm:ravi", "ravi", 'Akhil, sharing the QA process docs. Open WikiPad: "QA Onboarding Guide", "Bug Report Template" and "Test Strategy". Test case template is in Drive. Also the Postman collection is in ApiPad.', 2500);
          world.sendMail({ from: "ravi", subject: "QA process docs + test case template", body: "Hi Akhil,\n\nStart here:\n1. WikiPad > QA Onboarding Guide\n2. WikiPad > Bug Report Template\n3. Drive > Test case template\n4. ApiPad > Collection (seed tokens)\n\nTip: write test cases from the acceptance criteria, then add what the AC does NOT say.\n\n- Ravi" });
        } },
        { id: "d1-eod", day: 1, min: 16 * 60, type: "mail", from: "meera", subject: "Please send your EOD status", body: "Akhil,\n\nPlease send your EOD status mail by 5 PM: Done, In progress, Blockers/risks, Plan for tomorrow. Also put your first test cases for PROJ-101 in TestVault.\n\nRefinement tomorrow at 11:00 and the investor advisory board demo at 3 PM, so I will need you available.\n\nMeera" },
        { id: "d1-wrap", day: 1, min: 18 * 60 + 15, type: "fn", fn: (s) => world.toast("End of Day 1", 'Send your EOD status mail if you have not, then use "Next day" in the clock menu.') },
        { id: "d2-mail", day: 2, min: 9 * 60 + 30, type: "mail", from: "meera", subject: "Day 2: refinement 11:00, investor demo 15:00", body: "Akhil,\n\nToday: standup 10:00, refinement 11:00 (bring your AC questions), investor advisory board demo 15:00 (Arjun may ask QA for a quick confirmation of the flows on staging).\n\nMeera" },
        mtg("m-refine-2", 2, 11 * 60, "refine", 45),
        { id: "d2-arjun", day: 2, min: 14 * 60 + 30, type: "chats", list: [["finova-qa", "arjun", "@akhil.k can you quickly confirm the transfer flow works end to end on staging? Demo at 3. Just yes or no please."]] },
        { id: "d2-react", day: 2, min: 15 * 60 + 20, type: "chat", ch: "finova-dev", from: "arjun", text: "Demo went well. Investors liked the dashboard. Thanks team \u{1F64F}" },
        { id: "d2-eod", day: 2, min: 16 * 60 + 30, type: "chat", ch: "dm:meera", from: "meera", text: "EOD mail please. And have your test cases in TestVault, I will review them tomorrow." },
        { id: "d3-build2", day: 3, min: 11 * 60, type: "build", n: 2, notes: ["Fix: duplicate registration now returns 409", "Fix: password minimum length", "Fix: negative and sub-rupee amounts rejected", "Fix: empty-state text, note length, transactions count"], commits: ["f1a2b3 fix: duplicate mobile -> 409", "c4d5e6 fix: password length", "9a8b7c fix: amount validation", "1d2e3f fix(ui): empty states"] },
        { id: "d3-change", day: 3, min: 15 * 60, type: "chats", list: [["finova-dev", "arjun", 'Team, small change from the business: UPI collect max should be \u20B910,000 per request and a "Request money" button on the dashboard. Sneha will update the story. Should not take long.'], ["finova-dev", "sneha", "Updating PROJ-104 now. Please note this is scope change, not part of the original sprint commitment. Vikram, flagging it.", 5e3], ["finova-dev", "vikram", "Noted. Arjun, if this goes in something else comes out. Let us discuss at standup.", 9e3]] },
        { id: "d3-fatima", day: 3, min: 16 * 60, type: "chat", ch: "finova-dev", from: "fatima", text: "FYI design for the receipt screen is final in Figma. Please no more changes before freeze \u{1F64F}" },
        mtg("m-triage-4", 4, 14 * 60 + 30, "triage", 40),
        { id: "d4-argue", day: 4, min: 10 * 60 + 45, type: "chats", list: [["finova-dev", "mohit", "The dashboard API response format changed again without telling mobile. Whoever did it, please announce changes."], ["finova-dev", "rahul", "It was in the Swagger update on Friday, check it \u{1F605}", 6e3], ["finova-dev", "mohit", "Nobody reads Swagger changes. Use the channel.", 12e3], ["finova-dev", "vikram", "Both of you: API changes get announced in #finova-dev. Starting today.", 18e3]] },
        { id: "d4-late", day: 4, min: 12 * 60, type: "chat", ch: "releases", from: "vikram", text: "Heads up: build 3 was planned for 12:00. Jenkins pipeline is failing on integration tests, Sri is on it. New ETA 5 PM." },
        { id: "d4-build3", day: 4, min: 17 * 60 + 30, type: "build", n: 3, notes: ["Fix: PIN/mobile validation tightened", "Fix: \u20B92,00,000 boundary allowed", "Fix: unregistered recipient handled without debit", "Fix: Indian number grouping", "Fix: HTTP status codes for validation errors", "Fix: unauthenticated balance endpoint", "Fix: passwords masked in logs", "Fix: responsive transfer screen"], commits: ["aa11bb fix(validation)", "cc22dd fix(transfer): no debit on unknown recipient", "ee33ff fix(security): auth on balance", "1234ab fix(logs): mask secrets", "5678cd fix(ui): Indian grouping, responsive"] },
        { id: "d5-out", day: 5, min: 11 * 60, type: "outage", on: true },
        { id: "d5-out-end", day: 5, min: 13 * 60 + 30, type: "outage", on: false },
        { id: "d5-data", day: 5, min: 14 * 60, type: "chat", ch: "dm:ravi", from: "ravi", text: "Akhil, test-finova-01 is still not ready, so staging data is a mess. Someone created hundreds of junk users. If your tests act weird, use the admin page (Finova Web > /admin.html) to reset balances or unlock accounts." },
        { id: "d5-build4", day: 5, min: 16 * 60, type: "build", n: 4, notes: ["Fix: OTP expiry now 5 minutes", "Fix: token expiry 15 minutes", "Fix: account lock after 5 wrong PINs", "Fix: IDOR on transactions endpoint", "Fix: daily limit enforced", "Fix: self-transfer blocked, PIN compared as string"], commits: ["dd44ee fix(auth): token exp", "ff55aa fix(security): IDOR check", "bb66cc fix(limits): daily cap"] },
        { id: "d6-escal", day: 6, min: 11 * 60, type: "mail", from: "arjun", fromName: "Sandeep Verma (Partner Bank)", external: true, subject: "Escalation: pilot feedback - Finova", body: "Dear Finova team,\n\nDuring our pilot our operations staff reported that (1) the dashboard feels slow for customers with long histories and (2) our security team asks you to confirm session tokens are short-lived and that sensitive data is not written to logs.\n\nPlease respond with your assessment by tomorrow.\n\nRegards,\nSandeep Verma\nHead of Operations, Partner Bank\n(forwarded by Arjun Mehta)" },
        { id: "d6-meera", day: 6, min: 11 * 60 + 25, type: "chat", ch: "dm:meera", from: "meera", text: "Akhil, saw the partner bank escalation Arjun forwarded. I need QA's view by tomorrow. Please verify the two things they mention on the current build. If you find issues, raise bugs with evidence." },
        { id: "d6-design", day: 6, min: 15 * 60, type: "chats", list: [["finova-dev", "arjun", 'Fatima, can we change the "Send" button text to "Pay now" on the transfer screen? Marketing wants it.'], ["finova-dev", "fatima", "This is the third design change this week. I can do it, but it needs one day, and QA has to recheck all screens.", 7e3], ["finova-dev", "ananya", "And I need to update the tests and labels. Not today please.", 14e3]] },
        { id: "d7-build5", day: 7, min: 11 * 60, type: "build", n: 5, notes: ["UPI pay endpoint enabled (sandbox)", "OTP: only latest code accepted", "Perf work on dashboard query (in progress)", "Note sanitiser refactor", "Refactor: caching of dashboard balance"], commits: ["abc123 feat(upi): pay endpoint", "def456 refactor(note): sanitiser", "789abc perf: dashboard cache"] },
        { id: "d7-leave", day: 7, min: 9 * 60 + 40, type: "chat", ch: "finova-dev", from: "karthik", text: "FYI I am on leave today. Handover is on my tickets. Priya will cover UPI questions." },
        mtg("m-checkin-7", 7, 15 * 60, "checkin", 30),
        { id: "d8-prod", day: 8, min: 10 * 60 + 30, type: "chats", list: [["finova-dev", "priya", "Incident from the internal pilot: a user says money was deducted but the receiver never got it. Ops is asking."], ["finova-dev", "meera", "@akhil.k drop what you are doing. Check on staging whether a transfer can leave the sender debited without a credit. Evidence in 30 minutes. If it reproduces, raise a bug right now.", 6e3], ["finova-dev", "vikram", "Customer impact incident, everyone please prioritise.", 11e3]] },
        { id: "d8-req", day: 8, min: 14 * 60, type: "chats", list: [["finova-qa", "sneha", "Heads up, I missed a requirement in PROJ-103: the receipt must show a reference number and the IST time. Adding it to the AC now. Akhil, please update your test cases."], ["finova-qa", "ravi", "This is why we re-read the AC every sprint \u{1F605}", 6e3]] },
        mtg("m-triage-9", 9, 14 * 60 + 30, "triage", 40),
        { id: "d9-build6", day: 9, min: 11 * 60 + 30, type: "build", n: 6, notes: ["Release candidate RC1", "Fix: rate limiting on OTP verification", "Fix: idempotent transfers (double submit)", "Fix: note special characters", "Fix: IST time on receipts", "Perf: dashboard query optimised", "Perf: account for 100+ transactions"], commits: ["rc1a1a fix(otp): rate limit", "rc2b2b fix(transfer): idempotency", "rc3c3c perf(dashboard)", "rc4d4d fix(receipt): IST"] },
        { id: "d9-reg", day: 9, min: 13 * 60, type: "chat", ch: "dm:meera", from: "meera", text: "Build 6 is the release candidate. Full regression of 101 to 103 is on you and Ravi. Share your plan and results by Day 12. Go/no-go is Day 13." },
        { id: "d10-rc", day: 10, min: 10 * 60 + 30, type: "chat", ch: "finova-qa", from: "ravi", text: "Akhil, I split the regression: I take login and dashboard, you take registration and transfer. Post results in #finova-qa when done." },
        mtg("m-retro-11", 11, 15 * 60, "retro", 30),
        mtg("m-review-11", 11, 11 * 60, "review", 30),
        { id: "d12-prep", day: 12, min: 10 * 60, type: "mail", from: "meera", subject: "Go/No-Go tomorrow - prepare your QA status", body: "Akhil,\n\nFor tomorrow's go/no-go please prepare and bring: (1) open Critical/High bugs and their risk, (2) verified stories and regression results, (3) your recommendation with reasons. Quality over date, but be factual, Arjun will push on the date.\n\nMeera" },
        mtg("m-gonogo-13", 13, 11 * 60, "gonogo", 45),
        { id: "d14-out", day: 14, min: 9 * 60 + 40, type: "fn", fn: (s) => {
          const g = s.flags.gonogo;
          const B = require_finova().BUGS;
          if (!g) return world.sendMail({ from: "meera", subject: "Release decision missing", body: "Akhil, you did not make a recommendation in the go/no-go meeting. In the real world that would be a serious gap. Next time, always give a clear recommendation.\n\nMeera" });
          const leaked = (g.leaked || []).map((id) => B.find((b) => b.id === id)).filter(Boolean);
          if (g.decision === "GO" && leaked.length) {
            world.sendMail({ from: "arjun", subject: "URGENT: production incidents after launch", body: "Team,\n\nAfter go-live we had customer-facing incidents:\n" + leaked.map((b) => "- " + b.title + " (" + b.severity + ")").join("\n") + "\n\nThese were not caught in QA. Meera, we need a retrospective on how this leaked.\n\nArjun" });
            world.postMessage("finova-dev", "priya", "Production incident. Hotfix in progress. We need to understand how this got through QA.");
          } else if (g.decision === "GO") world.sendMail({ from: "arjun", subject: "Finova 1.0 is live \u{1F389}", body: "Team,\n\nFinova 1.0 launched with no Critical/High production incidents so far. Thank you all, especially QA. Cake on Friday.\n\nArjun" });
          else if (g.hiOpen) world.sendMail({ from: "arjun", subject: "Launch moved by 2 days", body: "Team,\n\nBased on QA's No-Go and the open Critical/High defects we are moving launch by two days. Priya's team will fix and QA will re-verify.\n\nArjun" });
          else world.sendMail({ from: "arjun", subject: "No-Go was not necessary?", body: "Meera, Akhil,\n\nThe launch was delayed on QA's No-Go, but I could not see a clear Critical/High defect behind it. Please make sure recommendations are backed by evidence.\n\nArjun" });
          world.toast("Simulation milestone", "Release 1.0 outcome is in your inbox. Use the Coach panel for /feedback and /progress.");
        } }
      ];
      for (let d = 2; d <= 14; d++) EVENTS.push(mtg("m-standup-" + d, d, 10 * 60, "standup", 20));
      for (let d = 3; d <= 14; d++) EVENTS.push({ id: "eodn-" + d, day: d, min: 16 * 60 + 40, type: "fn", fn: (s) => {
        if (!s.flags["eod" + s.clock.day]) world.botSay("dm:meera", "meera", "Akhil, EOD status mail please. It is how I know what you did today.", 3e3);
      } });
      function fire(e, s) {
        if (e.type === "mail") {
          const m = world.sendMail({ from: e.from, fromName: e.fromName, subject: e.subject, body: e.body, external: e.external });
          world.toast("New mail", (e.fromName || P(e.from)) + ": " + e.subject, { app: "mail" });
          return m;
        }
        if (e.type === "chat") {
          world.botSay(e.ch, e.from, e.text, 1200);
          if (e.ch.startsWith("dm:")) world.toast("Message from " + P(e.from), e.text.slice(0, 80), { app: "chat", ch: e.ch });
          return;
        }
        if (e.type === "chats") {
          e.list.forEach((l) => world.botSay(l[0], l[1], l[2], l[3] != null ? l[3] : 1500));
          return;
        }
        if (e.type === "fn") return e.fn(s);
        if (e.type === "meeting") {
          s.invites = s.invites || {};
          s.invites[e.id] = 1;
          world.toast("Meeting starting: " + buildTitle(e.mid), "Open Calendar and click Join (or use the Meet app).", { app: "calendar" });
          return;
        }
        if (e.type === "build") {
          world.deployBuild(e.n, e.notes, e.commits);
          world.postMessage("releases", "sri", "Build #" + e.n + " is on staging (develop @ " + e.commits[0].split(" ")[0] + ").\nRelease notes:\n" + e.notes.map((n) => "\u2022 " + n).join("\n"));
          world.toast("New build #" + e.n + " on staging", "Run a smoke test first, then retest your fixes.", { app: "ci" });
          return;
        }
        if (e.type === "outage") {
          s.outage = e.on;
          store.save();
          if (e.on) {
            world.postMessage("finova-dev", "sri", "Staging is down, a node in the cluster crashed. I am on it. ETA 1-2 hours.");
            world.toast("Environment down", "Staging returns 503. Check #finova-dev. Use the time to write test cases or a test plan.", { app: "chat" });
          } else {
            world.postMessage("finova-dev", "sri", "Staging is back up. Sorry for the downtime. Data is intact.");
            world.toast("Environment restored", "Staging is back.");
          }
        }
      }
      function buildTitle(mid) {
        return { standup: "Daily Standup", intro: "1:1 with Meera", kt: "Product Walkthrough", refine: "Refinement", triage: "Bug Triage", checkin: "Check-in with Meera", review: "Sprint Review", retro: "Retrospective", gonogo: "Go/No-Go" }[mid] || mid;
      }
      var BANTER = [
        ["finova-dev", "rahul", "Anyone seen the staging DB connection pool warning? Looks harmless but ugly."],
        ["finova-dev", "priya", "It is the pool size, Sri will bump it. Ignore for now."],
        ["random", "mohit", "Whoever keeps taking my charger, I know it is you \u{1F624}"],
        ["random", "ravi", "It was Karthik. Allegedly."],
        ["finova-dev", "ananya", "PR for the empty states is up. Needs a review please, small one."],
        ["finova-dev", "priya", "On it after lunch."],
        ["general", "pooja", "Reminder: please fill your timesheets by Friday \u{1F64F}"],
        ["random", "karthik", "Anyone up for chai at 4?"],
        ["random", "vikram", "Yes, but I am buying only for people who closed their tickets \u{1F604}"],
        ["finova-qa", "ravi", "Reminder: smoke test every new build before deep testing. 10 minutes now saves 2 hours later."],
        ["finova-dev", "rajesh", "Reminder: any change to the API contract needs my review. No silent changes please."],
        ["finova-dev", "sri", "FYI: nightly build runs at 2 AM. Anything merged after 6 PM goes into the next one."]
      ];
      var lastBanter = 0;
      var bIdx = 0;
      function banter(s) {
        const c = s.clock;
        if (!c.running || c.minute < 10 * 60 || c.minute > 17 * 60 + 30) return;
        if (Date.now() - lastBanter < 1e5 + Math.random() * 6e4) return;
        lastBanter = Date.now();
        const pair = [BANTER[bIdx % BANTER.length], BANTER[(bIdx + 1) % BANTER.length]];
        bIdx += pair[1] && pair[1][0] === pair[0][0] ? 2 : 1;
        world.botSay(pair[0][0], pair[0][1], pair[0][2], 1500);
        if (pair[1] && pair[1][0] === pair[0][0] && pair[1][1] !== pair[0][1]) world.botSay(pair[1][0], pair[1][1], pair[1][2], 9e3);
      }
      function calendar(s) {
        return EVENTS.filter((e) => e.type === "meeting").map((e) => ({
          id: e.id,
          mid: e.mid,
          title: buildTitle(e.mid),
          day: e.day,
          min: e.min,
          dur: e.dur,
          with: (WITH[e.mid] || []).slice(0, 6),
          invited: !!(s.invites && s.invites[e.id]),
          attended: !!s.flags["att_" + e.mid + "_" + e.day],
          rsvp: s.rsvp[e.id] || null,
          status: s.flags["att_" + e.mid + "_" + e.day] ? "attended" : e.day < s.clock.day || e.day === s.clock.day && e.min + e.dur < s.clock.minute ? "missed" : s.invites && s.invites[e.id] ? "live" : "upcoming"
        }));
      }
      function startCall(ids) {
        ids = (Array.isArray(ids) ? ids : [ids]).filter((id) => people.byId(id) && id !== "akhil").slice(0, 4);
        if (!ids.length) return { error: "Pick someone to call." };
        const s = S(), off = ids.filter((id) => world.statusOf(id) === "offline");
        if (off.length === ids.length) return { error: P(off[0]) + " is offline right now. Working hours on the simulated clock are 9:20 AM to 6:30 PM." };
        if (s.live && !s.live.over && s.live.kind !== "call") return { error: "You are in a meeting. Leave it first, then call." };
        return { live: startMeeting("call", { with: ids.filter((id) => !off.includes(id)) }) };
      }
      module.exports = { startCall, workBrief, EVENTS, fire, banter, clarify, factsFor, mailSpecial, reviewTests, startMeeting, userSay, endMeeting, decide, snapshot, calendar, buildTitle };
    }
  });

  // ../finova-workplace/server/world.js
  var require_world = __commonJS({
    "../finova-workplace/server/world.js"(exports, module) {
      var store = require_store();
      var hub = require_hub();
      var ai = require_ai();
      var lines = require_lines();
      var people = require_people();
      var S = () => store.get();
      var rand = (a, b) => a + Math.random() * (b - a);
      function fmtMin(m) {
        m = Math.floor(m);
        const h = Math.floor(m / 60), mm = m % 60;
        return (h + 11) % 12 + 1 + ":" + String(mm).padStart(2, "0") + " " + (h >= 12 ? "PM" : "AM");
      }
      function dateOfDay(day) {
        const d = new Date(Date.UTC(2026, 10, 19));
        let n = day - 1;
        while (n > 0) {
          d.setUTCDate(d.getUTCDate() + 1);
          const w = d.getUTCDay();
          if (w !== 0 && w !== 6) n--;
        }
        return d;
      }
      var dayLabel = (day) => dateOfDay(day).toUTCString().slice(0, 16);
      var simNow = () => ({ day: S().clock.day, minute: Math.floor(S().clock.minute) });
      var parseHM = (s) => {
        const [h, m] = s.split(":").map(Number);
        return h * 60 + (m || 0);
      };
      function postMessage(ch, from, text, opts) {
        opts = opts || {};
        const s = S();
        const msg = { id: s.nextMsg++, ch, from, text, ts: Date.now(), sim: simNow(), parent: opts.parent || null, reactions: {}, attach: opts.attach || null, poll: opts.poll || null };
        s.messages.push(msg);
        if (from === "akhil") s.stats.chatsSent++;
        store.save();
        hub.broadcast({ type: "msg", msg });
        return msg;
      }
      function typing(ch, who) {
        hub.broadcast({ type: "typing", ch, who });
      }
      function botSay(ch, from, text, delay, opts) {
        const d = delay == null ? 900 + text.length * 28 + rand(0, 1500) : delay;
        typing(ch, from);
        return new Promise((res) => setTimeout(() => res(postMessage(ch, from, text, opts)), d));
      }
      function react(msgId, emoji, who) {
        const m = S().messages.find((x) => x.id === msgId);
        if (!m) return;
        const a = m.reactions[emoji] = m.reactions[emoji] || [];
        const i = a.indexOf(who);
        if (i >= 0) a.splice(i, 1);
        else a.push(who);
        if (!a.length) delete m.reactions[emoji];
        store.save();
        hub.broadcast({ type: "reaction", id: msgId, reactions: m.reactions });
      }
      function toast(title, text, action) {
        hub.broadcast({ type: "toast", title, text, action: action || null });
      }
      function sendMail(o) {
        const s = S();
        const mail = {
          id: s.nextMail++,
          from: o.from,
          fromName: o.fromName || null,
          to: o.to || ["akhil"],
          cc: o.cc || [],
          subject: o.subject,
          body: o.body,
          attach: o.attach || [],
          sim: simNow(),
          ts: Date.now(),
          read: o.from === "akhil",
          folder: o.from === "akhil" ? "sent" : "inbox",
          external: !!o.external
        };
        s.mails.push(mail);
        if (o.from === "akhil") s.stats.mailsSent++;
        store.save();
        hub.broadcast({ type: "mail", mail });
        return mail;
      }
      function statusOf(id) {
        const s = S(), m = s.clock.minute;
        if (id === "akhil") return "active";
        if (m < 9 * 60 + 20 || m >= 18 * 60 + 30) return "offline";
        if (s.live && s.live.with && s.live.with.includes(id) && !s.live.over) return "meeting";
        if (m >= 13 * 60 && m < 14 * 60) return "away";
        return "active";
      }
      function presenceMap() {
        const o = {};
        people.PEOPLE.forEach((p) => o[p.id] = statusOf(p.id));
        return o;
      }
      function systemPrompt(botId, kind) {
        const p = people.byId(botId), s = S(), jira = require_jira(), sc = require_script();
        const facts = sc.factsFor(botId);
        return `You are ${p.name}, ${p.role} at Finova Technologies, a fintech company building the digital banking app "Finova" (Release 1.0 launches 15 Dec 2026). You are role-playing a real colleague of Akhil Kudikala, a QA engineer who joined recently (about 3 years of experience).
Personality: ${p.persona}
You know: ${p.knows}
Right now it is Day ${s.clock.day} (${dayLabel(s.clock.day)}), ${fmtMin(s.clock.minute)}. Staging runs build #${s.finovaBuild}. Akhil has ${jira.openBugCount(s)} open bug(s) in TrackBoard.
${facts ? "Facts you are sure about (answer from these when asked):\n" + facts + "\n" : ""}Rules:
- Stay in character as a human colleague. Never say you are an AI or that this is a simulation.
- ${kind === "mail" ? "This is an email reply: 3-6 sentences, a greeting and a sign-off with your first name." : "This is a chat message: 1-3 short sentences, informal Indian-office English, at most one emoji, no lists or headings."}
- Only answer from what your role would know. If it is outside your role, say who to ask. Be a bit vague or busy if your personality is that way.
- Never reveal or hint at a list of hidden defects. Do not confirm a defect exists unless Akhil describes it with steps. Developers ask for steps, logs, build and environment.
- Never invent ticket numbers, URLs or numbers you were not given.`;
      }
      function transcript(ch, limit) {
        const s = S();
        const msgs = s.messages.filter((m) => m.ch === ch).slice(-(limit || 8));
        return msgs.map((m) => (people.byId(m.from) || { name: m.from }).name + ": " + m.text).join("\n");
      }
      async function compose(botId, text, ctx) {
        ctx = ctx || {};
        const mode = S().settings.botMode;
        const sc = require_script();
        if (mode !== "scripted" && ai.hasKey()) {
          const who = people.byId(botId).name;
          let prompt = (ctx.transcript ? "Recent conversation:\n" + ctx.transcript + "\n\n" : "") + "Akhil: " + text + "\n\nWrite ONLY " + who + "'s reply, nothing else.";
          const out = await ai.ask(systemPrompt(botId, ctx.kind), [{ role: "user", content: prompt }], ctx.kind === "mail" ? 380 : 180);
          if (out) return out.replace(/^[A-Za-z .\"]+:\s*/, "");
        }
        const kb = sc.clarify(text, botId);
        if (kb) return kb;
        return lines.scripted(botId, text);
      }
      function pickResponders(ch, text) {
        const t = text.toLowerCase();
        if (ch.startsWith("dm:")) return [ch.slice(3)];
        const named = people.PEOPLE.filter((p) => !p.me && (t.includes("@" + p.handle) || t.includes("@" + p.id) || t.includes("@" + p.name.split(" ")[0].toLowerCase()) || t.includes("@" + p.name.split(" ")[1 > 0 ? 0 : 0].toLowerCase())));
        if (named.length) return [named[0].id];
        const topic = lines.topic(text);
        const by = {
          "finova-qa": topic === "status" || topic === "review" || topic === "release" ? "meera" : "ravi",
          "finova-dev": topic === "env" || topic === "build" ? "sri" : topic === "req" ? "sneha" : /ui|screen|button|css|layout|format/i.test(text) ? "ananya" : /mobile|android|flutter|ios/i.test(text) ? "mohit" : topic === "bug" ? "rahul" : "priya",
          standup: "vikram",
          releases: "sri",
          general: topic === "greet" ? "vikram" : "pooja",
          random: Math.random() < 0.5 ? "ravi" : "pooja"
        };
        return [by[ch] || "ravi"];
      }
      async function onUserMessage(msg) {
        const s = S();
        if (Math.random() < 0.35 && !msg.ch.startsWith("dm:")) {
          const who = pickResponders(msg.ch, msg.text)[0];
          setTimeout(() => react(msg.id, "\u{1F44D}", who), rand(2e3, 6e3));
        }
        if (msg.ch.startsWith("dm:") && Math.random() < 0.3) setTimeout(() => react(msg.id, "\u{1F44D}", msg.ch.slice(3)), rand(2500, 6e3));
        const ids = pickResponders(msg.ch, msg.text);
        for (const id of ids) {
          const st = statusOf(id);
          if (st === "offline") {
            await botSay(msg.ch, id, "Signed off for the day, will reply first thing tomorrow \u{1F64F}", 1500, { parent: msg.parent });
            s.queue = s.queue || [];
            s.queue.push({ day: s.clock.day + 1, min: 9 * 60 + 40, ch: msg.ch, bot: id, text: msg.text, parent: msg.parent });
            store.save();
            continue;
          }
          const busy = { easy: 0, realistic: 0.08, hard: 0.25 }[s.settings.difficulty] || 0.08;
          let extra = 0;
          if (st === "meeting" || Math.random() < busy) {
            await botSay(msg.ch, id, st === "meeting" ? "In a meeting, will check in 30 mins \u{1F64F}" : "Give me 10 mins, in the middle of something.", 2500, { parent: msg.parent });
            extra = rand(25e3, 5e4);
            await new Promise((r) => setTimeout(r, extra));
          }
          const reply = await compose(id, msg.text, { kind: "chat", transcript: transcript(msg.ch, 8) });
          await botSay(msg.ch, id, reply, null, { parent: msg.parent });
        }
      }
      async function onUserMail(mail) {
        const to = mail.to.concat(mail.cc || []).find((x) => x !== "akhil" && people.byId(x));
        if (!to) return;
        const text = mail.subject + "\n" + mail.body, sc = require_script();
        await new Promise((r) => setTimeout(r, rand(12e3, 3e4)));
        let body = sc.mailSpecial(mail, to, S());
        if (!body) body = await compose(to, text, { kind: "mail" });
        if (body.length < 140 && !/regards|thanks/i.test(body)) body = "Hi Akhil,\n\n" + body + "\n\nThanks,\n" + people.byId(to).name.split(" ")[0];
        sendMail({ from: to, to: ["akhil"], subject: /^re:/i.test(mail.subject) ? mail.subject : "Re: " + mail.subject, body });
        toast("New mail from " + people.byId(to).name, "Re: " + mail.subject, { app: "mail" });
      }
      function deployBuild(n, notes, commits) {
        const s = S();
        s.finovaBuild = n;
        const b = { n, ts: Date.now(), sim: simNow(), status: "SUCCESS", notes: notes || [], commits: commits || [], branch: "develop", sha: Math.random().toString(16).slice(2, 9) };
        s.builds.push(b);
        store.save();
        hub.broadcast({ type: "build", n });
        require_jira().onBuild(s, n);
        return b;
      }
      var lastBroadcast = 0;
      function clockPayload() {
        const c = S().clock;
        return { day: c.day, minute: Math.floor(c.minute), label: dayLabel(c.day), time: fmtMin(c.minute), running: c.running, speed: S().settings.speed, ended: c.minute >= 19 * 60, build: S().finovaBuild, deployed: S().builds.length, outage: !!S().outage };
      }
      function tick() {
        const s = S(), c = s.clock;
        if (!s) return;
        if (c.running && c.minute < 19 * 60) {
          c.minute = Math.min(19 * 60, c.minute + s.settings.speed / 60);
          if (c.minute >= 19 * 60) {
            c.running = false;
            toast("Day complete", "Day " + c.day + ' is over. Use "Next day" in the clock menu to continue.');
          }
        }
        runEvents();
        if (Date.now() - lastBroadcast > 1e3) {
          lastBroadcast = Date.now();
          hub.broadcast({ type: "clock", clock: clockPayload(), presence: Math.floor(c.minute) % 5 === 0 ? presenceMap() : void 0 });
          store.save();
        }
      }
      function runEvents() {
        const s = S(), c = s.clock, sc = require_script();
        for (const e of sc.EVENTS) {
          if (s.fired[e.id]) continue;
          if (e.day < c.day || e.day === c.day && e.min <= Math.floor(c.minute)) {
            s.fired[e.id] = 1;
            try {
              sc.fire(e, s);
            } catch (err) {
              console.error("event", e.id, err.message);
            }
          }
        }
        if (s.queue && s.queue.length) {
          const due = s.queue.filter((q) => q.day < c.day || q.day === c.day && q.min <= c.minute);
          if (due.length) {
            s.queue = s.queue.filter((q) => !due.includes(q));
            due.forEach(async (q) => {
              const r = await compose(q.bot, q.text, { kind: "chat", transcript: transcript(q.ch, 6) });
              botSay(q.ch, q.bot, "Sorry for the delay, saw this now. " + r, 1500, { parent: q.parent });
            });
          }
        }
        sc.banter(s);
      }
      function nextEventMinute() {
        const s = S(), sc = require_script(), c = s.clock;
        const t = sc.EVENTS.filter((e) => !s.fired[e.id] && e.day === c.day && e.min > Math.floor(c.minute)).map((e) => e.min);
        return t.length ? Math.min.apply(null, t) : 19 * 60;
      }
      function nextDay() {
        const c = S().clock;
        c.day += 1;
        c.minute = 9 * 60 + 20;
        c.running = true;
        S().live = null;
        toast("Day " + c.day, dayLabel(c.day));
        store.save();
      }
      module.exports = {
        fmtMin,
        dateOfDay,
        dayLabel,
        simNow,
        parseHM,
        postMessage,
        botSay,
        typing,
        react,
        toast,
        sendMail,
        statusOf,
        presenceMap,
        compose,
        onUserMessage,
        onUserMail,
        deployBuild,
        tick,
        clockPayload,
        nextEventMinute,
        nextDay,
        transcript,
        rand
      };
    }
  });

  // ../finova-workplace/server/wiki.js
  var require_wiki = __commonJS({
    "../finova-workplace/server/wiki.js"(exports, module) {
      module.exports = [
        { id: "overview", title: "Finova - Product Overview", body: `# Finova - Product Overview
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
        { id: "env", title: "Environments & Test Data", body: `# Environments & Test Data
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
        { id: "api", title: "Finova API Quick Reference", body: `# Finova API (v1)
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
        { id: "rules", title: "Business Rules (from BRD)", body: `# Business Rules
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
        { id: "qa-onboarding", title: "QA Onboarding Guide", body: `# QA Onboarding Guide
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
        { id: "bug-template", title: "Bug Report Template", body: `# Bug Report Template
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
        { id: "test-strategy", title: "Test Strategy (Release 1.0)", body: `# Test Strategy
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
        { id: "standards", title: "Coding & Testing Standards", body: `# Standards
- Test case naming: TC-<story>-<number>, e.g. TC-101-01
- One expected result per step, no vague words ("works fine")
- Automation: Playwright for UI, REST-assured/Postman for API. Page Object pattern. No hard sleeps.
- Pull requests need one review. Include what you tested.
- Never put real data or credentials in test scripts.` },
        { id: "remote", title: "Remote Work Playbook (how to show your work)", body: `# Remote Work Playbook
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
    }
  });

  // ../finova-workplace/server/server.js
  var require_server = __commonJS({
    "../finova-workplace/server/server.js"() {
      var express2 = require_express();
      var path = require_path();
      var fs2 = require_fs();
      var store = require_store();
      store.load();
      var S = () => store.get();
      S().live = null;
      var hub = require_hub();
      var people = require_people();
      var world = require_world();
      var fin = require_finova();
      var jira = require_jira();
      var coach = require_coach();
      var script = require_script();
      var ai = require_ai();
      var wiki = require_wiki();
      fin.init();
      var app = express2();
      app.use(express2.json({ limit: "12mb" }));
      var PUB = path.join("/app/server", "..", "public");
      var UP = path.join(store.DIR, "uploads");
      fs2.mkdirSync(UP, { recursive: true });
      app.use("/uploads", express2.static(UP));
      app.use("/finova-api", fin.router);
      app.use("/finova", express2.static(path.join(PUB, "finova")));
      app.use(express2.static(PUB));
      var api = express2.Router();
      app.use("/api", api);
      var ok = (res, o) => res.json(Object.assign({ ok: true }, o || {}));
      var bad = (res, m, c) => res.status(c || 400).json({ ok: false, error: m });
      api.get("/boot", (req, res) => {
        const s = S();
        res.json({
          me: people.PEOPLE[0],
          users: people.PEOPLE,
          channels: people.CHANNELS,
          settings: s.settings,
          clock: world.clockPayload(),
          presence: world.presenceMap(),
          onboarding: s.onboarding,
          assetSigned: s.assetSigned,
          policyAck: s.policyAck,
          build: s.finovaBuild,
          deployed: s.builds.length,
          ai: { hasKey: ai.hasKey() },
          outage: s.outage,
          live: script.snapshot()
        });
      });
      api.post("/settings", (req, res) => {
        const s = S(), b = req.body || {};
        ["botMode", "speed", "sound", "difficulty"].forEach((k) => {
          if (b[k] != null) s.settings[k] = b[k];
        });
        store.save();
        ok(res, { settings: s.settings });
      });
      api.post("/clock", (req, res) => {
        const s = S(), c = s.clock, a = (req.body || {}).action;
        if (a === "pause") c.running = false;
        else if (a === "play") c.running = c.minute < 19 * 60;
        else if (a === "next") {
          c.minute = Math.max(c.minute, world.nextEventMinute());
          c.running = c.minute < 19 * 60;
        } else if (a === "nextday") world.nextDay();
        else if (a === "speed") s.settings.speed = Number(req.body.value) || 10;
        store.save();
        hub.broadcast({ type: "clock", clock: world.clockPayload(), presence: world.presenceMap() });
        ok(res, { clock: world.clockPayload() });
      });
      api.post("/reset", (req, res) => {
        store.reset();
        fin.resetDb();
        S().live = null;
        hub.broadcast({ type: "reset" });
        ok(res);
      });
      api.get("/messages", (req, res) => {
        const ch = req.query.ch;
        res.json({ messages: S().messages.filter((m) => m.ch === ch) });
      });
      api.get("/channels/summary", (req, res) => {
        const s = S(), out = {};
        [...people.CHANNELS.map((c) => c.id), ...people.PEOPLE.filter((p) => !p.me).map((p) => "dm:" + p.id)].forEach((ch) => {
          const ms = s.messages.filter((m) => m.ch === ch);
          out[ch] = { count: ms.length, last: ms[ms.length - 1] || null };
        });
        res.json(out);
      });
      api.post("/messages", (req, res) => {
        const { ch, text, parent, attach } = req.body || {};
        if (!ch || !String(text || "").trim()) return bad(res, "empty");
        const msg = world.postMessage(ch, "akhil", String(text).slice(0, 4e3), { parent, attach });
        if (ch === "standup") {
          S().flags["standup" + S().clock.day] = 1;
          setTimeout(() => world.react(msg.id, "\u{1F44D}", "vikram"), 2500);
          if (/yesterday|today|block/i.test(text)) world.botSay("standup", "vikram", "Thanks Akhil, noted.", 3e3);
        } else if (["general", "random", "releases"].includes(ch) && !/@/.test(text) && Math.random() < 0.5) setTimeout(() => world.react(msg.id, "\u{1F44D}", "ravi"), 3e3);
        else world.onUserMessage(msg).catch((e) => console.error("bot", e.message));
        ok(res, { msg });
      });
      api.post("/react", (req, res) => {
        world.react(Number(req.body.id), req.body.emoji, "akhil");
        ok(res);
      });
      api.post("/poll", (req, res) => {
        const m = S().messages.find((x) => x.id === Number(req.body.id));
        if (!m || !m.poll) return bad(res, "no poll");
        m.poll.options.forEach((o2) => {
          o2.votes = o2.votes.filter((v) => v !== "akhil");
        });
        const o = m.poll.options[Number(req.body.option)];
        if (o) o.votes.push("akhil");
        store.save();
        hub.broadcast({ type: "poll", id: m.id, poll: m.poll });
        ok(res);
      });
      api.post("/upload", (req, res) => {
        const { name, data } = req.body || {};
        const m = /^data:([\w/+.-]+);base64,(.+)$/.exec(data || "");
        if (!m) return bad(res, "bad file");
        ok(res, { url: data, name: name || "file", type: m[1] });
      });
      api.get("/mails", (req, res) => res.json({ mails: S().mails.slice().reverse() }));
      api.post("/mails", (req, res) => {
        const b = req.body || {}, to = (b.to || []).filter(Boolean);
        if (!to.length || !String(b.subject || "").trim()) return bad(res, "Add a recipient and a subject");
        const mail = world.sendMail({ from: "akhil", to, cc: b.cc || [], subject: b.subject, body: b.body || "", attach: b.attach || [] });
        world.onUserMail(mail).catch((e) => console.error("mail", e.message));
        ok(res, { mail });
      });
      api.post("/mails/:id/read", (req, res) => {
        const m = S().mails.find((x) => x.id === Number(req.params.id));
        if (m) {
          m.read = true;
          store.save();
        }
        ok(res);
      });
      api.get("/issues", (req, res) => res.json({ issues: S().issues, build: S().finovaBuild }));
      api.get("/issues/:id", (req, res) => {
        const i = S().issues.find((x) => x.id === req.params.id);
        i ? res.json({ issue: i }) : bad(res, "not found", 404);
      });
      api.post("/issues", (req, res) => {
        const s = S(), b = req.body || {};
        if (!String(b.title || "").trim()) return bad(res, "Title is required");
        if (b.type === "bug" || !b.type) return ok(res, { issue: jira.createBug(s, b) });
        const id = "PROJ-" + s.nextIssue++;
        const issue = { id, type: b.type, title: b.title, description: b.description || "", priority: b.priority || "P2", points: b.points || null, assignee: b.assignee || "akhil", reporter: "akhil", status: "To Do", labels: [], ac: [], comments: [], history: [{ at: world.simNow(), by: "akhil", change: "created" }], createdSim: world.simNow() };
        s.issues.push(issue);
        store.save();
        hub.broadcast({ type: "issue", id });
        ok(res, { issue });
      });
      api.patch("/issues/:id", (req, res) => {
        const s = S(), i = s.issues.find((x) => x.id === req.params.id);
        if (!i) return bad(res, "not found", 404);
        const b = req.body || {};
        const editable = ["title", "description", "steps", "expected", "actual", "env", "severity", "priority", "assignee", "labels", "attachments", "story"];
        let edited = false;
        editable.forEach((k) => {
          if (b[k] !== void 0 && JSON.stringify(b[k]) !== JSON.stringify(i[k])) {
            i[k] = b[k];
            if (!["assignee", "labels", "priority"].includes(k)) edited = true;
          }
        });
        if (b.status && b.status !== i.status) {
          const was = i.status;
          jira.setStatus(s, i, b.status, b.status === "Done" && i.type === "bug" && was === "In QA" ? "Fixed" : null, "akhil");
          if (i.type === "bug") jira.onStatusChange(s, i, b.status, was);
        } else if (edited && i.type === "bug" && i.reporter === "akhil" && ["Needs Info", "Cannot Reproduce"].includes(i.resolution)) {
          i.attempts = Math.min(i.attempts || 0, 1);
          jira.evaluate(s, i);
        }
        store.save();
        hub.broadcast({ type: "issue", id: i.id });
        ok(res, { issue: i });
      });
      api.post("/issues/:id/comment", (req, res) => {
        const s = S(), i = s.issues.find((x) => x.id === req.params.id);
        if (!i || !String((req.body || {}).text || "").trim()) return bad(res, "bad");
        jira.onUserComment(s, i, req.body.text);
        ok(res, { issue: i });
      });
      api.get("/tests", (req, res) => res.json({ tests: S().tests }));
      api.post("/tests", (req, res) => {
        const s = S(), b = req.body || {};
        if (!String(b.title || "").trim()) return bad(res, "Title required");
        const code = "TC-" + String(b.story || "GEN").replace("PROJ-", "") + "-" + String(s.tests.filter((t2) => t2.story === b.story).length + 1).padStart(2, "0");
        const t = { id: s.nextTest++, code, story: b.story || "PROJ-101", title: b.title, steps: b.steps || "", expected: b.expected || "", priority: b.priority || "P1", type: b.type || "Functional", result: null, bug: null, runBuild: null, history: [] };
        s.tests.push(t);
        store.save();
        ok(res, { test: t });
      });
      api.patch("/tests/:id", (req, res) => {
        const s = S(), t = s.tests.find((x) => x.id === Number(req.params.id));
        if (!t) return bad(res, "not found", 404);
        ["title", "steps", "expected", "priority", "type", "story", "bug"].forEach((k) => {
          if (req.body[k] !== void 0) t[k] = req.body[k];
        });
        if (req.body.result !== void 0) {
          t.result = req.body.result || null;
          t.runBuild = s.finovaBuild;
          t.history.push({ build: s.finovaBuild, result: t.result, day: s.clock.day });
        }
        store.save();
        ok(res, { test: t });
      });
      api.delete("/tests/:id", (req, res) => {
        const s = S();
        s.tests = s.tests.filter((t) => t.id !== Number(req.params.id));
        store.save();
        ok(res);
      });
      api.post("/tests/review", (req, res) => {
        const s = S(), story = (req.body || {}).story || "PROJ-101", text = script.reviewTests(s, story);
        world.toast("Review requested", "Meera will review " + story + " shortly.");
        setTimeout(() => {
          world.botSay("dm:meera", "meera", text, 1500);
          world.toast("Review from Meera", story + " test case review is in your DM.", { app: "chat", ch: "dm:meera" });
        }, 9e3 + Math.random() * 6e3);
        ok(res);
      });
      api.get("/builds", (req, res) => {
        const s = S(), nxt = script.EVENTS.filter((e) => e.type === "build" && !s.fired[e.id]).sort((a, b) => a.day - b.day || a.min - b.min)[0];
        res.json({ builds: s.builds.slice().reverse(), current: s.finovaBuild, next: nxt ? { n: nxt.n, day: nxt.day, time: world.fmtMin(nxt.min) } : null });
      });
      api.post("/builds/ask", (req, res) => {
        const s = S(), nxt = script.EVENTS.filter((e) => e.type === "build" && !s.fired[e.id]).sort((a, b) => a.day - b.day || a.min - b.min)[0];
        const t = nxt ? "Next build is #" + nxt.n + ", planned for Day " + nxt.day + " around " + world.fmtMin(nxt.min) + ". I will announce it in #releases." : "No more builds planned right now. Everything on develop is already deployed.";
        world.botSay("dm:sri", "sri", t, 1800);
        ok(res);
      });
      function reviewPr(pr) {
        pr.status = "Open";
        store.save();
        setTimeout(() => {
          const c = pr.code, notes = [];
          if (/(sleep\(|waitForTimeout|Thread\.sleep|time\.sleep)/i.test(c)) notes.push("Hard sleeps found. Use explicit waits / auto-waiting locators, sleeps make suites flaky.");
          if (/(xpath|\/\/div\[|nth-child|:nth)/i.test(c)) notes.push("Fragile locators (long XPath/nth-child). Prefer role, label or data-testid.");
          if (!/(expect|assert|should)/i.test(c)) notes.push("I see no assertions. A test without an assertion only proves the page loaded.");
          if (/(password|Test@1234|pin)/i.test(c) && /['"]\w*(Test@1234|1234)['"]/.test(c) && !/(process\.env|config|env\.)/i.test(c)) notes.push("Credentials are hard-coded. Move them to config or environment variables.");
          if (!/(describe|test\(|it\(|def test_|@Test)/i.test(c)) notes.push("I do not see a test structure (describe/test/it). Please organise the code into named tests.");
          if (!/(page|Page|class )/.test(c) && c.split("\n").length > 25) notes.push("Long script with no Page Object. Extract page classes so selectors live in one place.");
          if (!/(register|login|transfer|dashboard|otp|balance)/i.test(c)) notes.push("This does not seem to target a Finova flow. Which story does it cover?");
          const approve = notes.length === 0;
          pr.reviews.push({ by: "ravi", verdict: approve ? "Approved" : "Changes requested", comments: approve ? ["Clean and readable. Assertions are meaningful. Approved, merge it. \u{1F44D}"] : notes, sim: world.simNow() });
          pr.status = approve ? "Approved" : "Changes requested";
          store.save();
          hub.broadcast({ type: "pr", id: pr.id });
          world.toast("PR #" + pr.id + " reviewed by Ravi", pr.status, { app: "code", pr: pr.id });
        }, 12e3 + Math.random() * 8e3);
      }
      api.get("/prs", (req, res) => res.json({ prs: S().prs }));
      api.post("/prs", (req, res) => {
        const s = S(), b = req.body || {};
        if (!String(b.title || "").trim() || !String(b.code || "").trim()) return bad(res, "Title and code are required");
        const pr = { id: s.nextPr++, title: b.title, description: b.description || "", branch: b.branch || "qa/automation-" + s.nextPr, code: b.code, author: "akhil", status: "Open", reviews: [], createdSim: world.simNow() };
        s.prs.push(pr);
        store.save();
        reviewPr(pr);
        ok(res, { pr });
      });
      api.post("/prs/:id/update", (req, res) => {
        const pr = S().prs.find((p) => p.id === Number(req.params.id));
        if (!pr) return bad(res, "not found", 404);
        pr.code = req.body.code || pr.code;
        reviewPr(pr);
        ok(res);
      });
      api.post("/prs/:id/merge", (req, res) => {
        const pr = S().prs.find((p) => p.id === Number(req.params.id));
        if (!pr) return bad(res, "not found", 404);
        if (pr.status !== "Approved") return bad(res, "Needs an approving review first");
        pr.status = "Merged";
        store.save();
        ok(res);
      });
      api.get("/calendar", (req, res) => res.json({ events: script.calendar(S()), clock: world.clockPayload() }));
      api.post("/rsvp", (req, res) => {
        S().rsvp[req.body.id] = req.body.status;
        store.save();
        ok(res);
      });
      api.get("/meeting", (req, res) => res.json({ live: script.snapshot() }));
      api.post("/meeting/start", (req, res) => {
        const e = script.EVENTS.find((x) => x.id === req.body.eventId);
        const mid = e ? e.mid : req.body.mid;
        if (!mid) return bad(res, "unknown meeting");
        ok(res, { live: script.startMeeting(mid) });
      });
      api.post("/call/start", (req, res) => {
        const r = script.startCall((req.body || {}).with || (req.body || {}).id);
        if (r.error) return bad(res, r.error);
        ok(res, { live: r.live });
      });
      api.post("/meeting/say", (req, res) => {
        script.userSay(String(req.body.text || "").slice(0, 1500));
        ok(res);
      });
      api.post("/meeting/end", (req, res) => {
        script.endMeeting();
        ok(res);
      });
      api.post("/meeting/decide", (req, res) => ok(res, { done: script.decide(req.body.decision === "GO" ? "GO" : "NO-GO") }));
      api.get("/tickets", (req, res) => res.json({ tickets: S().tickets }));
      api.post("/tickets", (req, res) => {
        const s = S(), b = req.body || {};
        if (!String(b.title || "").trim()) return bad(res, "Title required");
        const t = { id: "IT-" + (2232 + s.tickets.length), title: b.title, detail: b.detail || "", status: "Open", sim: world.simNow(), replies: [] };
        s.tickets.push(t);
        store.save();
        setTimeout(() => {
          t.replies.push({ by: "it", text: /vpn/i.test(b.title + b.detail) ? "Please reinstall the VPN profile finova-vpn-hyd from the portal and retry. If it still fails, send me the error screenshot." : "Thanks, I have picked this up. Please share your asset tag if it is a hardware issue." });
          t.status = "In progress";
          store.save();
          hub.broadcast({ type: "ticket" });
          world.toast("IT ticket " + t.id, "IT Support replied.", { app: "people" });
        }, 15e3);
        ok(res, { ticket: t });
      });
      api.post("/onboarding/:id", (req, res) => {
        const s = S(), it = s.onboarding.find((x) => x.id === req.params.id);
        if (!it) return bad(res, "not found", 404);
        it.done = !it.done;
        if (it.id === "laptop" && it.done) {
          s.assetSigned = true;
          setTimeout(() => world.botSay("dm:pooja", "pooja", "Got it, thanks Akhil! Asset form is on file \u2705", 1200), 2e3);
        }
        if (it.id === "policy" && it.done) s.policyAck = true;
        if (s.onboarding.every((x) => x.done) && !s.flags.onbDone) {
          s.flags.onbDone = 1;
          world.botSay("dm:pooja", "pooja", "Onboarding checklist complete! \u{1F389} Welcome officially to Finova.", 2500);
        }
        store.save();
        ok(res, { onboarding: s.onboarding });
      });
      api.get("/notes", (req, res) => res.json({ notes: S().notes, todos: S().todos }));
      api.put("/notes", (req, res) => {
        const s = S();
        if (req.body.notes !== void 0) s.notes = String(req.body.notes).slice(0, 6e4);
        if (Array.isArray(req.body.todos)) s.todos = req.body.todos.slice(0, 200);
        store.save();
        ok(res);
      });
      api.get("/wiki", (req, res) => res.json({ pages: wiki }));
      api.get("/drive", (req, res) => res.json({ files: [
        { id: "tc-template", name: "Test case template.md", kind: "Template", body: "# Test case template\nID: TC-<story>-<nn>\nTitle: <verb + condition>\nStory: PROJ-xxx\nPriority: P0/P1/P2\nType: Functional | Negative | Boundary | Security | Usability | Performance\nPreconditions:\nSteps:\n1. ...\n2. ...\nExpected result: <one verifiable outcome>\nTest data:\n" },
        { id: "tp-template", name: "Test plan template.md", kind: "Template", body: "# Test plan - <release>\n1. Scope (in / out)\n2. Test approach (smoke, functional, regression, API, security, performance, compatibility)\n3. Environments and test data\n4. Entry / exit criteria\n5. Risks and mitigations\n6. Schedule and responsibilities\n7. Defect management (severity, triage)\n8. Reporting\n" },
        { id: "eod", name: "EOD status template.md", kind: "Template", body: "Subject: EOD Status - <date>\n\nDone:\n- ...\nIn progress:\n- ...\nBlockers / risks:\n- ...\nPlan for tomorrow:\n- ...\n" },
        { id: "regr", name: "Regression checklist.md", kind: "Checklist", body: "# Regression checklist (per build)\n[ ] Register with a new mobile (valid + invalid)\n[ ] OTP expiry, wrong OTP, resend\n[ ] Login, session expiry, logout\n[ ] Dashboard values and formats\n[ ] Transfer: min, max, over max, daily cap\n[ ] Wrong PIN and lock\n[ ] Receipt content\n[ ] Previously fixed bugs (retest list)\n" },
        { id: "figma", name: "Finova designs (Figma export)", kind: "Design", body: "Login - Register - OTP - Dashboard - Transfer - Receipt. Colours: primary #0f766e, error #b91c1c. Currency: \u20B9 with Indian grouping. Min tap target 44px." }
      ] }));
      api.get("/logs", (req, res) => res.json({ logs: fin.logs() }));
      api.post("/sql", (req, res) => res.json(fin.query((req.body || {}).sql || "")));
      api.get("/ai", (req, res) => res.json(ai.cost()));
      api.get("/coach/progress", (req, res) => res.json({ progress: coach.progress(S()) }));
      api.post("/coach/feedback", async (req, res) => res.json({ text: await coach.feedback(S()) }));
      api.post("/coach/hint", (req, res) => {
        const t = coach.hint(S());
        store.save();
        res.json({ text: t });
      });
      api.get("/coach/interview", (req, res) => {
        const q = coach.interviewQuestions(S());
        store.save();
        res.json({ questions: q });
      });
      api.post("/coach/interview", async (req, res) => res.json({ text: await coach.interviewAnswer(S(), req.body.q || "", req.body.answer || "") }));
      api.get("/coach/export", (req, res) => {
        res.set("Content-Type", "text/markdown; charset=utf-8");
        res.set("Content-Disposition", 'attachment; filename="qa-portfolio.md"');
        res.send(coach.exportMarkdown(S()));
      });
      api.post("/coach/reveal", (req, res) => {
        S().coach.revealed = true;
        store.save();
        res.json({ bugs: fin.BUGS.map((b) => ({ id: b.id, title: b.title, area: b.area, category: b.category, severity: b.severity, introducedInBuild: b.introduced, fixedInBuild: b.fixedIn, reintroducedInBuild: b.reintroduced || null, steps: b.steps, foundByYou: coach.foundSet(S()).has(b.id) })) });
      });
      var wss2 = { clients: /* @__PURE__ */ new Set() };
      hub.set(wss2);
      globalThis.__wss = wss2;
      globalThis.__app = app;
      globalThis.__onConnect = (ws) => ws.send(JSON.stringify({ type: "hello", clock: world.clockPayload(), presence: world.presenceMap() }));
      setInterval(() => {
        try {
          world.tick();
        } catch (e) {
          console.error("tick", e.message);
        }
      }, 1e3);
    }
  });

  // entry.js
  require_buffer();
  var fs = require_fs();
  fs.preload("/app/hidden/bugs.json", JSON.stringify(require_bugs()));
  var express = require_express();
  require_server();
  var wss = globalThis.__wss;
  var FakeWS = class {
    constructor() {
      this.readyState = 0;
      wss.clients.add(this);
      setTimeout(() => {
        this.readyState = 1;
        if (this.onopen) this.onopen({});
        globalThis.__onConnect(this);
      }, 0);
    }
    send(s) {
      setTimeout(() => {
        if (this.onmessage) this.onmessage({ data: s });
      }, 0);
    }
    close() {
      this.readyState = 3;
      wss.clients.delete(this);
    }
  };
  window.WebSocket = FakeWS;
  var realFetch = window.fetch.bind(window);
  window.fetch = async function(input, init) {
    const url = typeof input === "string" ? input : input && input.url || String(input), o = init || {};
    const path = url.replace(/^https?:\/\/[^/]+/, "");
    if (/^\/(api|finova-api)(\/|\?|$)/.test(path)) {
      let body;
      if (typeof o.body === "string") {
        try {
          body = JSON.parse(o.body);
        } catch (e) {
          body = {};
        }
      }
      let hs = o.headers || {};
      if (typeof Headers !== "undefined" && hs instanceof Headers) {
        const t = {};
        hs.forEach((v, k) => t[k] = v);
        hs = t;
      }
      const r = await express.dispatch(globalThis.__app, o.method || "GET", path, body, hs);
      return new Response(r.body, { status: r.status, headers: r.headers });
    }
    return realFetch(input, init);
  };
})();
