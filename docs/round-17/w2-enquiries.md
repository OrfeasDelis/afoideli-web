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
