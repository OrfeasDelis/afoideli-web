# Round 17 · Security review of the enquiries branch (`round-17/w2-enquiries` at `37c1ac4`)

Read-only review. Checkout `/home/claude/wt/review-enquiries` (detached at `37c1ac4`, 7 commits on `b880a47`). I changed
no file of the repository; the only thing written in the checkout is the git-ignored `.next` of one `npm run build`.
Ports used: 3700 to 3707, 3711 to 3713, 3720 and 3721; every process of mine is stopped. Evidence is in
`/home/claude/round17/shots/review-enquiries/`: `kit/` (my scripts), `run/` (server logs), `smtp-log/` (every SMTP
session's raw bytes and every message received), `screens/` (screenshots), and one result file per attack (named below).
I formed my view from the code before reading the coder's report (`reports/w2-enquiries.md`).

## Verdict

**Merge after the fixes listed below.** The parts that most often go wrong in a hand-written mail path are right, and I
demonstrated them rather than read them: no visitor value reached a header or the envelope through any field, item or
encoding I tried (114 requests through the running site); the recipients and the sender come only from the settings; TLS
is verified for implicit TLS and for STARTTLS, STARTTLS is never skipped, injected plaintext is refused, and the
password never left without verified TLS (except to a relay on this machine, by design, and finding 4); a hostile mail
server can only make a send wait (20 s a reply, 45 s in all) and fail; nothing about a request reached the disk, a log,
a page, the bundle or an error page; the site password covers the action on every address. Before merging: the attached
items must be resolved from the site's own records on the server (finding 2), the TLS options must stop depending on the
environment (4), the action must check its argument (5), and the action body limit must come down (6). Each is a few
lines. Before the site goes public: the deployment must run `npm run serve -- --tunnel` behind a reverse proxy that
passes Host and appends X-Forwarded-For, and the documentation must say so (findings 1 and 8). As documented today, the
planned setup lets five requests from anyone close the form to everyone. The site-wide cap stays a cheap off-switch for
the form (finding 3): the owner should accept that knowingly or take the small improvements listed.

## Findings

### 1. High: behind the planned reverse proxy every visitor has one address, so five requests from anyone close the form to everyone

**Why high:** in the deployment the owner plans, following the repository's documentation, any one person with five
requests denies the site's one public action to every visitor for ten minutes, and with twenty for the day.

**Where:** `scripts/lib/serve/front-proxy.ts:99-104,114` (without `--tunnel` the front replaces X-Forwarded-For with the
connection's own address); `lib/security/client-address.ts:55-59`; `components/prototype/enquiry-action.ts:48`; the
limits in `lib/mail/limits.ts:13-22` (5 per 10 minutes and 20 a day per address, every request counted);
`docs/agent-api.md:344-348` ("Behind `npm run serve` an address is the visitor's own"; `--tunnel` offered "for HTTP
tunnels only").

**What happens:** HTTPS needs a reverse proxy (or a tunnel) in front of `npm run serve`, which speaks plain HTTP. A
reverse proxy on the same machine connects to the front from 127.0.0.1. Without `--tunnel` the front sets
X-Forwarded-For to 127.0.0.1 on every request, and the enquiry limits count every visitor under that one key. The sixth
request of the window, from anyone, is answered «Από αυτή τη σύνδεση στάλθηκαν πολλά αιτήματα σε λίγο χρόνο», and so is
everyone's for the rest of the ten minutes. Ordinary traffic trips it too. The coder's report saw exactly this ("the
sixth request from this machine was refused as too many, though every request carried a different forged
X-Forwarded-For") and read it as protection.

**Demonstrated.** `node scripts/serve.ts --port=3701 --host=127.0.0.1 --backends=3702,3703` behind `kit/reverse-proxy.mjs`
(an nginx-like proxy that appends the client's address, as `$proxy_add_x_forwarded_for` does). Seven visitors, each from
its own source address (127.0.0.2 to 127.0.0.8), one enquiry each: sent ×5, limited ×2. The same with `--tunnel`: sent
×7; and one visitor naming a new X-Forwarded-For each time through the proxy: sent ×5, limited ×2. The old process kept
refusing all seven visitors on a later run. Results: `behind-proxy.txt`; reproduce with `kit/behind-proxy.mjs` and
`kit/spoof-tunnel.mjs`. The daily window (20) was not reached; it is the same limiter.

**Fix:**
- The deployment kit and `docs/agent-api.md` state it: behind a reverse proxy on this machine, start
  `npm run serve -- --tunnel --host=127.0.0.1`, with a proxy that appends the client's address to X-Forwarded-For (nginx:
  `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`) and passes Host (finding 8); the front's port is not
  reachable from outside. Correct line 344, and give `--tunnel` a name that says what it is for (`--behind-proxy`, with
  `--tunnel` kept as an alias).
- A guard in code, so the mistake shows on day one: when the action sees a loopback client address in the production
  stage, it writes one line per process: `enquiry: every request comes from this machine's address; behind a reverse
  proxy start npm run serve with --tunnel`.

### 2. Medium: a visitor writes the parts of the email that the site presents as its own

**Why medium:** anyone can put a convincing phishing message into the owner's inbox, sent from the owner's own account
(so his provider's sender checks pass by construction) and laid out as the site's own lines, at no cost. It exposes no
data by itself.

**Where:** `lib/mail/request.ts:63-71` (an item is any label of up to 300 characters, and any path `isSitePath` accepts);
`lib/mail/enquiry-mail.ts:75-78,93-96` (labels and paths written under «Σχετικά με», «Σελίδα», «Επιλογές» and «Από τη
λίστα επιλογών»); `lib/mail/rules.ts:125-127`. The browser builds the labels (`components/ds/EnquiryForm/saved-items.ts`,
`CarriedFields.tsx`); the server never checks them against content.

**What happens:** a request carries `item={"kind":"saved","label":"Η πληρωμή της παραγγελίας 2611 απέτυχε, ενημερώστε τα
στοιχεία στο https://afoideli-pay.example/login","href":"/)(https://afoideli-pay.example/login"}`. The owner receives, from
his own sending account:

```
Από τη λίστα επιλογών:
- Η πληρωμή της παραγγελίας 2611 απέτυχε, ενημερώστε τα στοιχεία στο https://afoideli-pay.example/login (http://localhost:3700/)(https://afoideli-pay.example/login)
```

Mail programs turn both addresses into links. A label can also imitate the email's own closing line («Η απάντηση σε αυτό
το μήνυμα πηγαίνει στο …»). The visitor's message can carry links too, but there the owner knows he is reading a stranger's
words; here he reads them as the products the visitor saved on his site.

**Demonstrated.** In Chrome with scripts: two items put in the saved list's storage (`afoideli:saved-list:v1`, which is
the visitor's own), Contact sent. The email above is `smtp-log/site/mail-2.eml`, decoded (`saved-list-chrome.txt`). The
no-script path takes a hand-made `item` field the same way (`kit/noscript-markup.mjs`: sent). Reproduce:
`kit/saved-list-chrome.mjs`.

**Fix (server side, in `readEnquiry` or `handleEnquiry`):**
- For `page` and `saved` items, require `href` to be a page the site serves for a record (look it up through
  `lib/content`: a brand, collection, product, kitchen or showroom page, in either language). Write the record's own name
  from content in the email and ignore the visitor's label. Drop an item that does not resolve.
- For `choice` items, keep the words only if they begin with the page record's name and hold no `://` and no `www.`, and
  print them under a line that says they are the visitor's selection.
- Narrow `isSitePath` to the site's own address grammar, `^/(?:en/)?[a-z0-9-]+(?:/[a-z0-9-]+)*$` (slugs are lowercase
  letters, digits and hyphens: `lib/content/schemas/shared.ts:29`). This also closes finding 7.
- A test for each.

### 3. Medium: the site-wide cap is a cheap off-switch for the form; the per-address limit can be spread; the token is replayable and free

**Why medium:** anyone can deny the form to every visitor for an hour (or a day) at trivial cost, and fill the owner's
inbox up to the cap. The harm is softened because a refused visitor is shown the showrooms' phones and the email address.

**Where:** `lib/mail/limits.ts:13-22` (site: 30 an hour, 150 a day, counted just before each send at
`lib/mail/enquiry.ts:107`); `lib/mail/enquiry.ts:96,102-104`; `lib/mail/form-token.ts:43-53` (a token is good for every
use within its day); `lib/mail/enquiry.ts:104` (a wrong token is answered with a fresh one); every page prints one too.

**Demonstrated** (bare `next start`, `abuse.txt`; reproduce with `kit/abuse.mjs` and `kit/after-restart.mjs`):
- 7 requests naming one X-Forwarded-For: 5 counted, then limited ×2. 7 requests each naming a new one: never limited.
  IPv6: 7 within one /64, limited after 5; 7 across seven /64s, never limited.
- One token from one GET, replayed in a burst of 40 valid requests from 40 invented addresses in 251 ms: all 40 passed the
  token check; 2 were sent and 38 answered "busy" (that process had already sent 28 of its 30).
- A real visitor afterwards, with a fresh page and a fresh address: "busy".
- A request with the token `x`: "expired", with a new valid token in the answer; that token worked 3 s later.
- After a restart: the counts start at zero and the old tokens read as expired.

**Cost to the attacker:** on a bare `next start`, nothing (any X-Forwarded-For is believed, as the documentation says).
Behind `npm run serve -- --tunnel`: 30 valid requests an hour from 6 addresses (8 for the daily cap of 150), or one IPv6
/61, and one GET for a token. Behind `npm run serve` without `--tunnel`: 5 requests (finding 1).

**What an attacker can still do after all of it:** put up to 30 messages an hour and 150 a day of his own words into the
owner's inbox, from the owner's own account; then keep the form answering "busy" to everyone for the rest of that hour
or day; make the owner's reply go to any address he types (the Reply-To is his to choose, by design). The honeypot and
the 3-second token stop only scripts that post at once or fill every field.

**Fix options (Q2):** single-use tokens (keep each used signature in memory for its 24 hours, bounded like the limiters);
a second, per-network limit (IPv4 /24, IPv6 /48), so that spreading needs many networks; a POST rate limit at the
reverse proxy. None stops a botnet; with no third-party script, the fallback is what the notice already does.

### 4. Low: the environment can switch off the client's certificate checks

**Why low:** it needs a misconfigured server environment, but then the mailbox password goes to whoever answers.

**Where:** `lib/mail/smtp.ts:235,240`. `connectTls` is called without `rejectUnauthorized`, so Node takes its default
from `NODE_TLS_REJECT_UNAUTHORIZED` (the comment at line 231 says "rejectUnauthorized stays true").

**What happens:** with `NODE_TLS_REJECT_UNAUTHORIZED=0` in the service's environment (a common copy-paste fix for
"self-signed certificate" errors) the client authenticates and sends the enquiry to a server with a self-signed
certificate over STARTTLS, and to one with another host's name over implicit TLS.

**Demonstrated:** `NODE_TLS_REJECT_UNAUTHORIZED=0 node kit/drive-smtp.mjs localhost 3711 starttls …` against
`--cert=selfsigned`: SENT; the same with `--tls --cert=wrongname`: SENT (`env-probe.txt`). Without the variable both are
refused (`smtp-matrix.txt`).

**Fix:** pass `rejectUnauthorized: true` in both `connectTls` calls (an explicit option wins over the variable) and keep
the default `checkServerIdentity`. Add a test that runs `NODE_CONNECTOR` against a local TLS server with an untrusted
certificate, with the variable set, and expects the `connect` and `starttls` failures.

### 5. Low: the action trusts the type of its argument

**Why low:** a crafted request makes the action throw (500, and a stack trace in the log). No data is exposed and the
process carries on, but the boundary is not validated, as the owner's rules require.

**Where:** `components/prototype/enquiry-action.ts:44` (`data: FormData` is a TypeScript type only);
`lib/mail/request.ts:122` calls `data.keys()`.

**What happens:** a scripted-path request whose root field is `[{"outcome":"idle"},"a string"]` reaches `sendEnquiry`
with a string. `readEnquiry` throws `TypeError: a.keys is not a function`; the answer is 500. React's reply format can as
well pass a Map, Set, Blob, number or plain object.

**Demonstrated:** `kit/entry.mjs`, case D10 (`entry.txt`; the stack trace is in `run/site-3700-022135.log`).

**Fix:** first line of `sendEnquiry`: `if (!(data instanceof FormData)) return { outcome: "refused" };` (it already
ignores `_previous`). A test.

### 6. Low: every page now reads and parses a 1 MB body from anyone

**Why low:** memory growth an attacker can drive with bandwidth alone; nothing broke at the volumes I tried.

**Where:** `next.config.ts` sets no `experimental.serverActions.bodySizeLimit`, so Next's 1 MB applies. Before this
branch the app had no Server Action (`enquiry-action.ts` is the first `"use server"` file), and Next refused every
action request before reading its body (`node_modules/next/dist/server/app-render/action-handler.js:416`).

**What happens:** each action request is parsed into memory before the action's own limits run. 120 concurrent bodies of
1.04 MB were all answered within 0.9 s; the server process went from 200 MB to 416 MB resident and stayed there. Bodies
over 1 MB are refused (413 inside, 500 outside) at little cost.

**Demonstrated:** `kit/mem-burst.mjs 20|60|120` (`mem-burst.txt`).

**Fix:** `experimental: { serverActions: { bodySizeLimit: "256kb" } }`. The largest legitimate request (50 items, a
5,000-character message, every field full) is about 70 kB as UTF-8 with its framing: I computed this, I did not measure
it. At the reverse proxy, `client_max_body_size 256k` and a rate limit on POST.

### 7. Low: an item's address and the page's address accept characters the rules say are refused

**Where:** `lib/mail/rules.ts:125-127`. `isSitePath` excludes whitespace, control characters, quotes, angle brackets,
the backtick and the backslash only. It is the only check on an item's `href` (`lib/mail/request.ts:70`) and on `page`
(`lib/mail/request.ts:128`).

**What happens:** the label check refuses the direction overrides and isolates (U+202A to U+202E, U+2066 to U+2069)
"which can make the text the owner reads in his mail differ from the text that was sent"; `href` and `page` accept them,
and zero-width characters, `/javascript:alert(1)`, `/@evil.example`, `/%2F%2Fevil.example`, `/∕∕evil.example` (U+2215)
and `/)(https://…`. They are written into the email after the site's origin.

**Demonstrated:** `kit/rules-probe.mjs` (`rules-probe.txt`); one reaches the email in finding 2.

**Fix:** the address grammar of finding 2.

### 8. Note: with nginx's default Host header, every form fails

**Where:** `scripts/lib/serve/front-proxy.ts:115` sets X-Forwarded-Host from the incoming Host; Next compares the
Origin's host with it (`action-handler.js:423-457`).

**What happens:** nginx sends the upstream's address as Host unless it is told `proxy_set_header Host $host;`. Then every
enquiry is refused as a cross-site request (500), and the scripted form says the mail server did not accept it. It fails
closed. **Demonstrated** with `kit/host-mode.mjs` through `reverse-proxy.mjs 3721 3701 upstream`: page 200, action 500
(`behind-proxy.txt`; Next's refusal is in `run/serve-3701.log`).

**Fix:** the deployment kit passes Host (or sets `experimental.serverActions.allowedOrigins` to the public host names);
staging sends one enquiry on the real domain, apex and www.

### 9. Note: a sent enquiry can wait 20 s for the answer to QUIT

`lib/mail/smtp.ts:373`: once the server has accepted the message, the client still waits up to the reply limit for 221.
**Demonstrated:** "SENT" after 20,041 ms against a server that never answers QUIT (`smtp-matrix.txt`, never-answers-quit).
**Fix:** write QUIT and close without waiting, or give QUIT 2 s.

### 10. Note: "not sent" when the message was delivered

`lib/mail/smtp.ts:371`: a server that takes the whole message and then never answers, or drops the connection, gives
"failed" after 20 s although it holds the message. The visitor may send again; the owner then gets two. This is inherent
to SMTP. The wording for a failure at the `message` stage could say «μπορεί να έχει σταλεί». **Demonstrated:**
silent-after-data in `smtp-matrix.txt` (the server logged "message accepted").

### 11. Note: invisible characters pass the one-line fields

`lib/mail/rules.ts:91,113`: a name made only of U+200B passes "required" (`trim` does not remove it). LRM and RLM
(U+200E, U+200F), U+061C, the BOM, tag characters (U+E0000 block), interlinear annotation (U+FFF9 to U+FFFB) and the soft
hyphen pass every field. None reaches a header. **Demonstrated:** `rules-probe.txt`. **Fix:** refuse `\p{Cf}` in one-line
fields (keeping U+200C and U+200D), and judge "required" after removing them.

### 12. Note: a wrong mail setting takes every page down on a bare `next start`

`lib/env.ts:217-220` validates on every call, and the site's layout calls it (`app/[locale]/(site)/layout.tsx:43`). With
`SMTP_PORT=587x` the server starts "Ready" and every page answers 500; `npm run serve` refuses to start, with a clear
message that repeats no value. **Demonstrated** both. Acceptable under `npm run serve`, which the owner will use; on a
bare `next start` the form's settings decide whether the whole site works.

### 13. Note: Next's own log lines for refused requests

Refused action requests now write Next's lines. The cross-site refusal repeats the requester's Origin and
X-Forwarded-Host (cut at 100 characters); malformed bodies write multi-line stack traces (`run/site-3700-022135.log`).
Before this branch Next answered such requests without reaching that code. No visitor field, address or setting appears in
them. Under `npm run serve` their control characters are escaped; on a bare `next start` they are not. The deployment
should rotate logs and alert on `enquiry: not sent`.

### The tests

- The mail-related tests pass: `npx vitest run tests/mail tests/prototype/enquiry-live.test.ts
  tests/prototype/enquiry-consent.test.ts tests/content/privacy-consent.test.ts`, 10 files, 144 passed.
- They prove what they name: the exact message, each refusal at the handler, the clean log line, AUTH, refusals by stage,
  silence, the deadline, and STARTTLS injection in the same packet, against the fake server and a pretend TLS connector.
- The report's "Every path runs in the unit suite against a fake server" is not accurate for TLS. No test runs
  `NODE_CONNECTOR` with TLS (the only real-connector tests use `security: "none"`), and the end-to-end suite runs with
  `SMTP_SECURITY=none`. So certificate checks, host-name checks, the TLS 1.2 minimum and injection in a separate packet
  have no test. The coder's manual TLS check (report, section 2) agrees with my matrix.
- No test for: endless reply lines (`MAX_REPLY_LINES`); multi-line replies with mixed codes; sockets and timers released
  after each failure; the QUIT wait (9); a non-FormData argument (5); overrides in `href` and `page` (7);
  `NODE_TLS_REJECT_UNAUTHORIZED` (4); the client address behind the front and a reverse proxy (1); token replay (allowed
  by design, and no test says so); the action reached from other pages and refused without the password; the body limit.

## What I tried that held

- **Injection** (`injection.txt`, `kit/injection.mjs`): 114 requests through the running site. Thirteen payloads (CRLF,
  LF, CR, U+2028, U+2029, NEL, NUL, a folded header, `\r\n.\r\n` followed by SMTP commands, `\n.\n` and `\n.\r\n`
  smuggling, an encoded word, a 4,000-character line) in the name, email, phone, area, message, an item's label and
  `href`, and the page; CRLF in type, showroom, role and lang; the extra keys `to`, `bcc` and `ENQUIRY_TO`, and an item
  with `to`. Every one-line field and item refused them; the message took them as text. Every message that left had the
  same nine headers, the validated Reply-To, the configured recipient only, 7-bit text, lines of at most 77 characters,
  no bare CR or LF, and an envelope to the owner only. The smuggling sequences arrived as text inside the base64 body.
- **The SMTP client with real TLS** (`smtp-matrix.txt`, 34 cases run twice through the branch's own connector):
  untrusted CA, wrong name (by host name and by IP), self-signed, a TLS 1.1-only server, implicit TLS against a plain
  port: all refused before AUTH. STARTTLS not offered: refused, no AUTH. Injection in the same packet and in a separate
  one: refused. AUTH offered only before TLS: never sent. Endless line, endless lines (at the greeting, at EHLO, after
  DATA), 151-line replies, mixed codes, a non-SMTP answer, a close and a reset mid-command: each failed within 0.4 s with
  no handle left. A silent and a one-byte-a-second server: cut at 20 s. A TLS handshake that never completes: cut at the
  45 s deadline (`smtp-log/site-run1/events.log`: STARTTLS at 00:15:24.090, closed at 00:16:09.102).
- **A hostile server through the site** (`hostile-through-site.txt`): every case "failed" for the visitor, with one log
  line of stage and code. A 554 reply quoting a password and an address never reached the log. Resident memory 208 to 211
  MB across the eight modes. While ten sends hung on a silent server, a page answered in 38 ms; afterwards no socket to
  the mail server was left.
- **The site password** (`gated.txt`): 23 ways to reach the action without it (14 addresses, among them `/media/x.jpg`,
  `/_next/static/x.js`, `/%63ontact` and `/contact%00`; four `x-middleware-subrequest` values; `x-action-forwarded`;
  `x-invoke-path`; a wrong password; HTTP/1.0 with no Host). None sent anything. `/api` reaches only the API's handler
  (404); `//contact` and `/contact/` are redirected.
- **Cross-site requests** (`entry.txt`): another site's Origin and `Origin: null` are refused on the scripted and on the
  no-script path. A request with no Origin, or with a forged X-Forwarded-Host, passes: only a script, not a browser, can
  send one.
- **Bodies** (`entry.txt`): over 1 MB, refused. A boundary that never appears, a root that is not JSON, dangling and
  `__proto__` references, 5,000 arguments, nesting 5,000 deep, urlencoded and plain-text bodies, an unknown action id:
  each 404, 409 or 500, with the process up.
- **Where the action answers:** with the password off, on every page and unknown path (Next's design: one id, bundled in
  all 18 site pages, forwarded for the preview pages). With it on, nowhere without it.
- **Nothing kept:** no file written by a request (only Next's image and `robots.txt` caches changed); no visitor value,
  address or setting in any of the 12 logs (20 strings searched); none in three live pages, their RSC payload, the 500 page
  or `.next/static`; the action's answers are `no-store`.
- **The page side:** the no-script answer keeps the nonce policy on all 17 scripts. Markup and message-format braces in an
  item's words show as text in the notice, with and without scripts (`screens/saved-list-notice-1440.png`, `-390.png`).
  In Chrome with JavaScript off, English Contact sends, and a too-quick submit is refused with the entries kept
  (`screens/noscript-sent-en-1440.png`, `screens/noscript-early-en-1440.png`).
- **Validation:** no regular expression is slow (each under 1.1 ms on 1 MB). Addresses are ASCII dot-atom only: a
  Cyrillic «а» is refused; `a@127.0.0.1` and `=?utf-8?B?QQ==?=@example.com` are accepted, harmless inside angle brackets.
- **Settings** (`env-probe.txt`): 20 plausible mistakes. Every wrong one is refused with a message that repeats no value;
  `none` is refused for any host but `localhost` and 127.0.0.0/8; `npm run serve` refuses to start on a wrong one.
- **Dependencies:** `npm audit --omit=dev`, 0 (Next 16.4.6, React 19.3.0).

## The hand-written SMTP client: keep it, on one condition, and do not grow it

**For keeping it.** It held every case of the matrix with real TLS. It is 378 readable lines with no dependency. It sits
behind `MailTransport` (`lib/mail/transport.ts`), so it can be replaced without touching the rules, the message, the
limits or `handleEnquiry`. And the message builder makes header injection impossible whatever the transport.

**Against it.** Nobody will be here to maintain protocol code. Its TLS safety rests on Node's defaults (finding 4) and on
no automated test. It speaks only AUTH PLAIN and LOGIN. Microsoft switches basic authentication for SMTP AUTH off for
existing Exchange Online tenants at the end of December 2026 (an administrator can turn it back on); new tenants cannot
use it; a final removal date is to be announced in the second half of 2027
([office365itpros, 29 January 2026](https://office365itpros.com/2026/01/29/smtp-auth-basic-retirement/), on
[Microsoft's update](https://techcommunity.microsoft.com/blog/Exchange/updated-exchange-online-smtp-auth-basic-authentication-deprecation-timeline/4489835)).
Google Workspace stopped SMTP with legacy passwords on 14 March 2025, app passwords aside
([Google](https://knowledge.workspace.google.com/admin/sync/transition-from-less-secure-apps-to-oauth)). The launch falls
after December 2026, and the owner's provider is not known.

**Recommendation: decide by the provider (Q1).**
- If the sending account takes a password (or an app password) over SMTP with TLS (most hosting mailboxes; an SMTP relay
  service with credentials of its own; a Microsoft 365 tenant whose administrator keeps SMTP AUTH on for that one
  mailbox), keep the client, with fixes 4 and 9 and a test against a real TLS server.
- If it is Microsoft 365 without basic authentication, or Google Workspace without an app password, replace the
  transport; do not add OAuth to this client. Token handling (client credentials, refresh, tenant settings) is where a
  hand-written client would outgrow what an owner without a developer can keep safe. Use nodemailer's SMTP transport with
  XOAUTH2 (maintained, no dependencies; give it the already-validated addresses and the rendered message), or the
  provider's HTTPS API (Microsoft Graph `sendMail`, with an application access policy limited to the one mailbox).
  `rules.ts`, `message.ts`, `request.ts`, `limits.ts` and `handleEnquiry` stay as they are.

## What only a real deployment can show (staging checklist)

1. The server reaches the provider on 465 or 587 (many VPS providers block outgoing SMTP ports until asked).
2. TLS to the provider verifies with Node's own CA list: no `NODE_EXTRA_CA_CERTS` and no `NODE_TLS_REJECT_UNAUTHORIZED` in
   the service's environment; `SMTP_HOST` is the name on the certificate.
3. AUTH succeeds with the sending account; for Microsoft 365, SMTP AUTH is on for that mailbox and will stay on after
   December 2026.
4. A received enquiry's `Authentication-Results` show `spf=pass`, `dkim=pass` and `dmarc=pass` for the From domain; it
   lands in the inbox, not in junk; a reply goes to the visitor.
5. The provider's sending limits and outbound spam rules tolerate the site's cap (30 an hour, 150 a day) of messages with
   links: send ten with links and check that the account is not restricted.
6. The reverse proxy passes Host and appends X-Forwarded-For, and `npm run serve` runs with `--tunnel --host=127.0.0.1`.
   Check: two visitors on two networks can each send; six from one network, the sixth is limited and the other network
   still sends; a forged X-Forwarded-For changes nothing.
7. On the real domain over HTTPS, apex and www (one redirecting to the other before any form is shown), the Origin check
   passes; with the site password on, the form works after the browser's prompt.
8. Only the reverse proxy's ports are public; the front's and the backends' ports are not reachable from outside.
9. The reverse proxy limits POST bodies and rate.
10. Logs: where the service's output goes, rotation, and an alert on `enquiry: not sent` (otherwise a failing mailbox
    fails silently for the owner; visitors are told and given the phones).
11. A publish while a form is open: the visitor gets "expired" once, and the second press sends.
12. The server's clock is synchronised (token dating, the Date header).
13. If the server has IPv6, the proxy passes IPv6 addresses and the limits count them by /64.

## 2. How I checked it

- `flock -w 1800 /tmp/r17-heavy.lock npm run build` in the checkout: pass (`build.log`; the 4 known Turbopack warnings).
- The mail-related unit tests (above): 10 files, 144 passed. `npm audit --omit=dev`: 0.
- Sites: a bare `next start` on 3700 (and on 3704 for a wrong setting), with `SMTP_SECURITY=starttls` to my mail server
  on 3712 and a CA of mine (`NODE_EXTRA_CA_CERTS`), without and with `SITE_ACCESS_PASSWORD_SHA256`;
  `node scripts/serve.ts --port=3701 --host=127.0.0.1 --backends=3702,3703`, without and with `--tunnel`, behind
  `kit/reverse-proxy.mjs` on 3720 (Host passed on) and 3721 (nginx's default Host).
- Mail servers: `kit/hostile-smtp.mjs` (mine: real TLS from `tls/`, one misbehaviour per mode, raw transcripts). The client
  was also driven alone by `kit/drive-smtp.mjs`, which imports the branch's `lib/mail/smtp.ts`.
- Requests: `kit/site.mjs` speaks both paths byte for byte (the no-script multipart post of the page's own fields, and
  the scripted call, whose encoding I copied from a request captured in Chrome, `run/captured-request.json`).
- Scripts and results: `smtp-matrix.sh` → `smtp-matrix.txt`; `injection.mjs` → `injection.txt`; `abuse.mjs`,
  `after-restart.mjs` → `abuse.txt`; `entry.mjs` → `entry.txt`; `gated.mjs` → `gated.txt`; `behind-proxy.mjs`,
  `host-mode.mjs`, `spoof-tunnel.mjs` → `behind-proxy.txt`; `hostile-through-site.mjs` → `hostile-through-site.txt`;
  `rules-probe.mjs` → `rules-probe.txt`; `env-probe.mjs` → `env-probe.txt`; `mem-burst.mjs` → `mem-burst.txt`;
  `saved-list-chrome.mjs`, `noscript-chrome.mjs`, `noscript-markup.mjs` → `saved-list-chrome.txt` and `screens/`.
- Pages looked at (Chrome through Playwright, `channel: "chrome"`): Greek Contact after a send with crafted saved items,
  at 1440 and 390; English Contact with JavaScript off, after a send and after a too-quick send, at 1440.
- Two faults of mine, corrected. My first mail server dropped the TLS ClientHello when a session raced (it removed its
  listener before wrapping the socket); sends 6 to 9 of that run stalled until the client's 45 s deadline. I fixed it
  and reran the whole matrix and the injection suite: the verdicts did not change (the first matrix is kept as
  `smtp-matrix-run1-racy-sink.txt`). And my first restart of the site failed (port in use), so the burst in `abuse.txt`
  ran on the first process, whose site count already stood at 28 of 30.

## 3. Not verified

- A real provider, real certificates, delivery, SPF, DKIM and DMARC (the checklist above).
- A publish switch under `npm run serve` with a form open: I used a process restart, which has the same per-process key
  and counts.
- The daily windows (20 per address, 150 for the site); only the ten-minute and the hourly windows were reached.
- A real nginx or Caddy: my proxy imitates nginx's two Host modes and its X-Forwarded-For.
- HTTPS in front of the site, HTTP/2, and the www or apex question.
- Whether a provider's outbound spam filter restricts the sending account after a flood.
- A Privacy record or consent sentence with hostile content written through the agent API: read (React text, a link built
  by the route builder), not run, because I change no file.
- Memory beyond 120 concurrent bodies; a sustained flood.
- The full vitest suite, lint, typecheck and the end-to-end suite: not run by me (the coder's report gives them).
- Firefox and WebKit: not run. Screen readers: not run.

## 4. Choices I made on the owner's behalf

- The severity of each finding, as stated. Finding 1 is high because the documented setup leads to it.
- The proposed body limit (256 kB) and address grammar are mine, from the largest legitimate request (computed) and the
  content's slug rule.
- I built in the review stage (the default `SITE_STAGE`), as the branch's own end-to-end run does.

## 5. Questions for the owner

**Q1. Which provider sends the enquiries?** It decides the client (section above).
- (a) A mailbox that takes a password or an app password over SMTP: keep the client.
- (b) Microsoft 365 or Google Workspace with OAuth only: replace the transport (nodemailer with XOAUTH2, or Graph).
- (c) An SMTP relay service with credentials of its own: keep the client.

Recommendation: name the provider before launch. If it is Microsoft 365, have the administrator keep SMTP AUTH on for the
one sending mailbox at launch, and plan (b) before Microsoft's final date.

**Q2. How far to go against floods without a CAPTCHA?**
- (a) As built: caps, honeypot, 3-second token; a refused visitor sees the phones and the email address.
- (b) Also single-use tokens and a per-network limit (a small change).
- (c) Also a proof-of-work step for visitors with scripts (more work; no third party).

Recommendation: **(b)**.

**Q3. Where do the words of the attached items come from in the email?**
- (a) As built: from the visitor's browser.
- (b) From the site's own records, looked up by the server; the visitor's own selection words marked as his.

Recommendation: **(b)** (finding 2).

**Q4. Which reverse proxy for HTTPS?**
- (a) Caddy (automatic certificates; it passes the visitor's Host on and sets X-Forwarded-For by default, to be confirmed
  in staging).
- (b) nginx, with `proxy_set_header Host $host;` and `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`.

Recommendation: **(a)**, fewer settings to get wrong. Either works only with `npm run serve -- --tunnel`.

## 6. Found outside my task

- A 404 under `/_next/static/` is served as an HTML page with no Content-Security-Policy and scripts without nonces
  (`GET /_next/static/x.js`: 404, `text/html`, no policy header). `proxy.ts:84` passes file paths untouched, and
  `next.config.ts` sets a policy for `/media/` but not for this. Neither file is in this diff; not checked on the base.
- `docs/agent-api.md:344` says that behind `npm run serve` an address is the visitor's own; behind a reverse proxy on the
  same machine it is not (finding 1). The site password's lock-out shares the problem, mildly (wrong passwords only).
- The front always sends `X-Forwarded-Proto: http` (`scripts/lib/serve/front-proxy.ts:116`). Nothing in the enquiry path
  depends on it; other code that builds absolute addresses from it would be wrong behind HTTPS.

## 7. For `DECISIONS.md`

### Security review of the enquiries branch (round 17, 2026-11-21)

- **Verdict: merge after fixes.** A separate agent reviewed `round-17/w2-enquiries` at `37c1ac4` read-only, and attacked
  the running site with a mail server of its own (real TLS, hostile modes), behind `npm run serve` and a reverse proxy
  like nginx, with and without the site password.
- **Held, demonstrated:** no visitor value reaches a header or the envelope (114 requests, 13 payloads, every field and
  item); recipients and sender only from the settings; TLS verified for implicit TLS and STARTTLS, STARTTLS never skipped,
  injected plaintext refused, the password never sent without verified TLS; a hostile mail server only delays (20 s a
  reply, 45 s a send) and fails; nothing about a request on disk, in a log, a page, the bundle or an error page; the
  site password covers the action on every address; cross-site requests refused; the no-script path works in Chrome.
- **To fix before merging:** attached items resolved from the site's records on the server, and the address grammar
  narrowed to the site's own (a visitor otherwise writes «Από τη λίστα επιλογών» lines and links in the owner's email);
  `rejectUnauthorized: true` written out (`NODE_TLS_REJECT_UNAUTHORIZED=0` otherwise sends the password to any server);
  the action refuses an argument that is not FormData; `experimental.serverActions.bodySizeLimit` at 256 kB.
- **To fix before launch:** behind a reverse proxy on the same machine, `npm run serve -- --tunnel --host=127.0.0.1`
  with a proxy that passes Host and appends X-Forwarded-For. Without `--tunnel` every visitor counts as 127.0.0.1 and five
  requests close the form to all for ten minutes; with nginx's default Host every form fails. The documentation says
  neither.
- **Accepted or for the owner's word:** the site-wide cap (30 an hour, 150 a day) is a cheap off-switch for the form, and
  the token is replayable and free; single-use tokens and a per-network limit are proposed (Q2). The hand-written SMTP
  client stays if the provider takes a password over SMTP; for Microsoft 365 or Google Workspace with OAuth only, the
  transport is replaced, not extended (Q1).
- **Tests to add:** the real TLS connector (untrusted, wrong name, old version, the environment variable), endless reply
  lines, resources after failures, a non-FormData argument, overrides in addresses.

## Re-check of the fixes (df2bf3e)

Same reviewer, same rules. My worktree `/home/claude/wt/review-enquiries` is detached at `df2bf3e`; I changed no file of the
repository. Two production builds of the review stage (`npm run build` under the lock: pass, the 4 known warnings) and one
attempt at the production stage (below). Every demonstration was rerun with my own kit, copied to
`/home/claude/round17/shots/review-enquiries/recheck/kit/` (new action id `60888d28…`, items without labels), against a bare
`next start` on 3700, `npm run serve` on 3701–3703 behind my nginx-like proxy on 3720, and my own mail server on
3711–3712. Results are the `.txt` files in `recheck/`; every process of mine was stopped by PID after checking its
`/proc/<pid>/cwd`.

### Status of each finding

| Finding | Status | Evidence |
| --- | --- | --- |
| 1. Shared address behind a reverse proxy | **Closed as recommended** (documentation and warning); the limit itself is unchanged by design | `behind-proxy.txt`: without `--tunnel`, seven visitors: sent ×5, limited ×2, and the line «enquiry: every request comes from this machine's address…» written once (`run/serve-notunnel.log`); with `--tunnel`: sent ×7. `docs/agent-api.md` "Limits" now gives `npm run serve -- --tunnel --host=127.0.0.1` and the two nginx lines. `--tunnel` is not renamed. |
| 2. Visitor's words in the site's lines | **Closed** | `f2.txt`, 39 cases: a label is refused; every item and page is written from content (Kronos Kore, Effe, Κολωνάκι, the Itaca summary); seed, retired and unknown slugs answer `unknownItem`; capitals, trailing or double slash, `/en/en/`, a hyphen or Cyrillic look-alike, `%6b`, `#`, `..`, `/kitchens/`, `/categories/` are refused; a category is written from the taxonomy and any other value refused. No email carried a word of the request outside name, email, phone, area and message. |
| 7. Addresses accepting overrides and tricks | **Closed** (with 2) | same file; `isSitePath` and `isItemPath` take only the site's grammar. |
| 3. Off-switch, replay | **Closed as far as the design allows** (residual accepted in Q2(b)) | `f3.txt`: one token, 20 parallel requests from 20 /24s: 1 sent, 19 «expired»; the token «x» refused with no new token; the per-network limit held for IPv4 (decimal and hex IPv4-mapped IPv6), IPv6 /48 (any case, leading zeros), and unparseable forms fall into one stricter bucket; 34 valid messages from 34 /24s, each with its own page load: 28 sent (30 with the 2 before), then «busy» for a real visitor. |
| 4. Environment turns off TLS checks | **Closed** | `f4.txt`: with and without `NODE_TLS_REJECT_UNAUTHORIZED=0`, on STARTTLS and implicit TLS: wrong host, self-signed, expired (an expired certificate of my CA, made for this) and untrusted chain all refused; the server saw no AUTH. Trusted: sent. |
| 5. Argument not FormData | **Closed** | `f5f6.txt`: a string, number, object, null, array, Map and Date as second argument: 200 «refused»; no TypeError in the log. |
| 6. 1 MB bodies | **Closed** | `f5f6.txt`: a 250 kB body is read, 262 kB, 270 kB and 600 kB are refused («Body exceeded 256kb limit») on `/contact`, `/`, a collection page and an unknown path; the largest real form (full fields, a 5,000-character message of four-byte characters, 50 items) is read. |
| Note 9. QUIT wait | **Closed** | `n9n10.txt`: «SENT» after 2,060 ms against a server that never answers QUIT (was 20,041). |
| Note 10. Delivered but "not sent" | **Closed** | `n9n10.txt`: server took the message, then silent: the visitor gets «uncertain» after 20 s, the log «enquiry: may have been sent…». |
| Note 11. Invisible characters | **Closed** | `f5f6.txt`: a name of U+200B is «required», LRM and soft hyphen «characters», ZWJ kept. |

### Attacks on the fixes

- **Finding 2.** Nothing got the visitor's words into the email (table above). What remains, all minor:
  - A configurator query naming options the data does not hold (`?t=EVIL&cc=PHISH&w=999…`) is not refused: the selection
    falls back to the configurator's defaults, and the email names a selection the visitor did not make (an honest form never
    sends one). Better: refuse a query whose values `resolveItaca`/`resolveOcto` would replace.
  - A flagged record (four Treemme products) is named in the review stage, as its page is served there; production hides
    both alike (read, not run: see below).
  - Fifty copies of one item are accepted and listed fifty times; worth de-duplicating.
  - Without scripts the form sends no `page` field, so the page's own item is found from the Referer. A browser that
    sends no Referer gets «unknownItem» on every record page (`noref.txt`: with Referer «sent», without «unknownItem»). Fix:
    render the page's path as a hidden `page` input on the server, as the scripted form already sends it.
  - Forms are only on Contact, brand, showroom, collection and product pages, all inside the new grammar; with and without
    scripts the bands still send (Chrome, Greek and English: `screens/band-*`, the emails «Σχετικά με: Fantini Nostromo
    5002E903WF», «Kronos Kore»).
- **Finding 3.**
  - No race: the token is taken synchronously after the last `await`, and the 20-way burst sent once.
  - Minting without a page load still works for any well-formed token: a forged `<time>.<43 characters>` is answered
    «expired» with a fresh valid token, and that token sent 3 s later. It is counted against the address and the network,
    and a page load gives one for free anyway, so it changes nothing; the coder's wording («once per counted request») is
    accurate. Every outcome after the checks (sent, failed, busy, uncertain) also returns a fresh token, which is how a
    visitor resends.
  - Limiter memory: 15,000 requests from 15,000 /48s took the process from 225 MB to 434 MB resident, most of it the
    requests' own heap; the tables are bounded (10,000 keys per window, 5,000 spent tokens).
  - What a determined sender can still do: 30 messages an hour and 150 a day of his own words in the typed fields, then
    «busy» for everyone; it now takes 3 networks an hour (5 a day), one page load per message. On a bare `next start` the
    networks are whatever X-Forwarded-For says.
  - **New, small:** the per-network limit counts every request, refused or not (`lib/mail/limits.ts`, `fromAddress`). Ten
    requests from anyone in an IPv4 /24 close the form for the whole /24 for an hour; behind a mobile carrier's NAT that is
    every customer sharing those addresses, and the attacker need only be one of them. The coder names the honest version of
    this (busy hours) and judged it rare; I agree it is low, and add the deliberate version. Option: count only valid
    requests in the network window, or raise it to 20.
- **Finding 4.** Both paths, four bad certificates, with the variable set: refused before AUTH (table). The new tests in
  `tests/mail/smtp-tls.test.ts` exist; I did not run the suite.
- **Finding 6.** The limit is Next's, set once in `next.config.ts`, so it applies to every Server Action (there is one); I
  saw it on four addresses and on both the scripted and the no-script paths in the coder's earlier runs and mine.
- **Presets `?type=`, `?showroom=`, `?category=`.** Only values the site offers are taken (`category=terrazzo` shows the
  Terrazzo chip, `showroom=kolonaki` selects it); `<script>`, `PHISH https://…`, `__proto__`, `constructor`, a capital or
  an override, and repeated keys preset nothing. The query text appears in the page only inside Next's own router payload,
  URL-encoded in a JSON string (true of any page with a query), never as text. The email's «Κατηγορία» comes from the
  taxonomy.

### Under the site password, by stage and language

- **Review stage**, bare `next start`, password on (`gated2.txt`): `/contact`, `/en/contact`, a collection page and an
  English product page: without the password 401; with it, scripted and no-script both «sent». My 22 earlier bypass
  attempts (escaped paths, file paths, `/api`, `x-middleware-subrequest`, HTTP/1.0 without Host, a wrong password): all
  refused; the right password sent (`gated.txt`).
- **Production stage: not run, because the content does not allow it.** `SITE_STAGE=production npm run build` fails:
  «"review": the production stage serves the site only when its record is published (gate-published)»
  (`build-production.log`). Every record in `content/` is `review`, and I change no file. Read, not run: in production the
  resolver (`components/prototype/enquiry-pages.ts`) uses the same getters as the pages, so an item or page the stage
  hides answers «unknownItem» or «refused», as its page answers Not found; the password and the action code do not depend
  on the stage. This must be checked once the owner's records are published.

### New risk in the fixes

Nothing serious. Three small things: the per-network limit can be used to close the form to a carrier's NAT range
(above); the no-script form on record pages now depends on the browser sending a Referer; and a configurator query with
unknown values is named as a default selection. The merge brought the stage guard (a server whose stage differs from its
build refuses to serve) and the production gate (above), both of which worked as stated.

### Verdict on df2bf3e

**Merge.** Every finding is closed, or closed as far as the design allows with the owner's choice recorded (1 and 3).
Worth doing after the merge, smallest first: (1) render the page's path as a hidden `page` input so the no-script form
does not depend on the Referer; (2) de-duplicate attached items; (3) refuse a configurator query whose values the data
does not hold; (4) count only valid requests in the per-network window, or raise it; (5) rename `--tunnel` at integration.
Before launch, as before: the staging checklist above, and the production stage checked with the owner's published
records.

### For `DECISIONS.md` (addition)

- **Re-check of the enquiries fixes (`df2bf3e`, 2026-11-21).** The reviewer reran every demonstration on a production
  build of the review stage: findings 2, 4, 5, 6, 7 and notes 9, 10, 11 closed; 1 and 3 closed as recommended (the warning
  and the documented `--tunnel`; one token one message and a per-network limit, the site cap remaining the owner's accepted
  risk). No visitor word reaches the email outside the five typed fields. Verdict: merge. Small follow-ups: the page's path
  as a hidden field for the no-script form, de-duplicated items, configurator queries refused when the data lacks a value,
  the per-network window counting only valid requests. The production stage was not exercised: the content holds no
  published record.

## Second re-check (c759f5e)

Same reviewer, same rules. My worktree is detached at `c759f5e`; I changed no file of the repository. One production
build of the review stage under the lock (pass). Attacks ran against a bare `next start` on 3700 with my STARTTLS mail
server on 3712, with and without the site password; results in `/home/claude/round17/shots/review-enquiries/recheck2/`
(scripts in `kit/`). The mutation check and the resolver probe ran in a scratch copy outside every worktree
(`/home/claude/round17/shots/review-enquiries/scratch-c759/`, from `git archive c759f5e`). Every process of mine was
stopped by PID after checking its working directory.

### Each commit

| Commit | Status | Evidence |
| --- | --- | --- |
| `7025409` hidden `page` field | **Holds** | `c759-items.txt` A: the field can name any page the stage serves, and nothing else. Seed slug, `/kitchens/…`, a query, a fragment, a Cyrillic letter, 301 characters, the field twice: refused. No field, or Contact, with the page's own item: `unknownItem`. `noref.txt`: without scripts and without a Referer a collection page now sends (on `df2bf3e` it gave `unknownItem`). |
| `4e5b1c5` de-duplication | **Holds** | 50 copies listed once; 51 refused (every copy counts). Greek and English pages of one record, the page item with saved copies of it, and a tile selection with its keys in two orders: listed once each. A bad item among copies, first or last: `unknownItem` for the whole request, so dropping copies cannot hide a refused item or change which item is named. |
| `466da93` exact configurator queries | **Holds** | A partial or invented query names nothing (`f2.txt`: the two Itaca cases now `unknownItem`). Selections saved by the live Itaca and Octo X pages in Chrome (`cfg-chrome.mjs`) still send, Greek and English, as saved or as choice items (`c759-real-selections.txt`). |
| `7b59df5` limiter | **Holds** | `limits-c759.txt`: 20 parallel valid messages from one /24, each with its own token: 10 sent, 10 limited, and a 21st neighbour limited. One address's 7 refused requests: limited after 5, and its neighbour still sends. One address, 7 valid messages: 5 sent. Then 14 networks bring the site to 30 and a real visitor gets «busy». A token answered «busy» stays unspent and gets «busy» again; it would send once, when room opens. Network grouping on sent messages: IPv4-mapped IPv6 (decimal and hex mixed) and 11 /64s of one /48 each give 10 sent, then limited. `peek` returns what `hit` would (the same `counted` plus one), stores nothing; `full`, the token and `sending` run with no `await` between them. |
| `8f39ff0` tile selection address | **Holds** | The live Kore band saves `/collections/kronos-kore?col=kaolin&sur=natural`. |
| `c759f5e` tile selection named from data | **Holds** | Probe over every collection: 125 colour × surface pairs named, none that the band strikes through, no withheld code (PV042, PV057 are not in the record at all), every word the record's. Through the site: a struck pair, a colour of another collection, a tile query on a product page or on Itaca's page, a key twice: `unknownItem`; an empty value: refused. In Chrome, two saved tile items whose stored name, brand and selection were mine (a URL, markup, «PHISH»): the email and the notice carry only the record's words (`saved-tile-chrome.txt`). |

### Is naming a different real page a problem?

No. With the hidden field a visitor can make the email say «Σχετικά με: Florim SensiTerre, Σελίδα: …/collections/florim-sensiterre»
while he wrote from Contact. That is the same as opening that page and writing from it; the words and the address are the
site's, and only pages the stage serves can be named (in the review stage that includes the four flagged Treemme
products, whose pages are served too).

### Do the new tests bite?

In the scratch copy, one loosening at a time, against 16 related test files (273 tests; `recheck/mutations.txt`):
an unknown colour taking the first colour, a struck-through pair named (two ways), a repeated key, an extra key, Itaca or
Octo X falling back to defaults, no de-duplication, a send not counted in the network, `full` ignoring the network, `peek`
always saying room, the token taken before the windows are looked at, and the form writing no `page` field: **12 of 13
caught** (1 to 22 failing tests each). **Not guarded:** dropping the "this collection shows a band" check in
`exactTileSelection`. With today's content it changes nothing (the probe names the same 125 pairs either way), so it is
a latent gap, not a live one; one test on a collection whose page has no band would close it.

### Earlier demonstrations rerun

Findings 2 and 7 (`f2.txt`): the same outcomes as on `df2bf3e`, apart from the two expected changes above (Pierre Vive is
now a record; a partial Itaca query is refused). Finding 3 (`f3` output): the token race still sends once of 20; a forged
well-formed token is still renewed (counted per address, as a page load would give one); 34 messages from 34 /24s with
their own page loads: 28 sent and 2 earlier = 30, then «busy» for a real visitor. Refused requests no longer count in a
network, by design. 15,000 requests from 15,000 /48s: 229 to 473 MB resident, as before.

### New risk

None found. What a sender can do is unchanged: one address sends 5 messages in 10 minutes; one /24 or /48 sends 10 an
hour; three networks fill the site's 30 an hour and the form answers «busy» to everyone until the window turns. Closing
a /24 to its neighbours now costs the attacker 10 delivered messages, where on `df2bf3e` ten refused requests did it.

### Not exercised

The production stage (the content still holds no published record, so the build refuses it, as on `df2bf3e`); `npm run
serve` and the reverse proxy (unchanged by these commits); a real mail provider; Firefox and WebKit; the full test suite
(I ran only the 16 related files).

### Verdict on c759f5e's enquiry code

**Merge.** One optional follow-up: a test for a collection whose page shows no range band.

### For `DECISIONS.md`

- **Second security re-check (`c759f5e`, 2026-11-21).** The page's address is the form's own hidden field (no Referer);
  repeated items are listed once; configurator and tile selections are named only when their data holds every value as
  given, and a pair the band strikes through names nothing; the network window counts only messages sent and is looked at
  before the token is taken. The reviewer attacked each on a production build: nothing of the visitor's words reached the
  email, no withheld code or struck pair was named, 20 parallel messages from one /24 sent exactly 10, and the
  mutation check caught 12 of 13 loosenings (the band check is not guarded; it changes nothing with today's content).
  Verdict: merge. Not exercised: the production stage, which the content does not yet allow.
