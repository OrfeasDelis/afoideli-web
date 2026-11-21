# Round 17, wave 2 · Enquiries track: the forms send

Branch `round-17/w2-enquiries` in `/home/claude/wt/w2-enquiries`, from `b880a47`. 7 commits, nothing pushed, worktree
clean. Port 3600 (3601 and 3602 were used briefly as `npm run serve`'s two server processes and by
`tests/e2e/enquiry.spec.ts`'s own server). Every server of mine and the fake mailbox are stopped. Screenshots are in
`/home/claude/round17/shots/w2-enquiries/`. Scripts and logs (outside the repository) are in
`/home/claude/round17/tools-enquiries/`.

## 1. What I did

Oldest first. No commit carries an attribution line.

| Commit | Item | What changed |
|---|---|---|
| `43700e4` | D-04, R-26 (items 1 and 2, server side) | `lib/mail/`: a small SMTP client, the message builder, the form's rules, the request reader, the form token, the limits, and `handleEnquiry`. Mail settings in `lib/env.ts` and `.env.example`. The Server Action `components/prototype/enquiry-action.ts`. |
| `a4484a8` | R-26 (items 1 and 2, form side) | Every form of the site posts to the action, with or without the page's scripts. It checks the same rules in the browser. It shows the true result: sent, not sent (with the phones and the email address), or not set up. |
| `3f88091` | R-27 | Contact attaches each saved item as a removable chip. The email lists each one with its page. The false comment in `Shortlist.tsx` is corrected. On the site's pages the empty list names the «+» and «Προσθήκη στη λίστα επιλογών». |
| `f44913c` | A-06 | The compact band on collection, product, kitchen and brand pages, in the new `styles/floor-bath/enquiry.css`. |
| `6ea90b5` | A-27 | Contact lists each showroom once: its name as the link to its page, its address, its phones. |
| `d2c34a8` | R-34, R-35 | The consent sentence is a content field (`site/settings.json`, `enquiry.consent`) in both languages, marked `[PLACEHOLDER]`. The Privacy page is an optional page record (`content/pages/privacy.json`). It is shown and linked only once it holds text. |
| `37c1ac4` | Test for R-26, R-34 | A direct test of `components/prototype/enquiry-live.ts`. I wrote it after `d2c34a8`. Commits are never amended here, so it stands alone. |

**Why items 1 and 2 are split by layer, not by item.** Sending and the security boundary share the same files. For
example, `lib/mail/rules.ts` holds the rules both the form and the server apply. So the first commit holds all of the
server: sending, validation, limits, honeypot, token, header safety and logging. The second holds all of the forms.

**How a request travels.** The form posts to a Server Action, not to a route under `/api`. So the site password covers
it: `proxy.ts` leaves `/api` to its own keys. The action checks the following, in order:

1. The client address's limit. Every request counts.
2. The data read by the form's rules. A request the form cannot make is refused whole.
3. The honeypot and the form token: refused if sent sooner than 3 s after the page was served, expired after 24 h.
4. The fields. A broken rule goes back to the form, which names the field and how to fix it.
5. No mail settings: nothing is sent, and the form says so.
6. The site-wide limit on messages.
7. One email, to the settings' addresses only.

A request is reported "sent" only after the mail server answers 250 to the data. Nothing is written to disk. The only
log line is a failure, by stage and code, for example `enquiry: not sent: the mail server failed at message (554)`.

**The SMTP client, and why no dependency.** The client is `lib/mail/smtp.ts`, 378 lines. I did not add nodemailer or
any other package:
- The job is narrow: one plain-text message to one account.
- The site's dependency list and its audit stay as they were.
- Every path runs in the unit suite against a fake server.
- No library can log an address.

What it does:
- TLS is verified, at 1.2 or later. STARTTLS is required when asked for.
- Bytes sent before the STARTTLS handshake are refused (CVE-2011-0411).
- Credentials never travel without TLS, except to a relay on this machine.
- A command with CR or LF is refused.
- The data is dot-stuffed.
- Replies have size limits, and every reply has a time limit. The whole exchange has a deadline.

The cost: protocol code to maintain, and only AUTH PLAIN and LOGIN, no OAuth2. See questions, Q1.

**The settings (all from the environment, validated in `lib/env.ts`, documented in `.env.example` without values):**
- `SMTP_HOST`, `SMTP_PORT` (465 by default) and `SMTP_SECURITY` (`tls`, `starttls` or `none`; `none` is allowed only
  for a loopback host).
- `SMTP_USER` and `SMTP_PASSWORD`, set together or not at all.
- `ENQUIRY_FROM`: a bare address.
- `ENQUIRY_TO`: up to five addresses.

With `SMTP_HOST` set, the last two are required. The mail settings are never echoed in errors.

**Two emails as the fake transport received them** (decoded from base64. The address the site gave was
`http://localhost:3600`).

From Contact, Greek page, with the saved list attached (`mailbox/6.eml`, 2,317 bytes):

```
From: "Ιστότοπος Αφοί Δελή Ε.Ε." <site@afoideli.test>
To: owner@afoideli.test
Reply-To: visitor@example.com
Subject: Αίτημα από τον ιστότοπο: Δείγματα

Νέο αίτημα από τον ιστότοπο

Αίτημα: Δείγματα
Σελίδα: http://localhost:3600/contact
Από τη λίστα επιλογών:
- Ceramica Cielo Back to wall one hole bidet (http://localhost:3600/products/ceramica-cielo-enjoy-ejbi)
- Kronos Kore (http://localhost:3600/collections/kronos-kore)
Showroom: Κολωνάκι
Είστε: Αρχιτέκτονας ή διακοσμητής

Ονοματεπώνυμο: Νίκος Παπαδόπουλος-Δοκιμή
Email: visitor@example.com
Τηλέφωνο: +30 210 000 0000
Περιοχή έργου: Χαλάνδρι

Μήνυμα:
Καλησπέρα σας,
θα ήθελα δείγματα για ένα μπάνιο 6 m², αν γίνεται και στις δύο αποχρώσεις.

Ευχαριστώ.

Γλώσσα της σελίδας: Ελληνικά
Συγκατάθεση: επέλεξε το πλαίσιο «[PLACEHOLDER] Συμφωνώ να χρησιμοποιηθούν τα στοιχεία μου για την απάντηση στο αίτημα.»
Ελήφθη: 21 Νοεμβρίου 2026 στις 01:41 (ώρα Ελλάδας)

Η απάντηση σε αυτό το μήνυμα πηγαίνει στο visitor@example.com.
```

From a product's compact band, English page (`mailbox/5.eml`):

```
Subject: Αίτημα από τον ιστότοπο: Πληροφορίες

Νέο αίτημα από τον ιστότοπο

Αίτημα: Πληροφορίες
Σχετικά με: 24028436
Σελίδα: http://localhost:3600/en/products/fantini-nostromo-24028436
Showroom: Όποιο εξυπηρετεί
Είστε: Ιδιώτης

Ονοματεπώνυμο: Jane Test
Email: visitor@example.com
Τηλέφωνο: —
Περιοχή έργου: —

Μήνυμα:
Hello,
please tell me more about this mixer.

Γλώσσα της σελίδας: Αγγλικά
Συγκατάθεση: επέλεξε το πλαίσιο «[PLACEHOLDER] I agree that AFOI DELI may use these details to answer my enquiry.»
Ελήφθη: 21 Νοεμβρίου 2026 στις 01:39 (ώρα Ελλάδας)

Η απάντηση σε αυτό το μήνυμα πηγαίνει στο visitor@example.com.
```

How the headers are written on the wire:
- The From name and the Subject are RFC 2047 encoded words, folded to 78 characters.
- The body is base64 UTF-8 text.
- `Date` is in UTC.

The body's words come from the Greek form's own labels (`messages/el.json`, `tpl.enquiryForm`). The visitor's words
are sent as typed. A line with no value shows «—».

**Message keys added.** These are the same 21 keys in `el.json` and `en.json`, all under `site.enquiry`, placed after
`site.contactPage`: `trapLabel`, `offNote`, `sentTitle`, `sentPlain`, `sentType`, `sentAbout`, `notSentTitle`,
`unconfigured`, `failed`, `refused`, `limited`, `busy`, `early`, `expired`, `contactUs`, `errorType`, `errorLong`,
`errorCharacters`, `errorChoice`, `itemsLeftOut`, `listEmpty`. No key was removed or changed. The footer's privacy link
uses the existing `ds.privacy`.

**Changes outside my files.** In each case nothing else would do:
- `lib/env.ts` (Catalogue): +92 −1, the mail settings, as the task asked. `tests/lib/env.test.ts`: +2.
- `.env.example`: +18 −1.
- `components/prototype/Shell.tsx` (Catalogue): +8 −4. It wraps `{children}` in `EnquirySiteProvider`, reads the
  Privacy page and passes its link to the footer.
- `components/prototype/shell-data.ts` (Catalogue): +11 −2, the footer's privacy link.
- New in `components/prototype/` (Catalogue's folder): `PrivacyView.tsx` (36 lines), and the route
  `app/[locale]/(site)/privacy/page.tsx` (31 lines).
- Content layer (Records, Catalogue):
  - `lib/content/constants.ts`: +10 −1. `privacy` is added to `PAGE_KEYS`, with `OPTIONAL_PAGE_KEYS` and `PRIVACY_MARKER`.
  - `lib/content/sources/load.ts`: +3 −3.
  - `lib/content/schemas/pages.ts`: +11. `schemas/index.ts`: +5 −2. `schemas/site.ts`: +14 −1, the consent sentence
    with exactly one `{privacy}`.
  - `lib/content/views.ts`: +8. `resolve/pages.ts`: +8 −2. `resolve/indexes.ts`: +7 −1. `routes.ts`: +1.
  - `lib/agent-api/schema-doc.ts`: +3 −1.
- Content (Records): `content/site/settings.json` +6 (`enquiry.consent`), and the new `content/pages/privacy.json`
  (a placeholder title, no sections).
- Tests in other tracks' areas: `tests/content/fixtures.ts` +2, `routes.test.ts` +1, `seed.test.ts` +3 −2,
  `tests/e2e/english.spec.ts` +7 −3 (the form's new markup).

## 2. How I checked it

Commands, on the final commit `37c1ac4` unless I name another. Each heavy job ran under `flock -w 1800 /tmp/r17-heavy.lock`.

- `npm run lint` (eslint and stylelint): pass.
- `npm run typecheck`: pass.
- `npx vitest run`, the whole suite: 244 files, 3,986 passed, 8 skipped, 214 s.
- Coverage of the files I wrote or changed (targeted run on `d2c34a8`): 96.11% statements, 88.47% branches, 95.65%
  functions, 96.95% lines. `enquiry-live.ts` was at 33% in that run. `37c1ac4`'s test covers it at 100%.
- `npm run content:check`: 287 files, no problems (stage: review).
- `npm run audit`: 0 vulnerabilities. No dependency was added.
- `npm run build` on `d2c34a8`: pass, 723 static pages. There are 4 Turbopack warnings from
  `lib/content/sources/files.ts`, as before my work. `37c1ac4` adds only a test file.
- End-to-end in Chrome, the whole suite: 320 tests, 312 passed, 6 failed, 2 skipped, 14.7 min. I used my own config,
  Chrome only, against `d2c34a8`'s build. The 6 failures are the six `DECISIONS.md` lists for the merged base:
  - 4 in `ds-preview-saved.spec.ts`, from Chrome's `favicon.ico` 404 in the console;
  - 2 in `global-styles.spec.ts` (`.ad-wrap` margin tokens; drawers and toast waiting for every animation).

  My 8 tests in `tests/e2e/enquiry.spec.ts` pass:
  - a Greek and an English page each send one Greek email;
  - a refused send;
  - sending without scripts;
  - a field refused without scripts;
  - the saved list on Contact;
  - the compact band and the head's link;
  - the band without scripts.

  `english.spec.ts` passes.
- The unit tests run the handler with a fake transport. They cover:
  - the exact message for a known request, from a Greek page and from an English page;
  - each refusal the task names: a bad address, a line break in the name or in the address (the `Bcc:` injection), an
    over-long message, missing consent, the honeypot, a request that comes too fast, too many from one address, too
    many for the site;
  - also a direction override, a control character, a choice the form does not offer, and a file where text belongs;
  - a mail server failure, with the log line checked for no visitor words;
  - no settings;
  - recipients taken only from the settings.

  `tests/mail/smtp.test.ts` runs the client against `tests/fixtures/fake-smtp.ts`. It covers dot-stuffing, AUTH,
  refusals, silence and STARTTLS injection.
- Manual TLS check. I used a local TLS server with a certificate made for the test and trusted for the run. Implicit TLS
  sent, and so did STARTTLS. Three cases were refused: a host-name mismatch, an untrusted certificate, and a server not
  offering STARTTLS.
- **Behind `npm run serve` and the site password.** I ran `node scripts/serve.ts --port=3600 --backends=3601,3602`,
  with a random password digest and a data folder in `/tmp`, in Chrome with HTTP credentials:
  - with scripts, a product band sent in Greek;
  - without scripts, Contact sent in English;
  - three requests sent too fast were refused as too early;
  - the sixth request from this machine was refused as too many, though every request carried a different forged
    `X-Forwarded-For`. So the front proxy sets the address itself.

  Without the password the site answers 401. With it, 200. The logs of both runs hold no name, address or message.
- axe-core (tags wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa) on the forms: 32 checks, 0 violations. I checked:
  - a tap sheet's band (product 24028436) closed, open and with errors;
  - a tile collection's band (Kronos Kore) closed, open and with errors;
  - Contact, open and with errors;
  - each in Greek and English, at 1440 and 390.
- Pages I looked at, each in Greek and English at 1440 and 390, on the final build:
  - the compact band closed and open on a tap sheet (`tap-band-*`) and a tile collection (`tile-band-*`);
  - the form's errors (`state-errors-*`);
  - sent (`state-sent-*`) and refused by the mail server (`state-failed-*`);
  - Contact with a saved list of two attached (`contact-saved-*`).

  Also at 1440 only, in both languages:
  - Contact sent (`contact-sent-*`);
  - the gated runs (`gated-*`).

  Earlier in the work I looked at:
  - Contact's showroom column (`contact-showrooms-*`);
  - the Privacy page, footer link and consent link (`privacy-*`, `footer-privacy-*`, `consent-linked-*`), with a
    temporary notice that I reverted;
  - arriving from the head's link (`arrive-*`).
- Band heights. Closed: 316px at 1440 (target ~300px), and 485px (Greek) or 472px (English) at 390. Open: 939px at
  1440, and 1400 or 1387px at 390. No horizontal overflow.

## 3. Not verified

- **A real mail server.** Only the fake transport and a local TLS server were used.
- **Delivery** to a real inbox, spam filing, **SPF, DKIM** and DMARC alignment for `ENQUIRY_FROM`.
- **A real provider's sign-in.** The client does AUTH PLAIN and LOGIN only, with no OAuth2 (XOAUTH2). This matters
  for Microsoft 365. Microsoft's current timeline:
  - until the end of December 2026, Basic authentication for SMTP AUTH is unchanged;
  - after that, it is off by default for existing tenants, though an administrator can turn it back on;
  - new tenants get OAuth only by default;
  - Microsoft will announce the final removal date in the second half of 2027.

  Source: [Updated Exchange Online SMTP AUTH Basic Authentication deprecation timeline](https://techcommunity.microsoft.com/blog/Exchange/updated-exchange-online-smtp-auth-basic-authentication-deprecation-timeline/4489835).
  I checked no other provider.
- **TLS against a real provider's certificate chain.**
- **The form behind the site password and the front proxy** was checked on this machine only (section 2). Not checked:
  `--tunnel`, a real reverse proxy or CDN, and a real domain over HTTPS.
- What an open form does when `npm run serve` switches server processes after a publish. Unit tests show a token from
  another process reads as expired and the answer carries a new token. I did not run a real publish switch.
- The limits under concurrent load, and across several server processes. They are in memory, per process.
- Firefox and WebKit: not run.
- Screen readers: not run (axe only). Real phones: not used. 390 is Chrome's viewport.
- My branch merged with the other wave 2 branches: not done. A dry-run merge shows conflicts with Catalogue (section 6).
- `next dev`: not used for checks, because client components do not hydrate in dev here (section 6).

## 4. Choices I made on the owner's behalf

1. **My own SMTP client, no new package** (reasons in section 1).
2. **The email.**
   - Plain text, in Greek whatever the page's language.
   - The visitor's words as typed.
   - The consent sentence quoted as the visitor read it, in that language.
   - The time in Athens time.
3. **Headers carry nothing typed by a visitor except the Reply-To address**, which is validated, a bare address. The
   subject is «Αίτημα από τον ιστότοπο: <type>». The From name is «Ιστότοπος» and the company name from content. The
   recipients come only from `ENQUIRY_TO`. Why: no header can be injected or spoofed through the form.
4. **No copy to the visitor.** Otherwise the form would let anyone make the site email any address.
5. **Limits.**
   - Per address (IPv6 by /64): 5 per 10 minutes and 20 per day. Every request counts, refused or not.
   - For the site: 30 messages an hour and 150 a day.
   - A form must be open 3 seconds before it sends. Its token lasts 24 hours.

   Why: room for an office behind one address, and a cap on what floods can cost the mail account.
6. **Field limits.** Name 120, email 254, phone 40, area 120, message 5,000. Up to 50 attached items, of 300 characters
   each. Addresses up to 300 characters. Values are refused, never repaired. A line break in a one-line field, a
   control character or a Unicode direction override is refused with words saying how to fix it.
7. **Email addresses are ASCII only** (name@example.com form). An address with Greek letters is refused.
8. **The compact band** is on record pages: collection, product, kitchen and brand.
   - A showroom's band, whose request is the visit, keeps the whole form. So does Contact.
   - The head's «Ζητήστε πληροφορίες» or «Ζητήστε δείγματα», and a document's «Αίτημα», choose the page's request
     type, open the band and move focus to that type.
   - Choosing a type by hand moves no focus.
   - After a sent request the band closes again.
9. **The saved list on Contact.** Each item is a removable chip. Past 50 items a note says how many were left out.
   After sending, the form clears and the list keeps its items.
10. **No mail settings.** Every form says before sending that this copy does not send. On send it says that nothing was
    sent. Refused and failed requests show both showrooms' phones and the company email, all from content.
11. **The consent sentence** keeps the design system's wording, marked `[PLACEHOLDER]`, with `{privacy}` where the
    Privacy link goes. `content:check` refuses a sentence with no marker, with two, or empty.
12. **The Privacy page** answers Not found until its record holds a section. Its record is
    `content/pages/privacy.json`: a title, then sections of a heading and paragraphs. Once it holds a section:
    - the page appears in both languages;
    - the footer's contact column ends with «Πολιτική απορρήτου»;
    - the consent line links to it.
13. **Contact's showrooms** follow the brand book's showroom card: name as link, address lines, phones. The email and
    web lines stay above. The name ends with «↗», the Floor + Bath readme's action mark, instead of the base's «+».

## 5. Questions for the owner

**Q1. Which mail account sends the enquiries?**
- (a) His own mailbox, with its password or an app password.
- (b) A separate mailbox on his domain used only by the site (for example «site@» or «noreply@»), with SPF and DKIM set
  for his provider.
- (c) A sending service or his provider's relay, with credentials of its own.

Recommendation: **(b)**. The site never holds his own password, and the account can be shut alone. Please tell us the
provider before launch. If it is Microsoft 365, password sign-in is off by default from the end of December 2026 (see
section 3). We would then need an administrator to keep it on, an OAuth sign-in in the client (new work), or (c).

**Q2. Should the visitor get a copy of the request by email?**
- (a) No, as built.
- (b) Yes.

Recommendation: **(a)**. With (b), anyone can make the site send mail to any address.

**Q3. The consent sentence and the privacy notice.**
- (a) He sends both texts and we enter them.
- (b) He keeps the design system's sentence without a Privacy page.

Recommendation: **(a)**, before launch. The production stage will not run until the placeholder is replaced
(section 6, item 3).

**Q4. Should the subject show who wrote, to tell enquiries apart in the inbox?**
- (a) No, as built: the type only.
- (b) Yes, the visitor's name in the subject.

Recommendation: **(a)**. Nothing typed by a visitor goes in a header. His mail program shows the Reply-To name and
address anyway.

**Q5. A product whose name is a code** (Fantini's «24028436»). The band reads «Ρωτήστε για το 24028436» and the email
«Σχετικά με: 24028436», with the page's address.
- (a) As built.
- (b) The chip and the email also name the brand and collection («Fantini Nostromo 24028436»). This is a small change in
  my files.

Recommendation: **(b)**.

## 6. Found outside my task (left alone)

1. **Merge with Catalogue.** `git merge-tree` of my branch with `round-17/w2-catalogue` conflicts in four places.

   *`components/prototype/Shell.tsx`.* Keep both changes:
   - from Catalogue: `subShown`, `demoSearchEntries`, and `shown` in the menu and footer;
   - from mine: `getPage(locale, "privacy")` in the `Promise.all`, `EnquirySiteProvider` around `{children}`, and
     `privacy` as `footerColumns`' last argument.

   *`lib/content/constants.ts` and `lib/content/sources/load.ts`.* Catalogue made every page record optional
   (`SITE_FILES`). Take theirs, keep `"privacy"` in `PAGE_KEYS` and `PRIVACY_MARKER`, and drop my `OPTIONAL_PAGE_KEYS`.
   Mine excluded the Privacy record from the required files. With Catalogue's change no page record is required, so it
   is redundant. `REQUIRED_FILES` then also names `pages/privacy.json` for the agent API.

   *`tests/fixtures/seed/pages/privacy.json`.* Catalogue moved the eight seed page records from `content/pages/` to
   `tests/fixtures/seed/pages/`. Git's directory-rename detection then moves my new `content/pages/privacy.json` there
   too. **It must stay at `content/pages/privacy.json`.** It is the real record that will hold the owner's notice.

   `round-17/w2-records`, `w2-design` and `w2-families` merge with mine without conflicts.
2. **Design's A-23** has one "leads elsewhere" mark. Contact's showroom names end with «↗». That is the Floor + Bath
   readme's mark for an action (`design-system/floor-bath/vendor/readme.md`); the base had «SHOWROOM 01 +». At the
   merge they should take Design's mark. **Design's A-12** moves request and form headings to
   `--t-card`. That should shrink Contact's very large «Το αίτημά σας», which I left alone.
3. **Catalogue's A-01** empties copy beginning with `[PLACEHOLDER]` at the production stage. That would leave the
   consent box with no words. It cannot happen at launch, because:
   - the production gate requires the site record to be published;
   - the placeholder check refuses a published record that holds `[PLACEHOLDER]`.

   So the owner's sentence must be in place first.
4. **`next dev` does not hydrate client components here.** `proxy.ts`'s file check answers 400 for paths with `%`, and
   Turbopack's dev chunk names hold `%5B`. Production builds are unaffected. I worked against production builds.
5. **`html { scroll-behavior: smooth }`** makes Playwright report "element is not stable" on scrolled clicks. My
   e2e contexts use `reducedMotion: "reduce"`.
6. **Build warnings.** The four Turbopack warnings in `lib/content/sources/files.ts` (dynamic filesystem access traces
   the whole project) are still there.
7. **The six known e2e failures** (section 2) are still there.

## 7. For `DECISIONS.md`

**Round 17, wave 2 · Enquiries (`43700e4`…`37c1ac4`, branch `round-17/w2-enquiries`).**

**Sending (D-04, R-26).**
- Every form of the site sends one email, through the owner's mail account, to the addresses in `ENQUIRY_TO`.
- The visitor's address is the Reply-To.
- Nothing about a request is kept, and no log line holds a word of it.
- The settings come from the environment, validated in `lib/env.ts` and listed in `.env.example`.
- Without `SMTP_HOST`, every form says that nothing is sent.
- "Sent" only after the mail server accepts the message. Otherwise the form says it was not sent, with both
  showrooms' phones and the email address.
- The client is our own (`lib/mail/smtp.ts`, no new package): TLS verified, STARTTLS required when set, password
  sign-in only.

**The boundary.**
- The server checks the form's own rules (`lib/mail/rules.ts`) and refuses a request rather than repairing it.
- No visitor value reaches a header but the validated Reply-To. Recipients come only from the settings.
- Limits: 5 requests per 10 minutes and 20 a day per address, 30 messages an hour and 150 a day for the site.
- A honeypot, and a signed token that refuses a form sent within 3 s or kept over 24 h.
- It works without scripts.

**The saved list (R-27).** Contact attaches each saved item as a chip. The email lists each item with its page.

**The compact band (A-06).**
- On record pages, the band shows what the request is about and the four types. The fields open on a choice, in CSS,
  so it works without scripts.
- 316px tall at 1440.
- The head's links open the band with the page's type chosen.

**Contact (A-27).** Each showroom is listed once.

**Consent and Privacy (R-34, R-35).**
- The consent sentence is `site/settings.json`'s `enquiry.consent`, marked `[PLACEHOLDER]` until the owner's arrives.
- The Privacy page (`content/pages/privacy.json`) appears and is linked only once it holds his notice.

**Checks at `37c1ac4`.**
- Pass: eslint, stylelint, tsc, vitest (244 files, 3,986 tests), `content:check` (287 files) and `npm run audit` (0).
- Build at `d2c34a8`: pass.
- End-to-end in Chrome: 312 passed, 6 failed (the known six), 2 skipped.
- axe: 0 violations on the forms.
- Sending was checked against a fake mail server, also behind `npm run serve` and the site password.
- Firefox and WebKit: not run.

**Open.**
- The sending account and its provider (Microsoft 365 turns password sign-in off by default after December 2026).
- SPF and DKIM for the sending domain.
- The owner's consent sentence and privacy notice.
- Whether a product named by a code should be named with its collection in the request.

## After the security review

The review is `/home/claude/round17/reports/review-enquiries.md` (verdict: merge after fixes). Work done on
`round-17/w2-enquiries` after `37c1ac4`; the branch is clean and every server of mine is stopped. Each demonstrated case
was run before the fix and again after it, with the reviewer's kit copied to `/home/claude/round17/tools-enquiries/review-kit/`
(ports moved to 3600–3609, my build's action id); the before/after results are in `review-kit/out/`.

### Commits

| Commit | What |
|---|---|
| `6b3aae7` | Merge of `round-17/finalize` at `314d86a`. Shell.tsx keeps both sides; constants.ts and load.ts take Catalogue's optional page records, keep `"privacy"` in `PAGE_KEYS` and `PRIVACY_MARKER`, drop `OPTIONAL_PAGE_KEYS`. |
| `380a993` | Contact's showroom names take Design's `Go` mark. Contact opened at `#enquiry` stops `--s-block` under the sticky header (the form's heading sat 1px under it at 1440). The headings already stand at A-12's card step (28.8px at 1440, 21px at 390). |
| `69b0bdf` | Contact reads `?type=`, `?showroom=` and `?category=` (D-07), each only when the site offers it. The category shows as a removable chip with the taxonomy's label; the server takes the id only when the taxonomy names it and writes «Κατηγορία: …» from the taxonomy's Greek label. |
| `7083356` | Finding 1. |
| `7b88bd3` | Finding 2, and finding 7. The owner's choice for code names. |
| `bc9d0af` | Finding 3. |
| `517a26d` | Finding 4, with the real TLS tests. |
| `b465d76` | Finding 5. |
| `7dc87de` | Finding 6. |
| `73f68bf` | Notes 9, 10, 11, with the SMTP robustness tests. |
| `df2bf3e` | A product-sheet test that expected the old band heading. |

**One departure from the orchestrator's merge instruction.** `content/pages/privacy.json` is no longer in the branch at
all, neither in `content/pages/` nor in the seed. Catalogue's R-14 made every page record optional and added a test that
`content/` holds no placeholder record (`tests/content/seed-fixtures.test.ts`). My record held only placeholders. So the
Privacy page now has no record, and no page, until the owner's notice is written as `content/pages/privacy.json`; the
schema, the route, the footer link and the consent link are unchanged and tested with their own fixtures. The seed's
tests count SITE_PLAN.md's eight page records again (`SEED_PAGE_KEYS`).

### Each finding

1. **High: every visitor one address behind a reverse proxy** (`7083356`). `docs/agent-api.md` (the reviewer's line
   344) now says an address is the visitor's own only when visitors reach serve's port directly, and that behind a reverse
   proxy on this machine serve runs as `npm run serve -- --tunnel --host=127.0.0.1`, the proxy passing `Host` on and
   appending `X-Forwarded-For` (nginx lines given; Caddy to confirm in staging). `.env.example`'s mail settings say the
   same; `lib/security/client-address.ts`'s comment no longer claims otherwise. The limit is unchanged. When a process's
   first three enquiry requests all come from this machine while `SITE_URL` is not on it, the action writes once:
   «enquiry: every request comes from this machine's address; behind a reverse proxy start npm run serve with --tunnel,
   …». **Shown** (`out/f1-behind-proxy.txt`), seven visitors through the nginx-like proxy: before, 5 sent and 2 limited;
   after, still without `--tunnel`, 5 sent and 2 limited and the line written once; with `--tunnel`, 7 sent and no line;
   one visitor naming a new X-Forwarded-For each time through the proxy, 5 sent and 2 limited.
2. **Medium: the visitor writes the site's lines** (`7b88bd3`). An item now travels as its kind and address only; a
   label is refused. The server (`components/prototype/enquiry-pages.ts`) looks up each address and the page: a record
   the stage serves gives its own words in Greek and the address the site builds; a configurator's selection is re-read
   from its data and named as its summary names it; Contact and the indexes give an address with no words. A page the
   form names that the site does not serve is refused; an item that names no record answers «Ένα από τα συνημμένα δεν
   αντιστοιχεί σε σελίδα του ιστότοπου…» with the entries kept. The confirmation repeats the server's words. No free text
   from the request reaches the email outside name, email, phone, area and message. A product whose name is only a code
   is named with brand and collection in the band's chip and heading and in the email («Fantini Nostromo 24028436»).
   **Shown** (`out/f2-phish.txt`): before, the Chrome saved-list phishing item, a hand-made item without scripts, a phishing
   page, a choice with a link and an item naming no record were all sent and written into the email; after, the Chrome
   case sends only «Kronos Kore», the others answer refused (or unknownItem for an item without words naming no record),
   and no email carries the visitor's words.
3. **Medium: a cheap off-switch** (`bc9d0af`). A token sends one message (spent tokens kept in memory until their day
   ends, at most 5,000; the two processes of `npm run serve` have their own keys, so a token from one already reads as
   expired in the other; a restart forgets them with the key). A value that is no token is refused without a new token; a
   well-formed old or foreign one is still renewed, once per counted request, which is no cheaper than loading the page.
   A per-network limit sits between address and site: 10 an hour and 30 a day per IPv4 /24 or IPv6 /48. **Shown**
   (`out/f3-abuse-before.txt`, `out/f3-abuse-after.txt`): one token in a burst of 40 from 40 addresses sent 30 before and
   1 after (9 answered as old forms, 30 limited by the network); a real visitor afterwards got «busy» before and sent
   after; the token «x» was renewed before and refused after. **What a determined sender can still do:** 30 messages an
   hour and 150 a day of his own words into the owner's inbox, then «busy» for everyone for the rest of the window. It
   now costs one page load per message and, to fill the hourly allowance, 3 networks (/24 or /48); for the daily one, 5.
   Measured: 35 messages, each with its own page load and /24, gave 28 sent and 7 busy (the hour's other 2 spent earlier).
   That holds behind `npm run serve` (with `--tunnel` behind a proxy); on a bare `next start` the networks are whatever
   X-Forwarded-For says. A refused visitor still sees the phones and the email address. The Reply-To is still his to choose.
4. **Low: environment switches off certificate checks** (`517a26d`). `rejectUnauthorized: true` written in both TLS
   connections. **Shown** (`out/f4-env.txt`): with `NODE_TLS_REJECT_UNAUTHORIZED=0`, a self-signed certificate over
   STARTTLS and a wrong host name over implicit TLS were SENT before and are refused after.
5. **Low: action trusts its argument** (`b465d76`). Anything not FormData is answered «refused». **Shown**
   (`out/f5-entry.txt`): a string, a number, an object and null gave 500 with TypeErrors in the log before; 200 «refused»
   after, no TypeError.
6. **Low: 1 MB bodies** (`7dc87de`). `experimental.serverActions.bodySizeLimit: "256kb"`. The largest real request is
   under 30 kB (items no longer carry words). **Shown** (`out/f6-body.txt`): 293 kB and 586 kB requests were read before
   and are refused unread after; the largest real form is still read.
7. **Low: addresses** — settled with finding 2: `isSitePath` is the site's grammar (lower-case slugs, `/en/`), and items
   take `isItemPath`; overrides, zero-width, `%2F`, `∕`, `/@…`, `/javascript:` and `/)(https://…` are refused (tests).
8. **Note: nginx's default Host** — documented with finding 1; nothing set in code (no `allowedOrigins`).
9. **Note: QUIT** (`73f68bf`): at most 2 s after the message is accepted (test with a server that never answers QUIT).
10. **Note: "not sent" when delivered** (`73f68bf`): a server that took the whole message and then closed or stayed
    silent now gives «Δεν ξέρουμε αν το αίτημά σας στάλθηκε.», saying it may have been sent and to call or write rather
    than send again, with the phones; a refusal with a code stays «not sent».
11. **Note: invisible characters** (`73f68bf`): one-line fields refuse Unicode Cf characters (keeping U+200C and U+200D),
    and «required» is judged after removing them; the form checks the same.
12. **Note: a wrong mail setting takes pages down on a bare `next start`** — not changed: `npm run serve`, which the owner
    will use, refuses to start with a clear message.
13. **Note: Next's log lines** — not changed; the deployment should rotate logs and alert on `enquiry: not sent` and
    `enquiry: may have been sent`.

### Tests the review found missing

Added: the real TLS connector (`tests/mail/smtp-tls.test.ts`: openssl makes a CA and three certificates; implicit TLS and
STARTTLS send with a trusted certificate; another host's certificate, an untrusted one, no STARTTLS, and
`NODE_TLS_REJECT_UNAUTHORIZED=0` are refused after the client reached the server, the password never sent; without the
fix the last two fail); an endless reply line, endless lines at the greeting and after EHLO, mixed codes, a close
mid-command and silence, each with the client's socket closed (`tests/mail/smtp-robust.test.ts`); a non-form argument; a
replayed token; the per-network limit; an item naming no record; the QUIT bound; the body limit's value. These TLS tests
need `openssl` on the machine.

### Checks on the final commit `df2bf3e`

- `npm run lint`, `npm run typecheck`: pass. `npm run content:check`: 249 files, no problems. `npm run audit`: 0.
- `npx vitest run`: 279 files, 4,287 passed, 8 skipped (the run before `df2bf3e` had one failure, the product-sheet test
  it fixes).
- `npm run build`: pass, with the 4 known Turbopack warnings.
- `npm run verify`: 3 of 4 pass. Check 3 fails on colour values in Design's stylesheets (`home.css`, `restyle-*.css`),
  none in my files; it failed before my work.
- End-to-end in Chrome, the whole suite: 325 tests, 323 passed, 2 skipped, 0 failed (14.9 min).
- **Behind `npm run serve --tunnel`, the nginx-like proxy and the site password** (`out/gated-tunnel.txt`): without the
  password 401, with it 200. In Greek and in English: a product's band with scripts, Contact without scripts, Contact with
  a saved list, Contact from an empty category's entry — all sent, and each email read back (`Σχετικά με: Fantini Nostromo
  24028436`, `Κατηγορία: Πλακάκια · Όψη terrazzo`, the saved items with their own pages). The Greek and English halves ran
  on separate server processes: the browser's contexts all come from one address, so one process's per-address limit
  stops the sixth request, as it should.
- Looked at, Greek and English, 1440 and 390: the band on a tap sheet closed and open (`after-tap-band-*`: 316px closed
  at 1440, 508/495px at 390, where the longer chip wraps), Contact with a saved list (`after-contact-saved-*`), Contact
  from an empty category's entry (`after-contact-category-*`, the Terrazzo chip, «Πληροφορίες» chosen).

### Not fixed, and why

- `--tunnel` is not renamed `--behind-proxy` (the reviewer's suggestion): `scripts/serve.ts` is another track's file and
  the documentation now names the flag's use. Worth doing at integration.
- On Contact, a saved product whose name is a code reads «Fantini 24028436» in its chip: the saved list's item carries
  brand and name only (it is made by the save button, another track's code). The email names it «Fantini Nostromo
  24028436» from content.
- In the review stage, an item saved from a demo page (not a content record) answers «unknownItem». The demo pages leave
  with D-03.
- The per-network limit (10 an hour per /24) can be met by several real visitors behind one mobile carrier's NAT on a busy
  hour; they would see «limited» with the phones. I judged it rare for this site.
- Not verified, as before: a real mail server and provider sign-in, delivery, SPF/DKIM/DMARC, a real nginx or Caddy,
  HTTPS, Firefox and WebKit, screen readers.

### Message keys added since the first report

`site.enquiry.unknownItem`, `site.enquiry.uncertainTitle`, `site.enquiry.uncertain` (el and en).

### Changes outside my files since the first report

`app/[locale]/(site)/contact/page.tsx` (reads the query, 4 lines); `components/floor-bath/product/ProductSheet.tsx` (the
band's name, 2 lines); `components/prototype/configurator/itaca.ts` and `octo-x.ts` (the enquiry item's address, 2 lines
each); `next.config.ts` (the body limit); `docs/agent-api.md` (one paragraph); `lib/security/client-address.ts` (a
comment); `tests/floor-bath/product-sheet.test.tsx` (one expectation); and in the merge, `components/prototype/Shell.tsx`,
`lib/content/constants.ts`, `lib/content/sources/load.ts`, `tests/content/seed.test.ts`, `tests/content/seed-states.test.ts`.

### For `DECISIONS.md`

**Enquiries after the security review (`6b3aae7`…`df2bf3e`).** Merged with `round-17/finalize` at `314d86a`. Contact
reads its preset (type, showroom, category; D-07) and the email names the category from the taxonomy. Behind a reverse
proxy, `npm run serve -- --tunnel --host=127.0.0.1` with the proxy passing Host and appending X-Forwarded-For, as
`docs/agent-api.md` now says; the server warns once when every visitor arrives as this machine. The email writes only
content's words for the page and every attached item, never the request's; a product named by a code reads with its
brand and collection. A token sends one message; 10 requests an hour and 30 a day per network. Certificate checks are
written out; the action refuses anything but form data; action bodies stop at 256 kB; a message the server took without
answering is reported as possibly sent. The Privacy page has no record until the owner's notice exists. Checks: vitest
4,287 passed, Chrome e2e 323 passed of 325 (2 skipped), verify check 3 failing on Design's stylesheets as before.

## After the re-check (follow-ups)

The four follow-ups of the re-check (`review-enquiries.md`, "Re-check of the fixes (df2bf3e)"), done by a second coder.
Branch `round-17/w3-enquiries` in `/home/claude/wt/w2-enquiries`, from `round-17/finalize` at `9a236d1`. Four commits,
nothing pushed, worktree clean. Ports 3500 (Playwright's server), 3501 (`enquiry.spec.ts`'s server), 3502 (the specs'
side servers), 3510 (my measurement server), 3519 (my fake mailbox); every one stopped. The measurement kit (the
reviewer's `site.mjs`, reading the action id from this build) and every result are in
`/home/claude/round17/tools-enquiries-w3/` (`kit/`, `out/`: `before.txt`, `item1-after.txt` … `item4-after.txt`,
`noref-chrome-*.txt`, each run's mailbox in `out/<run>-mail/`, the logs of every check). Screenshots are in
`/home/claude/round17/shots/w3-enquiries/`. `npm ci` was not needed: `package-lock.json` is the same at `df2bf3e` and
`9a236d1`.

### 1. What I did

| Commit | Item | What changed |
|---|---|---|
| `7025409` | 1. The no-script form and the Referer | The form writes the page's own address as a hidden `page` field in its markup (`components/ds/EnquiryForm/page-path.ts`, `CarriedFields.tsx`, `LiveEnquiryForm.tsx`): the path the router renders the page at, in the page's language, the `/el/` rewrite taken off (`switchLocalePath`), and only an address of the site's grammar (`isSitePath`). The scripted form sends the same field instead of the address bar (`useLiveEnquiryForm.ts`). The action reads no header but the client address (`enquiry-action.ts`); `refererPath` and the Referer and host facts are gone (`lib/mail/enquiry.ts`). |
| `4e5b1c5` | 2. Items listed once | The server lists each page once, where it first came (`lib/mail/enquiry.ts`); the lookup says what each page is in either language, by its Greek address (`components/prototype/enquiry-pages.ts`, `key`). The confirmation follows. The form shows one chip for saved entries that give the same page in the same words (`saved-items.ts`, `form-state.ts`). |
| `466da93` | 3. Configurator queries | `exactItaca` and `exactOcto` (`components/prototype/configurator/itaca.ts`, `octo-x.ts`) read a query exactly: the selection it resolves to must write back the same query (`sameQuery`, `query.ts`). `enquiry-pages.ts` names a selection only through them. |
| `7b59df5` | 4. The per-network window | The network's windows count only messages handed to the mail server, after every check; the site's windows count the same; both are looked at before the token is taken and counted after it, with nothing awaited in between (`lib/mail/limits.ts`: `full`, `sending`; `lib/mail/enquiry.ts`). A request's network window is looked at, not counted, when it comes. `WindowLimiter.peek` (`lib/security/rate-limit.ts`). The per-address windows are unchanged. |

**Two slips in the commit messages, not amended** (the brief forbids rewriting history): `7025409` has no blank line after
its first line, so its subject runs into its first paragraph. `466da93` says "the eight altered queries answer
unknownItem": the kit sent six altered queries, each twice (a Greek choice and an English saved item), and one without
scripts, so 13 answers were `unknownItem`.

**What each item does now.**

1. **The no-script form names its page without a Referer.** The value is only an address: `readEnquiry` refuses one
   outside `isSitePath`, the handler looks it up in content and refuses one the site does not serve, and the email writes
   the address the site builds and the record's own words, never the field's text (test: a field naming `/en/brands/effe`
   is written as the address the lookup returns). The Referer is not read at all any more.
2. **Repeats are de-duplicated silently, not refused.** A copy carries nothing the first one does not: the server writes
   every item's words and address from content. And the visitor's own browser makes copies: three colours of one tile
   collection saved from its range each attach the collection's page (`RangeExplorer/selection.ts` saves the
   collection's address), and a refusal would lose that honest request with «refused» and nothing more. An item is a
   page in either language (its Greek address); the first is kept, so the page's own record keeps «Σχετικά με» and a
   saved copy of it is dropped. The limit of 50 items still counts every copy sent (51 copies are refused), and one copy
   that names no record still answers `unknownItem`. Two selections of one page stay two chips.
3. **A configurator query the data does not hold names nothing.** Invented values, a key left out, a key that does not
   apply to the choice, a model of another group, a colour the washbasin does not list: `unknownItem`, nothing sent, the
   entries kept. The configurator's own addresses still send: all 7,698 Itaca selections its steps offer and all 186 Octo
   X model-finish pairs read back as themselves from the address the configurator writes, from the Greek and the English
   page. The configurators' pages keep their tolerant reading for a stale shared link.
4. **Refused requests no longer close a network.** Its windows (10 an hour, 30 a day per IPv4 /24 or IPv6 /48) count
   only messages handed to the mail server. A window with no room spends no token, so the same form sends once there is
   room (before, «busy» spent the token). Spent tokens can no longer fill their table: only messages handed on spend one,
   at most 300 in any 24 hours against 5,000 kept.

**No second window for refused requests.** Counting only messages gives up one thing the old window did: a cap on
refused requests per network (before, 10 an hour and 30 a day of any kind from a whole /24 or /48; now each address's own
5 per 10 minutes and 20 a day, so up to 1,280 per 10 minutes from a full IPv4 /24, and no bound from an IPv6 /48 beyond
its 65,536 /64s). Such requests cost the owner nothing: no email, none of the site's allowance, no token. Each costs the
server less than a page load, which the application never limited; request floods are the edge's to stop
(`docs/agent-api.md`). Finding 3's harms (the inbox, the site's off-switch, token replay) all need messages, which are
still capped per network. A larger window for refused requests would bring the same off-switch back for a shared network
at the price of a few more addresses. So nothing finding 3 closed is reopened, and I added no second window.

**What a determined sender can do now, in numbers** (measured on the live build where marked, otherwise on the test
clock of `tests/mail/limits.test.ts`):
- **With refused or junk requests:** nothing to anyone else (live: 10, 25 and 30 refused requests, 10 malformed ones, and
  one from each of 11 addresses of a /24, each followed by a neighbour that sent). To its own address: 5 per 10 minutes,
  then «limited» for the rest of those 10 minutes; 20 a day, then «limited» until its day is over.
- **With messages:** 10 delivered messages close its network for the rest of that hour (live). Each needs a page load
  (one token, one message), 3 s, valid fields and the box ticked, and lands in the owner's inbox. One address alone sends
  5, then 5 more ten minutes later, and its network is closed for the next 50 minutes; it can do the same once more in
  the next hour, and then its own day (20) is spent; it cannot close its network's day alone (20 is under 30). Two
  addresses close it for the rest of 24 hours with 30 messages over at least two hours.
- **Site-wide (unchanged):** 30 messages an hour from 3 networks and 150 a day from 5, then «busy» for everyone (live:
  34 parallel messages from 34 /24s sent 30, then a real visitor got «busy»).

### 2. How I checked it

Before any change I measured the existing build (`.next` built at 12:27 from `df2bf3e`, whose enquiry code is the same
as `9a236d1`'s: `git diff df2bf3e 9a236d1` touches no file under `lib/`, `components/prototype/`, `components/ds/`, `app/`,
`content/`, `next.config.ts` or `proxy.ts`). After each item I built under the lock and measured again, scripted and
without scripts, from Greek and English pages, reading every email the fake mailbox received (bare `next start` on 3510,
`X-Forwarded-For` believed, so every case names its own network).

| Item | Before | After |
|---|---|---|
| 1 | Without scripts and without a Referer: brand, collection and product pages, Greek and English: `unknownItem` (6 of 6). Showroom, Greek and English: sent, with no «Σελίδα» line. With a Referer: sent. Chrome with JavaScript off, the post made again without its Referer: `unknownItem`; with it: sent. | All 8 sent, each email with «Σελίδα: …» (and «Σχετικά με: Effe», «Kronos Kore», «Fantini Nostromo 24028436»); the markup's `page` field is the address (`/brands/effe`, `/en/brands/effe`, …). Chrome: sent with and without the Referer. |
| 2 | 50 copies of one saved item, scripted, Greek and English Contact: 50 lines, a confirmation of 50. Without scripts: 50 lines. The Greek and English page of one record: 2 lines. A collection page's record and a saved copy: «Σχετικά με» and a saved line. 51 copies: refused. | One line and a confirmation of one in each; the two languages: one line; the page's record: «Σχετικά με» only; 51: refused. |
| 3 | Itaca with invented values, a query missing what it needs, a key that does not apply; Octo X with invented values, a model of another group, a query missing the finish: all sent and named as a selection (invented Itaca named «Επικαθήμενος νιπτήρας … ITLAO», invented Octo X «ZOX564.X», `m=ZOX564` in the bidet group «ZOX379.XP21»), as a Greek choice and an English saved item. | The configurators' own addresses: sent (4 of 4). The 12 altered cases: `unknownItem`, no email. Without scripts on Itaca's page: its own address sent («Σχετικά με: Ceramica Cielo Itaca» and the selection), invented values `unknownItem`. |
| 4 | 10 refused requests from 203.0.113.50 (5 invalid, 5 limited), then 203.0.113.51 without scripts: limited. The same in English without scripts, after 30 refused, after 10 malformed, and after one each from 11 addresses of a /24 (the 11th already limited): limited. | Every neighbour: sent. One each from 11 addresses of a /24: 11 invalid, none limited. |

Finding 3 still holds (live, after item 4): one token in 20 parallel requests from 20 /24s: 1 sent, 19 «expired»; 20
tokens in parallel from 20 addresses of one /24: 10 sent, 10 limited; a forged well-formed token: «expired» with a new
token, which sent 3 s later; the token «x»: refused; 11 messages from 11 addresses of 198.18.5.0/24, from its
IPv4-mapped form, and from 11 /64s of one /48 written with capitals and leading zeros: 10 sent, the 11th limited, in each;
34 parallel messages from 34 /24s: 30 sent, 4 «busy»; a real visitor afterwards: «busy».

Checks on the final commit `7b59df5` (each heavy one under `flock -w 1800 /tmp/r17-heavy.lock`):
- `npm run lint` (eslint and stylelint): pass. `npm run typecheck`: pass. `npm run content:check`: 249 files, no
  problems.
- `npm run test`, the whole unit suite: 284 files, 4,426 passed, 8 skipped, 385 s.
- Coverage of the 14 files I changed (targeted run): 94.99% statements, 84.08% branches, 96.26% functions, 96.61% lines.
  The lowest is `useLiveEnquiryForm.ts` (81.89% statements, 55.55% branches), whose uncovered paths are the band's link
  handling, which the browser suite covers.
- `npm run build`: pass, 670 pages, the 4 known Turbopack warnings.
- Chrome, the whole suite with my config (`playwright.w3.config.mjs`: projects `chromium` and `controls`, both
  `channel: "chrome"`): 358 passed, 2 skipped, 0 failed, 16.7 min. `enquiry.spec.ts` now has 24 tests, 14 of them new:
  8 without scripts and without a Referer (brand, showroom, collection, product, Greek and English), 2 for fifty copies
  in the saved list (one chip, one line), 2 for the configurator's own choice sending, 2 for an invented saved selection
  refused with no email.
- `npm run verify`: 3 of 4 pass. Check 3 fails as before, on colour values in `styles/floor-bath/bridge.css`, `home.css`,
  `restyle-catalogue.css` and `restyle-forms.css`. That is four files, not three: `bridge.css` has not changed since
  `da35236` (2026-11-15) and was in the list before my work; this branch touches no stylesheet.
- Looked at (Chrome, the built site): Contact with fifty copies of one item in the saved list, one chip, Greek and
  English at 1440 and 390 (`contact-copies-*`); Contact refusing an invented Itaca selection, the notice in each language
  and the entries kept, at 1440 (`contact-invented-*`); a product's band sent without scripts and without a Referer,
  Greek and English at 1440 (`noscript-noreferer-*`).

### 3. Not verified

- Firefox and WebKit: not run.
- Behind `npm run serve` and a reverse proxy: every measurement ran on a bare `next start`, which believes
  `X-Forwarded-For`. The limits group by the same client address there, but I did not run them behind serve or a proxy.
- The production stage: not built (every record in `content/` is `review`, as the reviewer found).
- The hour and day windows past the first hour were measured on the test clock only, not in real time.
- Hex-written IPv4-mapped addresses and unparseable addresses, with messages, on the live build (the grouping code is
  unchanged; I ran decimal IPv4-mapped and IPv6 /48 forms).
- Memory under a flood of refused requests from many addresses of one network after item 4 (the per-address table keeps
  at most 10,000 keys).
- Whether Next's `usePathname` hands the server the rewritten `/el/…` path or the visitor's path: not determined. The
  form writes the same address for both (unit test), and the production pages carried the right address in both
  languages (kit and Chrome).
- Screen readers and axe on the changed form: not run. The markup changes are one hidden field and fewer chips.
- Real phones (390 is Chrome's viewport), a real mail server, delivery: not, as before.
- My branch merged with the other wave 3 branches: not done.

### 4. Choices I made on the owner's behalf

1. **Item 1:** the form writes the address the router renders it at, rather than each page passing its own. One source
   for both paths, no change in the seven layout and view files of the Design and Catalogue tracks that end with a band,
   and the server's lookup decides in any case. The Referer is no longer read at all.
2. **Item 2:** de-duplicate silently (reasons in section 1); an item is a page in either language; the first copy is
   kept; one chip per page and words.
3. **Item 3:** only the configurator's exact address of a selection the data holds is named; a missing key or one that
   does not apply is refused too. The answer is `unknownItem`, as for any item that names nothing, so the visitor is told
   to remove it. A selection saved under an older version of a configurator's data will be refused the same way.
4. **Item 4:** the network's and site's windows count every message handed to the mail server, including those the mail
   server then refuses or leaves unanswered, since each is an attempt on the account. A full window spends no token. The
   network window is looked at when a request comes. No second window for refused requests.

### 5. Questions for the owner

**Q1. The per-address window behind a carrier's shared address.** Mobile carriers put many subscribers behind one public
IPv4 address. The per-address window, kept as it was, counts every request: five refused requests from one subscriber
close the form for 10 minutes to everyone on that address, and twenty for the rest of the day.
- (a) Keep it as it is, with a limit on POST requests at the reverse proxy.
- (b) Count only messages per address too, and leave refused requests to the edge's limit.
- (c) Add a larger per-address window for refused requests (for example 30 per 10 minutes) beside the present one.

Recommendation: **(a)** at launch. With scripts the form checks every field before it sends, so a person rarely sends a
refused request, and nothing is gained by targeting a carrier's address. Revisit (b) if visitors report «limited».

**Q2. Saved tile colours in the email** (found outside my task, item 6.1).
- (a) Leave it: the email names the collection, and the visitor can write the colours in the message.
- (b) Carry the colour and surface in a saved tile selection's address and have the server name them from the
  collection's range data, as it names a configurator's selection (`RangeExplorer/selection.ts` is another track's file;
  `enquiry-pages.ts` is this track's).

Recommendation: **(b)** before launch.

### 6. Found outside my task (left alone)

1. **Saved tile colours lose their colour in the email.** `selectionItem` saves a tile colour with the collection's own
   address, so the server can name only the collection. Before this work the email listed the collection once per colour
   saved, with no colour; now it lists it once. The chips still show each colour. See Q2.
2. **Demo product pages** (sample data, not content records, served in the review stage: `/products/flow`,
   `/en/products/pierre-vive-vestige`) now answer «refused» to their own form without scripts too, as they already did
   with scripts: their page is no page of the content. Before, without scripts, they answered `unknownItem`. They go with
   D-03.
3. `tests/agent-api/media.test.ts` ("refuses a photograph of more pixels than the optimizer is asked to decode") ran past
   its 5 s limit once while the machine was busy; it passed alone and in the whole suite.
4. `npm run verify` check 3 lists four stylesheets, `bridge.css` among them, where the earlier report named three
   (section 2).

### 7. Changes outside the Enquiries track's files

- `lib/security/rate-limit.ts` (shared by the site password and the agent API): `WindowLimiter.peek`, +8 −1 lines.
  `tests/security/rate-limit.test.ts`: +15.
- `components/prototype/configurator/query.ts` (`sameQuery`, +6), `itaca.ts` (`exactItaca`, +12 −1), `octo-x.ts`
  (`exactOcto`, +13 −1): the Catalogue track's folder, named as enquiry code in my task. Their tests:
  `tests/prototype/query.test.ts` +10 −1, `itaca.test.ts` +88 −1, `octo-x.test.ts` +32 −1.
- `tests/prototype/collection-routing.test.tsx`, `octo-x-collection.test.tsx`, `product-routing.test.tsx`,
  `production-stage.test.tsx`: +2 each, `usePathname` in their mock of `next/navigation`, which the form now reads.

### 8. Message keys added

None.

### 9. For `DECISIONS.md`

**Enquiries, the re-check's follow-ups (`7025409`…`7b59df5`, branch `round-17/w3-enquiries`).** The form writes its
page's own address in its markup, so a form sent without scripts from a browser that sends no Referer names its page;
the server reads no header but the client address, and the address stays one it looks up in content. Each attached item
is listed once in the email and once among the chips; repeats are dropped silently, since a copy adds no word and the
visitor's own saved list makes them, while the 50-item limit counts every copy. A configurator's query is named only
when its data holds every value as given; any other answers unknownItem, and the configurators' own addresses all still
send. The per-network window (10 an hour, 30 a day per /24 or /48) counts only messages handed to the mail server, so
refused requests from one address no longer close the form to its neighbours; a full window spends no token; one token
still sends one message, and a burst from many networks still stops at 30 an hour. No second window for refused
requests: they cost the owner nothing and floods are the edge's to stop. Checks: vitest 4,426 passed, Chrome 358 passed of
360 (2 skipped), build pass, verify check 3 failing on the same stylesheets as before. Open: the per-address window
behind a carrier's shared address (Q1); saved tile colours named only by their collection (Q2).

## Saved tile colours in the email

The orchestrator's answer (b) to Q2 above. Branch `round-17/w4-enquiries` in `/home/claude/wt/w2-enquiries`, from
`round-17/finalize` at `f01515e`. Two commits, nothing pushed, worktree clean. Ports 3500–3502 (Playwright), 3510 (my
measurement server), 3519 (my fake mailbox); all stopped. Results in `/home/claude/round17/tools-enquiries-w3/out/`
(`w4-tiles.txt` and `w4-tiles-mail/`, the logs `w4-*.log`).

### 1. What I did

| Commit | Step | What changed |
|---|---|---|
| `8f39ff0` | The saved item carries the choice | `selectionItem` (`components/ds/RangeExplorer/selection.ts`) saves the range's page with `?col=<colour id>&sur=<surface id>` (`selectionHref`, `SELECTION_KEYS`), in `isItemPath`'s grammar; a range with no page («#», the system's preview) keeps its own address. Its words (`sel`) add, where the surface has exactly one size row and that row gives the colour a code, the size, thickness, badges and code (`selectionDetail`). The id is unchanged. `TileColours.tsx` and `RangeExplorer.tsx` pass the surface's rows. |
| `c759f5e` | The server names it | `components/prototype/tile-selection.ts` (new): `exactTileSelection` reads the query exactly against the record's range data; `enquiry-pages.ts` names the selection in the record's Greek words and builds its address and its language-independent key. |

**What it does.**
- Named: «Kronos Kore · Kaolin · Natural finish · 5x30 cm - 2”x12” · 8 mm · KO001» (the record's words; collection with
  brand, colour, surface, then size, thickness and code only where the surface has one size row with a code for the
  colour). A surface of several sizes names no size or code («Florim SensiTerre · Sabbia · Matte»), so a withheld code
  (absent from the row: Pierre Vive's PV042, PV057) is never named. No word of the address reaches the email.
- Refused (`unknownItem`, nothing sent, entries kept): a key missing, extra, doubled or in another case; an id the record
  does not hold; a collection whose page has no range band; a pair the band strikes through. The band's own rule decides
  (`slabOptions`): a colour the record marks unavailable, or one the surface's code table does not name (SensiTerre's
  Cotone Grana on Matte - R10 + PTV, Glam Luxe's Dusty Rose on Grip).
- Unknown: a colour the record leaves unknown is named with «Κατόπιν ερωτήματος» (tested on a modified Kore view; no
  record has an unknown or unavailable colour today).
- A list saved before (the collection's address alone) is named as the collection. Two colours are two items; the same
  colour saved twice or from the Greek and the English page is one (the saved list's id is language-independent, and the
  server's key is the Greek address with the choice).
- The chip on Contact shows the saved words, now with the size, thickness and code where the choice names one, e.g.
  «Kronos Kore Kaolin GROOVE · Kaolin · GROOVE · 5x30 cm - 2”x12” · 8 mm · KO007». The colour and surface appear twice:
  `name` and `sel` keep the design system's wording («Pierre Vive Loire Noble», «Loire · Noble»), which its tests pin.

**Tests first: not kept for this item.** The session was cut off after I had read the code and resumed with nothing
written; I wrote the code, then the tests, and did not run the new tests against the base. The unit tests would fail
there (the functions and the reader do not exist; the base names a tile query as nothing).

### 2. How I checked it

- Production build, scripted and without scripts, Greek and English Contact, every email read (`w4-tiles.txt`):
  - Kore Kaolin on Natural: «… · KO001»; Forest on Natural: «… · KO006».
  - SensiTerre Sabbia Cannettato on Canneté: «… · 60x120 cm · 9 mm · 781495»; Sabbia on Matte: no size or code; Cotone
    Grana on Matte - R10 + PTV: `unknownItem`, with and without scripts.
  - Pierre Vive Loire on Trace: «… · 60x120 - 24”x48” · 9 mm · PV016»; Orval on Ancienne: «Kronos Pierre Vive · Orval ·
    Ancienne», no code.
  - DIN Dark Blue on Matt: «Mutina DIN · Dark Blue · Matt».
  - Glam Luxe Mahal on Grip: «… · Grip - R11 + PTV · 60x120 cm · 9 mm · 794009»; Dusty Rose on Grip: `unknownItem`.
  - An invented colour: `unknownItem`. The collection alone: «Kronos Kore».
  - Two Kore colours and Kaolin again from the English page: two lines, a confirmation of two.
- Chrome (new in `enquiry.spec.ts`, Greek and English): two Kore colours chosen on the band (surface GROOVE) and saved
  are two chips with their codes on Contact, and two lines in the email with their addresses; a struck-through SensiTerre
  pair in the saved list is refused with no email.
- `npm run lint`, `npm run typecheck`: pass. `npm run content:check`: 268 files, no problems. Whole unit suite: 288
  files, 4,423 passed, 8 skipped. `npm run build`: pass. Chrome suite (`--project=chromium --project=controls`, Chrome): 368 passed, 2 skipped, 0 failed, 17.5 min.

### 3. Not verified

- A colour saved from the band's own page without scripts: saving needs scripts (the saved list is in the browser), so
  the no-script path was checked with crafted posts only.
- An unknown or unavailable colour on a real record (none exists); the rule is tested on a modified Kore view.
- The band on the standard and kitchen layouts (`RangeExplorer`): no current record shows it; its save gives the same
  address and words.
- Firefox, WebKit, screen readers, a real mail server, merge with other wave 4 branches.

### 4. Choices made on the owner's behalf

1. The address keys are `col` and `sur`, distinct from the configurators' keys; a collection is read as a configurator
   when it is one (by slug), otherwise as a tile range.
2. Size and code are named only when the surface has exactly one size row and it gives the colour a code: the band does
   not let the visitor choose a size, so on a surface of several sizes the choice names none.
3. A pair on a surface whose rows carry no codes (DIN) is named as chosen, as the band offers it; the record neither lists
   nor rules out the pair.
4. The chip keeps the design system's saved words, so colour and surface repeat in it.

### 5. Questions for the owner

**Q3. The chip's wording.** (a) Keep it as built (colour and surface twice). (b) Change the saved words to
«Kore» + «Kaolin · GROOVE · …» (changes the design system's save-button name and toast). Recommendation: (a) now; (b)
with the design track if the owner finds it heavy.

### 6. Found outside my task

- The tile band's «Ζητήστε δείγματα» is a plain link: it does not attach the chosen colour to the enquiry band, as the
  configurators' button does. Attaching it would reuse the same address (a choice item).

### 7. Changes outside the Enquiries track's files

- `components/ds/RangeExplorer/selection.ts` (`SELECTION_KEYS`, `selectionHref`, `selectionDetail`, `selectionItem`'s
  fourth argument), `components/ds/RangeExplorer/RangeExplorer.tsx` (one line), `components/floor-bath/collection/tile/TileColours.tsx`
  (one line): as the task allowed.
- Imported, not changed: `explorerProps`, `familyOf`, `showsExplorer` (`components/floor-bath/collection/model.ts`) and
  `slabOptions` (`tile/model.ts`), so the server judges a pair by the band's own rule.

### 8. Message keys added

None.

### 9. For `DECISIONS.md`

**Saved tile colours in the email (`8f39ff0`, `c759f5e`, branch `round-17/w4-enquiries`).** A colour saved from a tile
range band carries its colour and surface in its address (`?col=…&sur=…`). The server reads it exactly against the
collection's range data and names it in the record's words: collection, colour, surface, and size, thickness and code
where the surface's one size row gives the colour one; a withheld code is never named. A pair the band strikes through,
an id the record does not hold, or any other key answers unknownItem; a colour the record leaves unknown is named as a
question. A list saved before is named as the collection. Two colours are two items; one colour from either language is
one.

### For the security re-check

Worth attacking: the new reader (`tile-selection.ts`) and its dispatch in `enquiry-pages.ts` (configurator by slug, else
tile range); queries with ids that exist in another collection, surfaces of another record, colour ids that are object
keys (`toString`, `__proto__`: lookups use `find` on arrays, not object keys, except `explorerProps(view).formats[...]`,
reached only after the surface id matched a record surface); long ids near `isItemPath`'s 60-character value limit; the
chip words (client, visitor's storage) versus the email words (server, content).

## The samples link and the last guard

Branch `round-17/w5-enquiries` in `/home/claude/wt/w2-enquiries`, from `round-17/finalize` at `55d637d`. Two commits,
nothing pushed, worktree clean. Ports 3500–3502 (Playwright), 3510 and 3511 (my measurement servers), 3519 (my fake
mailbox); all stopped. Results in `/home/claude/round17/tools-enquiries-w3/out/` (`w5-samples.txt`, `w5-samples-mail/`,
the logs `w5-*.log`). The kit has a new group, `samples` (`kit/measure.mjs`).

### 1. What I did

| Commit | Item | What changed |
|---|---|---|
| `2137319` | The missing guard | A test in `tests/prototype/tile-selection.test.ts`: Kore with its material emptied (its page shows no range band, though its colours and surfaces exist) names nothing; plain Kore still names the pair. |
| `d0be846` | The samples link carries the choice | `selectionEnquiry` (`components/ds/RangeExplorer/selection.ts`) builds the choice item: id `choice:<range>-<colour>-<surface>`, the saved colour's words and address (`selectionHref`, `?col=&sur=`). `TileColours.tsx`: a click on the band's «Ζητήστε δείγματα» link calls `prefillEnquiry` with type samples, the pair chosen at that moment, and focus. |

**What it does.**
- With scripts: the link goes to the form on the same page, sets the type to samples and attaches the pair as a chip
  beside the collection's own chip, e.g. «Kronos Kore · Forest · GROOVE · 5x30 cm - 2”x12” · 8 mm · KO012». The email's
  «Επιλογές:» line is written by the server from the record, through the same exact reader as a saved colour
  (`exactTileSelection`); the chip's words are never used in the email.
- It follows the choice: the pair is read at the click, not at render. A visitor who changes colour or surface and
  clicks again gets the new pair; two different pairs clicked are two chips (distinct ids), the same pair twice is one.
- A struck-through pair is never attached: the band does not attach a colour its options mark unavailable on the chosen
  surface, and if one were forged into the request the server answers `unknownItem` and sends nothing.
- Without scripts: the link is `#enquiry` and the form carries the collection alone (`{"kind":"page"}`). This is the
  honest reading: the colour and surface are chosen in the page by scripts, so the server never knows them; attaching
  the server's default pair would name in the email a colour the visitor may never have looked at. The type is also not
  preset without scripts (no radio is checked; the visitor chooses one), as before this change.
- The SaveToggle beside the link is a button, not a link, so saving does not open the request.

**Tests first.** Item 1: the test passes on the base and fails when the `showsExplorer` check is removed from
`exactTileSelection` (1 failed, 24 passed; the edit was undone and `git diff` showed only the test). Item 2: the unit test
for `selectionEnquiry` was written and failed before the function existed. The Chrome test was written after the code;
against a build with `TileColours.tsx` reverted it fails (the chip count is 1, not 2; `w5-e2e-red.log`), and passes with
the change. The no-script Chrome test describes behaviour that was already so: it passes either way.

### 2. How I checked it

- Production build, through the site's action (`w5-samples.txt`, all 16 emails read), scripted from the collection
  page with its record and the pair as the band attaches them, Greek and English pages:
  - Kore Forest on GROOVE: «Kronos Kore · Forest · GROOVE · 5x30 cm - 2”x12” · 8 mm · KO012
    (…/collections/kronos-kore?col=forest&sur=groove)», with «Αίτημα: Δείγματα», «Σχετικά με: Kronos Kore».
  - SensiTerre Sabbia Cannettato on Canneté: «… · 60x120 cm · 9 mm · 781495»; Sabbia on Matte (several sizes): «Florim
    SensiTerre · Sabbia · Matte», no size or code; Cotone Grana on Matte - R10 + PTV (struck through, forged):
    `unknownItem`, no email, both languages.
  - Pierre Vive Loire on Trace: «… · 60x120 - 24”x48” · 9 mm · PV016»; Orval on Ancienne: «Kronos Pierre Vive · Orval ·
    Ancienne», the withheld code not named.
  - The English page's line carries the `/en` address; the email's words are Greek in both, as for saved colours.
  - Without scripts, the page's own form on each of the three collections in both languages: its items are
    `{"kind":"page"}` alone; the email names the collection and its page, with no «Επιλογές:».
  - The band link's address without scripts is `#enquiry` on both languages (read from the rendered page).
- Chrome (new in `enquiry.spec.ts`, Greek and English): on Kore choose Kaolin, then GROOVE, then change to Forest; click
  «Ζητήστε δείγματα»: samples is chosen, two chips, the second naming Forest GROOVE with KO012; the email's line names
  Forest GROOVE with its address. Without scripts the band's link leads to the form with one item, the page.
- `npm run lint`, `npm run typecheck`: pass. `npm run content:check`: 268 files, no problems. Whole unit suite: 288
  files, 4,425 passed, 8 skipped. `npm run build`: pass. Chrome suite (`--project=chromium --project=controls`,
  Chrome): 372 passed, 2 skipped, 0 failed, 17.5 min.

### 3. Not verified

- Two clicks on two different pairs giving two chips, in a browser: follows from the distinct ids and the form's
  dedupe by id, tested in units, not in Chrome.
- The link activated by keyboard (Enter on a link fires the same click event; not run).
- The band on the standard and kitchen layouts (`RangeExplorer`): no record shows it; it is not changed.
- An unknown colour on a real record (none exists); its email words are covered by the wave 4 test.
- Firefox and WebKit: not run (not installed). Screen readers, a real mail server, merge with other wave 5 branches.

### 4. Choices made on the owner's behalf

1. Without scripts the request carries the collection alone, not the server's default pair (reason above).
2. Each click attaches the pair of that moment and keeps earlier chips; the visitor removes a chip with its own button.
3. The type is set to samples on every click, also when the visitor had chosen another type before.

### 5. Questions for the owner

**Q4. The type without scripts.** The band's link could preset samples without scripts (for example
`?type=samples#enquiry`, read by the page), but collection pages are static and reading the query would make them
dynamic. (a) Leave it (the visitor chooses the type). (b) Make it work. Recommendation: (a).

### 6. Found outside my task

- None new. The configurators' buttons and the tile band now attach their choice in the same way.

### 7. Changes outside the Enquiries track's files

- `components/ds/RangeExplorer/selection.ts`: `selectionEnquiry` added, with an import of the type
  `EnquiryContextItem` from `components/ds/EnquiryForm/types`.
- `components/floor-bath/collection/tile/TileColours.tsx`: imports of `prefillEnquiry` and `selectionEnquiry`, the
  `struck` and `askSamples` lines, and an `onClickCapture` on the actions `div` around the existing link and save
  toggle. Nothing else in the band, and nothing in grouped cells, folding, the tile product grid or the product sheet.
- Tests: `tests/components/range-selection.test.ts` (one describe), `tests/prototype/tile-selection.test.ts` (one test),
  `tests/e2e/enquiry.spec.ts` (four tests).

### 8. Message keys added

None.

### 9. For `DECISIONS.md`

**The tile band's samples request (`2137319`, `d0be846`, branch `round-17/w5-enquiries`).** «Ζητήστε δείγματα» on a
tile range band sets the request to samples and attaches the colour and surface chosen at the moment of the click, as a
choice with the saved colour's address (`?col=…&sur=…`); the server names it from the record through the same reader,
so the email's words never come from the page. A pair the band strikes through is never attached, and if forged is
refused. Without scripts the link leads to the form with the collection alone: the server cannot know a choice made in
the page, and naming a default pair would put in the email a colour the visitor did not choose. A test now guards that
a tile query on a collection whose page shows no range band names nothing.

### For the security re-check

Worth attacking: nothing new on the server; the choice item takes the path the wave 4 reader already guards. On the
client, the capture handler reads the pair from the band's state at the click; check that a pair made unavailable by a
surface change is not attached in the moment between the change and the band moving the colour.
