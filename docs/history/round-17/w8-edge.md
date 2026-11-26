# Wave 8 · Edge: the proxy, the environment and the owner's scripts — report

*Saved by the orchestrator from the agent's hand-back: the environment refused report files from this agent. The evidence (logs, header captures, the Chrome config) is in `/home/claude/round17/w8-edge/`.*

Branch `round-17/w8-edge` in `/home/claude/wt/w2-enquiries`, from `c7015f2`, port 3422. There are 10 commits, one per finding. Nothing was pushed and `git status` is clean. No server is left running, `.next/cache` is deleted, and the scratch key and password are deleted.

## 1. What I did

| Finding | Commit | What settles it |
|---|---|---|
| CD-12 | `d417e5e` | `npm run start` and `npm run proto` now run `next start -H localhost`. `review-site.bat` inherits this through `call npm run start`; only its comments changed. |
| CD-05 | `e88db4e` | `engines` is now `>=22.18.0 <23` in `package.json`, and `npm install --package-lock-only` changed only the lock's root `engines` line. The outline's step 2 and the `.bat` comment say the same. |
| CD-07 | `61b6ce3` | The key only. It is in `.env.example` with how to make it, and in outline steps 4 and 7. `lib/env.ts` checks its form (32 bytes in base64), never prints it, and keeps it out of `Env`. `ENV_NAMES` is exported, and a test holds `.env.example` to it. The visitor notice is not built: it is question 1. |
| RD-18 | `1114618` | `@next/env` 16.4.6 is in `dependencies`. The lock gained one root line (`npm ls`: top-level, next's copy deduped). |
| BR-11 | `86b4719` | A dotted address that is no file gets «Not Found» from `proxy.ts`: 9 bytes of plain text, `no-store`, file policy, no page rendered. This is what the visitor sees. |
| BR-21 | `d549e21` | Header rules give the file policy to `/_next/static/*`, the optimizer, `robots.txt` and `sitemap.xml`. The proxy's own 400s for file addresses carry it too. |
| BR-20 | `6c1fd1d` | The site gate now answers ten wrong passwords 401, then 429, like the API and the guide. The front proxy of `npm run serve` answers TRACE 501. The Methods bullet of `docs/agent-api.md` is corrected (PROPFIND gets a bare 400 from Next.js). |
| RD-23 | `e3da222` | `public/categories/credits.json` is now `components/prototype/category-credits.json`, and its readers and the fetch script follow it. A test holds `public/` to pictures and documents only. |
| BR-26 | `ca2d5f7` | The email writes each attached item at its Greek address (`SitePage.key`). The «Σελίδα» line keeps the visitor's own page. |
| CD-06 | `ffaf8e2` | `/healthz` answers 200 «ok», or 503 with one line saying why. It covers the environment, the stage against the build, and the content check the pages run. It is answered before the site password, computed once per process, and logged once. The runbook step is in outline step 12. |

**Changes outside my files** (each the smallest possible):
- `scripts/lib/serve/front-proxy.ts` (Publish): the TRACE refusal.
- `docs/agent-api.md` (Publish): the Methods bullet only.
- `components/prototype/categories.ts` and `CreditsView.tsx` (Catalogue): the credits file's name only.
- `tests/prototype/credits-view.test.tsx` and `category-photos.test.ts`: the import path.
- `scripts/fetch-category-photos.ts`: where it writes the credits.
- `tests/e2e/enquiry.spec.ts`: four expectations now ask for Greek addresses (BR-26).
- `docs/round-17/readiness.md`: deployment outline steps 2, 4, 7 and 12.

New files: `lib/security/health.ts`, nine test files, and one test helper. No message keys were added.

**The `.bat` lines that changed** (`review-site.bat`; `push-to-github.bat` is untouched):
- Line 3 now reads «It needs Node.js 22, version 22.18 or later».
- Old line 4 became two lines: «Only this computer can open it: npm run start listens on localhost, so no other computer on the network can.» and «With no .env.local there is no password, and every form says that nothing was sent.»
- All three are `rem` comments with no `% & | < > ^ !`, so cmd skips them.
- No command line changed. `:build` is reached by name, so the extra line moves nothing.
- CRLF is kept: `file` reports CRLF, and a test checks every line of both `.bat` files.

## 2. How I checked it

**Final checks**, all on the final tree, all passing:
- `npm run lint`: exit 0.
- `npm run typecheck`: exit 0.
- Whole unit suite (under the lock): 341 files, 4,978 passed, 8 skipped.
- `npm run content:check`: 429 files, no problems.
- `npm run build` (under the lock): 1,026 pages, the same 4 warnings as the baseline.
- `npm run verify`: 4 of 4; 898 pages served, 846 record pages, 38,374 links.
- Chrome suite, with my own config (`/home/claude/round17/w8-edge/pw.edge.config.mjs`, channel chrome, projects chromium and controls): 417 passed, 2 skipped, 0 failed.
  - It ran in three phases on 3422 alone, because three specs start their own servers: main 384, enquiry 32, side 1.
  - The 2 skipped tests are `ds-preview-off.spec.ts`, which runs only against a build with the preview route off.

**Measured on builds of `c7015f2` (before) and of my branch (after):**
- **Headers of 35 kinds of answer** (`headers-before.txt`, `headers-after.txt`, `headers-compare.txt`): 17 kinds differ, each as intended, and none is less strict. HSTS, nosniff, X-Frame-Options, COOP/CORP, Permissions-Policy and Referrer-Policy are unchanged on every kind.

| Kind of answer | Before | After |
|---|---|---|
| Dotted addresses that are no file (`/favicon.ico`, `/.env.local`, `/wp-login.php`, `/package.json`, `/a.b/c`, `/favicon%2Eico`) | 404, 206,671–206,681 B HTML, page policy | 404, 9 B text, file policy, `no-store` |
| `/categories/credits.json` | 200, 2,373 B JSON | 404 |
| Static script and style | no policy | file policy |
| Missing static file | 404 HTML, no policy | same page, file policy |
| Optimizer refused and optimizer 404 | no policy | file policy |
| `robots.txt`, `sitemap.xml` | no policy | file policy |
| Proxy 400 for an escaped file address | no policy | file policy |
| `/healthz` | the 206 KB Not found page | 200 «ok», 2 B, `default-src 'none'; frame-ancestors 'none'`, `no-store` |
| Pages, pictures, the font, the API, redirects | — | unchanged |
| The optimizer's 200 | its own policy | unchanged |
| TRACE on a bare `next start` | 500 | still 500 (the refusal lives in `npm run serve`'s front) |

- **Behind the password** (`gate-before/after.txt`): wrong passwords went from nine 401s then 429, to ten 401s then 429. `/healthz` went from 401 to 200. Everything else is identical.
- **CD-12** (`cd12-before/after.txt`): before, the network address 192.0.2.2:3422 answered 200. After, it refuses the connection, while localhost and 127.0.0.1 answer 200, and Home answers 200 (280 KB, no redirect).
- **CD-07**: the enquiry action's id was `607ddd8054c276d3e5c88ad21131f931c1963be399` in both builds. Each build used one scratch key and had `.next/cache` deleted.
- **CD-06** (`health-live.txt`), three live states:
  - As built: 200 «ok».
  - One truncated record: `/healthz` 503 «unavailable: the content fails its check»; `/`, `/contact` and `/en/contact` 500; `robots.txt` and a photograph still 200. One «health:» line appears in the log, and `content/` was restored.
  - Stage mismatch: Next.js answers every address 500 before the proxy runs, `/healthz` included, so an alert on anything but 200 still fires.
- The proxy bundle has the build's switch inlined (`SITE_STAGE:"",DS_PREVIEW:""`). Its chunk grew from 377,826 to 411,635 bytes.

## 3. Not verified

- **Windows 11.** No `.bat` file was run. Not seen: how `-H localhost` resolves there (usually `::1`), and the firewall prompt.
- **Node 22.18.0.** Fetching that Node.js from the npm registry was refused to me, and I did not work around it. The new floor rests on wave 7's measurement (22.17.0 fails, 22.18.0 passes `content:check`). Only 22.23.5 was run here.
- **`npm run serve` end to end** (it needs three ports). The TRACE refusal was tested with the front proxy and a stand-in server.
- **Not run:** nginx or Caddy, a real uptime service, a real host, the production stage with published records, a real mail server, Firefox, WebKit.
- **Not measured:** the health check's cost at ten times the catalogue (estimate below).

## 4. Choices made on the owner's behalf

- **CD-12**: I changed `start` itself rather than only the `.bat`, so every caller (the `.bat`, Playwright) binds localhost. It is "localhost" rather than 127.0.0.1, for the reason `backend.ts` gives.
- **CD-07**: the key must be exactly 32 bytes; Next.js would also accept 16 or 24. It is optional in every stage: requiring it at the production stage would break other tracks' production tests, so the outline makes it a deployment step instead.
- **BR-11**: the body is «Not Found», the status's own words, like the proxy's existing «Bad Request». «Not a page» means any dot in the path, which the slug rule guarantees. `/.well-known/*` gets it too; ACME challenges must be served by nginx or Caddy.
- **BR-21**: I used header rules instead of the proposed plain 404 from the proxy. That means no disk look-up per request and no knowledge of the build's folder layout in the proxy. A missing build file still gets Next.js's 8 KB page, now inert under the file policy.
- **BR-20**: the gate was aligned to the API and the guide, not the reverse. TRACE gets 501, because no resource supports it, so no `Allow` header is owed.
- **RD-23**: the new name and place, `components/prototype/category-credits.json`.
- **CD-06**: the address `/healthz`; answered before the password; up or down plus a one-line reason; once per process; checked inside the process. Its cost is one more content check per server process: 0.56–0.72 s of CPU here (3.7 s with a cold disk), and an estimated 3–4 s at ten times the catalogue, on CD-19's ratio. The seam to move it is `healthDepsAt().contentProblems`.

## 5. Questions for the owner

1. **CD-07: what a visitor reads when the form's action is not recognised.** With the fixed key this happens only if the key changes or the action is renamed.
   - **A (recommended):** a notice of its own. Title as now («Το αίτημα δεν στάλθηκε.» / "Your enquiry was not sent."), then:
     - el: «Η σελίδα άλλαξε από τότε που την ανοίξατε. Αντιγράψτε το μήνυμά σας, ανανεώστε τη σελίδα και στείλτε το ξανά.»
     - en: "The page has changed since you opened it. Copy your message, reload the page and send it again."
   - B: keep today's mail-server notice, which is untrue in this case.
   - C: like A, and the form keeps what was typed through the reload.
   - Building A or C means changing `components/ds/EnquiryForm/useLiveEnquiryForm.ts`, which is not this track's file.
2. **CD-12: opening the review copy from a phone or another computer.** This no longer works.
   - **A (recommended):** keep it this computer only.
   - B: a second `.bat` that serves the network only when a site password is set.
   - C: back to every address.
3. **CD-06: `/healthz` answers without the site password.**
   - **A (recommended):** keep it that way, so the uptime service holds no password.
   - B: put it behind the password until launch.
   - Also needed from you: which uptime service, and who receives the alert.
4. **CD-05: npm only warns when Node.js is outside the range.**
   - **A (recommended):** leave the warning.
   - B: make npm refuse to install (`engine-strict` in a project `.npmrc`).
5. **BR-26: the email's «Σελίδα» line.**
   - **A (recommended):** keep the visitor's own page, beside «Γλώσσα της σελίδας».
   - B: the Greek address there too.

**Runbook step for CD-06** (also in outline step 12):
- An uptime service asks `https://<domain>/healthz` every minute and alerts the owner on anything but 200.
- Before every restart, and after any hand edit, restore or digest on the server: run `npm run content:check -- --stage=production`, and restart only when it prints no problems.
- When the alert fires:
  1. Run `journalctl -u <service> -n 100` and find the «health: the server answers no page: …» line.
  2. Run the same content check.
  3. Fix or restore the file it names (or run `npm run agent:revert` if a publish caused it).
  4. Run the check again until it is clean.
  5. Restart the service.
  6. Confirm `/healthz` answers 200.

## 6. Found outside my task

- The comment on `NEXT_NOT_FOUND_STYLE_HASH` in `lib/security/headers.ts` still speaks of "the Greek-only prototype".
- `proxy.ts` still re-reads an invalid `content/site/redirects.json` on every request.
- `scripts/lib/serve/smoke.ts` could also ask `/healthz` before switching to a new process (Publish's file).
- Three end-to-end specs start servers of their own on 3101–3103 by default, so the suite cannot run on one port without being split.
- The favicon exception in `ds-preview-saved.spec.ts` is still needed until R-54.

## 7. For DECISIONS.md

### The edge: the proxy, the environment and the owner's scripts (round 17, wave 8, 2026-11-22)

- **The owner's word.** The cleanup, on his answers of 18:47–18:52 (`docs/round-17/owner-answers-cleanup.md`). For CD-06: "Keep refusing to serve bad content; add an alert and a step in the runbook". This track's other findings were class FIX.
- **What changed** (`round-17/w8-edge`):
  - The review copy serves this computer only (CD-12, `d417e5e`).
  - Node `>=22.18.0 <23` (CD-05, `e88db4e`).
  - One Server Actions key for every build, from the environment file (CD-07, `61b6ce3`): two builds made with one key gave the enquiry action the same id.
  - `@next/env` is listed (RD-18, `1114618`).
  - A dotted address that is no file answers «Not Found» in 9 bytes instead of the 207 KB page (BR-11, `86b4719`).
  - Every file answer carries a policy (BR-21, `d549e21`).
  - The password's lock-out counts as the API's; `npm run serve` answers TRACE 501; the guide corrected (BR-20, `6c1fd1d`).
  - The category credits leave `public/` (RD-23, `e3da222`).
  - Attached items are written at their Greek address in the email (BR-26, `ca2d5f7`).
  - `/healthz`, the alert and the runbook step (CD-06, `ffaf8e2`).
- **Checked.** Lint, type check, unit suite (341 files, 4,978 passed, 8 skipped), `content:check`, build, `verify` (4 of 4) and the Chrome suite (417 passed, 2 skipped). The headers of 35 kinds of answer before and after: 17 differ, none less strict. `/healthz` in three live states.
- **Not checked.** Windows, Node 22.18.0 itself, `npm run serve` end to end, nginx or Caddy, an uptime service, Firefox and WebKit.
- **Open.** The notice for an unrecognised action (CD-07); the review copy on another device (CD-12); `/healthz` without the password (CD-06); npm refusing an older Node.js (CD-05); the «Σελίδα» line of the email (BR-26).
