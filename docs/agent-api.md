# The agent API and the site password

This is for two readers: the **agent** that uploads collections and changes the site's content through the API, and the
**owner**, who approves what the agent prepared and runs the site. Everything an agent sends is a draft until the owner
publishes it; nothing reaches visitors before that.

```
agent key ──▶ changeset (a draft: records, photographs, documents) ──▶ validate ──▶ submit
owner key ──▶ review ──▶ publish (or reject with a reason) ──▶ npm run serve shows it ──▶ revert, if need be
```

What each record field means, and which part of a page it feeds, is in `scraping/README.md` ("What the collection page
shows from a record"); this document does not repeat it.

## Turning it on

1. **Make the keys.** `npm run agent:keygen` prints two new keys, once, and the lines for `.env.local`:

   ```
   Agent key (give it to the agent; it is shown once and never stored):
     <43 characters>
   Owner key (keep it yourself: it publishes, rejects and reverts):
     <43 characters>

   Put these lines in .env.local (they hold digests, not the keys), then restart the server:
     AGENT_API_KEY_SHA256=<64 hexadecimal digits>
     OWNER_API_KEY_SHA256=<64 hexadecimal digits>
   ```

   A key is 32 random bytes. The site never stores a key, only its SHA-256 digest; a lost key cannot be recovered, only
   replaced (run the command again, put the new lines in `.env.local`, restart).
2. **Put the two lines in `.env.local`** in the project folder. Git ignores it (`.gitignore`); `.env.example` names every
   variable with an empty value.
3. **Build once and serve:** `npm run build`, then `npm run serve` (not `npm start`: see "How a publish reaches the site").
4. **Check:** `curl -H "Authorization: Bearer $AGENT_KEY" http://localhost:3000/api/agent/v1/status`.

To turn the API off, remove the two lines and restart: every `/api` address then answers a bare `404`, as if there were
no API.

| Variable | What it holds | When unset |
| --- | --- | --- |
| `AGENT_API_KEY_SHA256` | the digest of the agent key | the agent key opens nothing |
| `OWNER_API_KEY_SHA256` | the digest of the owner key (must differ from the agent's) | the owner key opens nothing |
| `AGENT_DATA_DIR` | where changesets, backups, the audit log and the publish marker live; outside `content/`, `public/` and the media folder | `.agent-data/` in the project (git-ignored) |
| `SITE_ACCESS_PASSWORD_SHA256` | the digest of the site password the browser asks for itself (see "The site password") | the site is open |
| `SITE_PASSWORD` | the password of the site's own password page, as typed (see "The site password"); never beside `SITE_ACCESS_PASSWORD_SHA256` | no password page |
| `SITE_ACCESS_SUPERVISOR_SHA256` | set by `npm run serve` for its own checks; never set it yourself | |

A variable that is not a 64-digit hexadecimal digest fails closed: the server stays up, and every request it answers
(pages, files and the API alike) answers `500`, while its log names the variable but never repeats its value (the usual
mistake is pasting the key itself). Fix the setting and restart.

**On the owner's server** (`docs/history/round-17/readiness.md`, deployment outline, step 3) each release is a folder of its own,
and `content/` and `public/media` are links from the release to a shared folder outside it, so that a new release
cannot overwrite a publish. The API follows exactly those two links, each resolved once when the server process starts,
and writes photographs and documents into the folder `public/media` leads to; a link anywhere below `content/` or
`public/media`, or one put in the place of either after the start, carries no read or write. The data folder must lie
outside `content/`, `public/` and the media folder; the media folder must lie outside `content/` and the data folder,
hold neither, and not hold `public/`. Otherwise the API does not start (every `/api` request answers `500`, the log says
why), and neither do `npm run serve` and the owner's commands. Next.js serves the photographs through the link, the image
optimizer included: `tests/e2e/agent-publish.spec.ts` uploads, validates, publishes and reverts on this layout through
`npm run serve`, against the real build.

## Requests and answers

- **Address:** `http(s)://<site>/api/agent/v1/…`. No address takes a query: a request with `?…` is refused, so a key can
  never travel in an address.
- **Key:** `Authorization: Bearer <key>` on every request. Never a cookie, never a query.
- **Bodies:** JSON as `Content-Type: application/json` (UTF-8), 1 MB at most. A photograph or a document is sent as the
  raw bytes with the type its extension names (`image/jpeg`, `image/png`, `image/webp`, `image/avif`,
  `application/pdf`). A request that takes no input carries no body (or `{}`).
- **First the key.** With the API on, a request without a right key answers `401` (or `429`, see "Limits"), whatever
  its method, query or address: it learns nothing else. With the API off (no digest set), every `/api` address answers
  a bare `404`, as if there were no API.
- **Methods:** `GET`, `POST`, `PUT`, `DELETE`. With a right key, `HEAD`, `OPTIONS` and `PATCH` answer `405` with
  `Allow`. Some methods never reach the API, with a key or without: Next.js itself answers a method outside its seven
  (`PROPFIND`, say) with a bare `400`; `npm run serve` answers `TRACE` with `501` (a bare `next start` with `500`, and an
  error in its log); Node.js answers `TRACK` with `400` and closes the connection of a `CONNECT`.
- **Answers** are JSON, never cached (`Cache-Control: no-store`), with `Content-Security-Policy: default-src 'none';
  frame-ancestors 'none'` and no CORS header (the API is for server-side callers):

  ```json
  { "success": true, "data": { … } }
  { "success": false, "error": { "code": "invalid_record", "message": "…", "problems": [ … ], "problemCount": 3 } }
  ```

  A problem is `{ "file", "path", "rule", "message" }`, as `npm run content:check` reports it: `"file":
  "collections/zz-demo-alba.json", "path": "media.card.src", "rule": "rule-4"`. An answer, or a stored validation,
  carries the first 100 problems, each message cut to 500 characters, with `problemCount` saying how many there were.

## Uploading a collection, step by step

The example uses a made-up brand `zz-demo` and collection `zz-demo-alba`; `$AGENT_KEY` stands for the agent key.

1. Read the schema once: `GET /schema` gives the accepted paths, the JSON Schema of every record type, the media rules
   and the limits. Read what is there with `GET /content` and `GET /content/<path>`.
2. Make a changeset: `POST /changesets` with `{ "note": "Upload Alba by Demo" }`. Keep its `id` (`cs-` and 24
   hexadecimal digits).
3. If the brand is new, put its record: `PUT /changesets/<id>/content/brands/zz-demo.json`.
4. Upload the photographs and documents: `PUT /changesets/<id>/media/media/zz-demo/zz-demo-alba/hero.webp`, the body the
   file's bytes, `Content-Type: image/webp`. The answer gives the pixel size the records must state.
5. Put the collection record, `PUT /changesets/<id>/content/collections/zz-demo-alba.json`, naming each photograph by
   its address (`/media/zz-demo/zz-demo-alba/hero.webp`) with that width and height. Put each product the same way under
   `products/`.
6. `POST /changesets/<id>/validate`: the site's own checks on the site as it would be. Fix and put again until `"ok":
   true`.
7. `POST /changesets/<id>/submit`. From then on the changeset is read-only for the agent; the owner decides.
8. The owner reviews (`npm run agent:review -- <id>`) and publishes (`npm run agent:publish -- <id>`) or rejects with a
   reason (`npm run agent:reject -- <id> <reason>`), which the agent reads in `GET /changesets/<id>`.
9. `npm run serve` sees the publish and shows it within a few seconds. A publish can be undone with
   `npm run agent:revert -- <publish id>`.

A record is written as the content rules ask (`CLAUDE.md`, section 4), with status `review`: its `sources` name what it
was made from, a value no source gives is `null` with a sentence in its `unknown`, a conflict between sources goes in its
`flags`, and copy not yet written begins with `[PLACEHOLDER] ` (the review stage shows it; at the production stage such
copy renders nothing). `content/` holds no record with status `placeholder`, which is the test fixtures' status
(`tests/fixtures/seed`; `tests/content/seed-fixtures.test.ts` fails on one): the API refuses one, `422 invalid_record`
with the rule `gate-placeholder`, and so does a validation. Status `published` shows a record at the production
stage too, where the publish gates check it (a source, no flags, cleared rights); which records go live is the owner's
to decide.

## Endpoints

`$API` is `http://localhost:3000/api/agent/v1`. Ids, digests and keys below are made up.

### `GET /status` (either key)

```
curl -H "Authorization: Bearer $AGENT_KEY" $API/status
{"success":true,"data":{"api":"agent/v1","role":"agent","key":"0a1b2c3d","can":["read content","make, change, validate, submit and discard changesets"],"stage":"review"}}
```

`key` is the first eight digits of the key's digest, the name the audit log and changesets give it.

### `GET /schema` (either key)

```
curl -H "Authorization: Bearer $AGENT_KEY" $API/schema
{"success":true,"data":{"contentPaths":{"forms":"site/settings.json, …","required":["site/settings.json","site/navigation.json"],"neverDeleted":[…],"pageRecords":"…","status":"…","recordOf":{"collections/<id>.json":"collection",…}},"records":{"collection":{"type":"object","required":["id","slug",…],…},…},"media":{"types":{"jpg":"image/jpeg",…},"maxImageBytes":15728640,…},"limits":{…},"fieldGuide":"scraping/README.md, …"}}
```

### `GET /content` and `GET /content/<path>` (either key)

```
curl -H "Authorization: Bearer $AGENT_KEY" $API/content
{"success":true,"data":{"files":[{"path":"brands/kronos.json","kind":"entity","type":"brand","id":"kronos","slug":"kronos","status":"review"},…]}}

curl -H "Authorization: Bearer $AGENT_KEY" $API/content/collections/kronos-kore.json
{"success":true,"data":{"path":"collections/kronos-kore.json","kind":{"kind":"entity","type":"collection","id":"kronos-kore"},"sha256":"5c1e…","record":{…}}}
```

### `POST /changesets`, `GET /changesets`, `GET /changesets/before/<id>`, `GET /changesets/<id>` (either key)

```
curl -X POST -H "Authorization: Bearer $AGENT_KEY" -H "Content-Type: application/json" -d '{"note":"Upload Alba by Demo"}' $API/changesets
201 {"success":true,"data":{"changeset":{"id":"cs-0123456789abcdef01234567","note":"Upload Alba by Demo","state":"draft","operations":[],"validation":null,…}}}

curl -H "Authorization: Bearer $AGENT_KEY" $API/changesets
{"success":true,"data":{"changesets":[{"id":"cs-0123456789abcdef01234567","state":"draft","operations":3,"validation":{"ok":true,…},"decision":null,…},…],"next":"/api/agent/v1/changesets/before/cs-fedcba9876543210fedcba98"}}
```

`GET /changesets` gives the 50 newest changesets, newest first, each as a summary (its operations and its validation's
problems counted); `next` is the address of the 50 before them (`/changesets/before/<id>`, the last one shown), and
`null` on the page that holds the oldest. A page after a changeset there is none of (a draft discarded since) answers
`404`: start again from `GET /changesets`. `GET /changesets/<id>` gives the whole changeset: its operations, state, last
validation and the owner's decision. Every changeset is kept, whatever its state (a discarded draft goes).

### `PUT` and `DELETE /changesets/<id>/content/<path>` (either key, draft only)

```
curl -X PUT -H "Authorization: Bearer $AGENT_KEY" -H "Content-Type: application/json" --data @zz-demo-alba.json $API/changesets/cs-0123456789abcdef01234567/content/collections/zz-demo-alba.json
{"success":true,"data":{"operation":{"kind":"put-content","path":"collections/zz-demo-alba.json","sha256":"…","bytes":2104,"base":null,"at":"2026-11-19T15:00:00.000Z"},"changeset":{…}}}
```

A content path is one of the forms `GET /schema` gives (`contentPaths.forms`): `site/settings.json`,
`site/navigation.json`, `site/redirects.json`, `site/synonyms.json`, `taxonomy/categories.json`, `pages/<page key>.json`
or `<brands|collections|products|showrooms|moodboard>/<id>.json`; `contentPaths.recordOf` names what each holds, and
`records` its schema. `site/synonyms.json` is the search's list of synonyms, which the owner edits (round 17, wave 8,
BR-03): for each language, groups of two to twelve words in lower case that find one another in the search. The file is
optional; the validation, as `npm run content:check`, refuses a group none of whose words the records or the categories
write in that language, and a word in two groups.

The record is checked with the site's schema for its place before it is kept (`422 invalid_record` with every problem
otherwise). `base` is the digest of the published file the operation was made against (`null` for a new file): if
another publish changes that file first, this changeset can no longer be published, rather than overwrite it.
`DELETE` on a path drops the draft's put on it, or, when the draft holds none, records the deletion of the published
file. Two files are never deleted, `site/settings.json` and `site/navigation.json`, which every page needs (`GET /schema`,
`contentPaths.required`), and neither is a page record once written (`pages/<key>.json`, one for each of the nine page
keys, `contentPaths.neverDeleted`): a page record is optional, and `content/` holds none today.

### `PUT` and `DELETE /changesets/<id>/media/<media path>` (either key, draft only)

```
curl -X PUT -H "Authorization: Bearer $AGENT_KEY" -H "Content-Type: image/webp" --data-binary @hero.webp $API/changesets/cs-0123456789abcdef01234567/media/media/zz-demo/zz-demo-alba/hero.webp
{"success":true,"data":{"operation":{"kind":"put-media","path":"media/zz-demo/zz-demo-alba/hero.webp","format":"webp","width":1600,"height":1067,"bytes":184213,…},"changeset":{…}}}
```

A media path is `media/<brand>/<collection or product>/<name>.<jpg|jpeg|png|webp|avif|pdf>`, lowercase letters, digits
and hyphens, so the address holds `media/` twice. The file is checked on its bytes, never on its name or declared type:
an SVG, an HTML page or anything else named `.jpg` is refused, as is a truncated file, an image whose pixel size cannot
be read, one over 6,000 pixels a side or 12 million pixels, an image over 15 MB and a PDF over 40 MB. A photograph is
then read a second time by the image optimizer's own library (sharp, a dependency of the site): it must read the same
format and the same pixel size, and a file it cannot open is refused, since the optimizer could not show it either. A
photograph that carries an EXIF orientation other than 1 (stored one way and shown turned or mirrored, as a phone saves a
portrait) is refused too: save it with the turn applied and upload it again, so that the size the records state is the
size it is shown at. Without sharp installed, no photograph is accepted. **A file the
site already holds is never replaced** (`409 media_exists`): browsers and the image optimizer keep a photograph for
hours, so a changed photograph gets a new name and the records point to it. `DELETE` drops the draft's upload; a
published file is never deleted through the API.

### `POST /changesets/<id>/validate`, `POST /changesets/<id>/submit`, `DELETE /changesets/<id>` (either key)

```
curl -X POST -H "Authorization: Bearer $AGENT_KEY" $API/changesets/cs-0123456789abcdef01234567/validate
{"success":true,"data":{"ok":false,"problems":[{"file":"collections/zz-demo-alba.json","path":"media.card.src","rule":"rule-4","message":"/media/zz-demo/zz-demo-alba/card.webp is not a file under public/"}],"changeset":{…}}}
```

Validation is the site's own: content as it is now with the changeset laid over it goes through `npm run content:check`'s
checks (schemas, references between records, images that exist with the stated size, placeholders, the gates of the
stage), plus what no schema sees (a required file deleted, a published file replaced, a file changed since the
operation was made). In the server process these whole-site checks (of a validation, a submit, a publish, a revert and
`GET /content`) run in a worker thread, one at a time, so that the site goes on answering visitors while they run
(about 0.5 to 1 s each on today's catalogue); the worker runs the project's own source, as `node` runs every script of
the project, at the lowest priority on Linux (so that pages go first on a busy machine), ends after a minute without a
check, is given at most 1 GB, and a check taking more than 2 minutes ends it (the request then answers `500`). `npm run serve` checks a publish in a worker of its own, beside its front proxy. The
owner's commands check in place. `submit` validates again and refuses a changeset with problems
(`422 invalid_changeset`, the problems listed). `DELETE /changesets/<id>` discards a draft and its files.

### Owner only: `POST /changesets/<id>/publish`, `POST /changesets/<id>/reject`, `GET /publishes`, `GET /publishes/before/<id>`, `POST /publishes/<id>/revert`

```
curl -X POST -H "Authorization: Bearer $OWNER_KEY" $API/changesets/cs-0123456789abcdef01234567/publish
{"success":true,"data":{"publish":{"id":"pub-89abcdef0123456789abcdef","kind":"publish","state":"applied","sequence":7,"files":[{"area":"media","path":"media/zz-demo/zz-demo-alba/hero.webp","change":"added",…},…]},"changeset":{"state":"published",…}}}

curl -X POST -H "Authorization: Bearer $OWNER_KEY" -H "Content-Type: application/json" -d '{"reason":"The photographs are not cleared yet."}' $API/changesets/cs-0123456789abcdef01234567/reject
{"success":true,"data":{"changeset":{"state":"rejected","decision":{"kind":"rejected","reason":"The photographs are not cleared yet.",…}}}}

curl -X POST -H "Authorization: Bearer $OWNER_KEY" $API/publishes/pub-89abcdef0123456789abcdef/revert
{"success":true,"data":{"publish":{"id":"pub-fedcba9876543210fedcba98","kind":"revert","reverts":"pub-89abcdef0123456789abcdef","state":"applied",…}}}
```

The agent key on any of these answers `403 forbidden`. A **publish** validates once more against the site as it is now,
copies every file it will replace or delete into a backup, writes each file whole (a temporary file renamed into place),
runs the content check on the result and, if anything fails, puts every file back and records the publish as failed. If
putting back fails too, the record's note says so (`GET /publishes` shows it). Putting back stops at the file it cannot
put back; where that is a file the backup itself has lost, the note of a publish, a revert or a roll back names it, says
that it and the files listed before it in the record are left as written, and that it can be put back from the site's
last backup, the others from the backup in the data folder. A changeset is published once; a second publish answers
`409 not_submitted`. A **revert** puts a publish's files back from
its backup, only when none of them changed since and the site would still pass its checks; it is a publish of its own
and can be reverted in turn. `GET /publishes` gives the 50 newest publishes and reverts, newest first, each record whole,
and `next`, the address of the 50 before them (`/publishes/before/<id>`), or `null`. Once a changeset is published, its
copies of the photographs and documents it put are dropped, since `public/media` holds them; its records' copies stay,
so that `npm run agent:review -- <id>` still shows what it put. A changeset whose publish failed keeps its copies, to be
published again.

A process that ends in the middle of a publish (a crash, a power cut) leaves its record saying `applying`. The next
publish, revert or roll back, and `npm run serve` when it starts or replaces a server process that ended, first put it
back file by file, judged by digest: a
file as the publish left it is put back from the backup or removed, a file it had not reached is left, and a file in
neither state is left and named in the record's note. The record then says `failed`, and its changeset stays submitted.
One change runs at a time: the data folder's lock file is refreshed while a change runs (for 10 minutes at most, after
which a change still running is taken for hung), so that a long publish keeps it, and a lock left by an ended process is
broken by one process at a time. A process that is alive but stalled for more than 2 minutes, a clock set forward by
more than 2 minutes, or two machines or containers sharing one data folder can still lose a running change its lock: keep
the data folder on one machine, used by one system.

## The owner's review from the command line

**The review is `npm run agent:review -- <id>`, and only there does the owner see what a publish will put on the
site.** Publishing with the owner key over HTTP without it is publishing unseen: the API's answers show the changeset's
operations, not their content. The owner's four decisions need no HTTP call; they work on this machine's folders and
write the same audit log (key `cli`, address `local`):

- `npm run agent:review` lists the changesets not yet decided and the latest publishes. `npm run agent:review -- <id>`
  shows one changeset in full, nothing cut (a long value is wrapped over lines):
  - every record it adds, with every field (`+ website: "https://…"`); every record it changes, each value as it was
    and as it will be (`~ title.en`, `was "…"`, `now "…"`); every record it deletes, with every field that goes;
  - every file it uploads: format, pixel size, size and SHA-256; for a PDF, the count of each action token written in
    it (`/JS`, `/JavaScript`, `/OpenAction`, `/AA`, `/Launch`, `/URI`, `/EmbeddedFile`, `/SubmitForm`, `/GoToR`,
    `/RichMedia`);
  - **Links and addresses**: every value of its records that is or becomes an address a visitor can follow or a
    browser loads (links out, websites, maps, social links, the company's web address, emails and phones, photographs
    and documents, link targets, addresses written inside texts), the hosts outside the site first, then the site's own
    paths;
  - its validation against the site as it is now, the same check a publish runs first.
- `npm run agent:publish -- <id> [--accept-pdf-actions]`, `npm run agent:reject -- <id> <reason>`,
  `npm run agent:revert -- <publish id>`.

**A PDF with `/JS`, `/JavaScript`, `/Launch`, `/EmbeddedFile`, `/SubmitForm` or `/RichMedia`** is published only with
an explicit acknowledgement: `npm run agent:publish -- <id> --accept-pdf-actions`, or over HTTP the body
`{"acceptPdfActions": true}`. Without it the publish is refused, `422 pdf_actions`, naming each file and its tokens. Open
such a PDF first in a reader that runs nothing. The count reads tokens written uncompressed only: a token inside a
compressed object stream, or a name written with `#xx` escapes, is not seen, so a PDF without hits is not proved safe.

What these commands print can hold text the agent wrote. Every control character in it (an escape sequence, a carriage
return, a line break, a bidirectional override, a zero-width character) is shown as an escape such as `\u{1b}`, so that
it cannot move the cursor, rewrite or forge a line, or make a line read other than it is; the only real line breaks are
the commands' own. The API refuses such characters in a note and in a reason.

## How a publish reaches the site

Every page is rendered when it is asked for, but each server process reads `content/` and the picture list once and
lists `public/` once, when it starts. A publish is therefore shown by a new server process; nothing is rebuilt.
`npm run serve` does it:

- A front proxy holds the public port (3000 by default) and hands every request to one `next start` on `localhost`
  (ports 3001 and 3002 by default; `--port`, `--backends`, `--host`, `--poll`).
- About once a second it reads the publish marker. When the number changes it runs the content check, starts a second
  `next start` on the other port, asks it for Home, a fixed sample of pages and every address the publish touched (a
  photograph added must be served, one taken away must not, also through the image optimizer), switches the proxy to it
  between two requests, lets the old process finish what it was answering, and stops it.
- If the check fails, the new process does not start or answers a page with an error, the publish is **rolled back** from
  its backup, its changeset is rejected with the reason (`GET /changesets/<id>` shows it), and the old process, which never
  stopped, goes on serving.
- If a step cannot run at all (a publish record in the data folder that cannot be read, a check that cannot be made),
  nothing is rolled back and nothing is switched: a new process, if one was started, is stopped, the terminal says why,
  and the same publish is tried again after 5 seconds, then after 10, 20 and so on, up to every 5 minutes while the step
  keeps failing.
- When a publish took a photograph away, the image optimizer's cache is emptied first, since it would go on serving it.

Measured on this machine: a publish was visible 4.2 to 4.6 seconds after the publish call (the marker is read every
second; checking, starting and asking the new process took 2 seconds), a revert was gone 2.9 to 3.1 seconds after, and a
client asking for Home every 50 ms during two switches got 93 answers, all `200`. A visitor sees the old content until the
switch and the new content after it, and never an error page in between. A process that ends by itself is replaced
(about a second of `503`). Stop `npm run serve` with Ctrl+C: it lets the requests in flight finish (a publish among them,
within the drain time), then stops its server processes.

The front proxy passes on only requests it can frame as one: it refuses a request without `Host`, a body on `GET`,
`HEAD`, `DELETE` or `OPTIONS`, and a transfer coding other than `chunked` (each `400`). It keeps `Host` and
`Content-Length` even when a `Connection` header names them, so that no body can reach a server process as a second
request.

Without `npm run serve` (plain `npm start`), a publish lands on disk but the site shows it only after a restart; delete
`.next/cache/images` before restarting when a publish took a photograph away.

Two tests hold this: `tests/scripts/serve-main.test.ts` runs `npm run serve` whole against stand-in server processes (the
front, a publish switched in, a revert emptying the image cache, a publish rolled back, the site password's own
credentials, what it does when it starts and when it stops), and `tests/e2e/agent-publish.spec.ts` publishes one
collection from the upload to its page and reverts it, against the real build.

## Pictures

The site holds its records to the picture list, `generated/media-manifest.json`, not to the files on its disk
(`docs/architecture.md`, Pictures): a record that names a picture the list does not name fails integrity rule 4, and a
server process whose content fails answers every page with an error. The API cannot add to the list, so it refuses up
front what the site would refuse: validation, and with it submit, publish and the owner's review, holds the records a
changeset puts to the project's list (`generated/media-manifest.json` beside `content/`, `lib/agent-api/validation.ts`),
and a picture, swatch, close-up or download the list lacks is a problem of rule 4, "… is not a file in the picture
list", even when the changeset uploads the file. Otherwise the API works as it did before the list:

- `PUT /changesets/<id>/media/<media path>` keeps the upload in the changeset; validation, submit and publish check the
  records against the pictures on the server's disk, the folder `public/media` leads to, with the changeset's own
  uploads laid over them (`lib/agent-api/checks.ts`, `overlay.ts`), besides the list;
- a publish writes the photographs and documents into `public/media` and the records into `content/`, and a revert
  takes them away again; neither writes the picture list or reaches the picture store.

So a changeset can change copy and facts, and point records at pictures the list already names, as before; a new
photograph cannot reach the site through the API until a later change lets it write the list (below), and is refused
at validation rather than published and then refused by the next server process. A project with no list (the API's
own test projects) is not held to one. `tests/e2e/agent-publish.spec.ts` adds its photograph to the release's list
before the agent uploads it, as an import would.

On Vercel the pictures are read-only, by the owner's decision: the site there has no writable disk and no
`public/media`, so the API is to stay off there (set neither key digest, and it answers `404`). With either digest set
there, every `/api` request answers `500`, since the store makes its data folder and `public/media` before the API
answers anything, and a function's disk is read-only. A picture reaches the site through an import: the digest,
`npm run media:manifest`, `npm run media:upload` and a commit of the records and the list.

For the API to publish pictures again, a later change would need, at least:

1. the publish to add an entry to the list for each picture it writes (its bytes, pixel size and SHA-256 from the
   upload, its rights from the records) and the revert to take it away, inside the same backup and put-back as the
   files, so that the list is a file the API writes under the same rules as `content/`;
2. the API's checks, the refusal to replace a published file among them, to read the list with the changeset's uploads
   laid over it, rather than the disk, so that they agree with the site;
3. with `MEDIA_BASE_URL` set, the publish to upload each picture to the picture store and read it back before it moves
   the marker: the store's write token would then be on the server, for the publish alone and never for the pages, and
   a revert would leave the picture in the store, since nothing deletes there;
4. on Vercel, a store of the API's own that writes a publish as one commit of the records and the list (the Git-backed
   store under "What is not covered"), its pictures uploaded first.

## The site password

The site can ask for a password in two ways, one at a time: the browser's own prompt, for the owner's server, and the
site's own password page, for a copy on Vercel. With neither, the site is open. Setting both is an error: the server's
start hook (`instrumentation.ts`) refuses the environment, so the server stays up and answers every request, `/healthz`
included, `500`, with no `X-Robots-Tag`, and its log names `SITE_PASSWORD` and never a value (measured on
`next start`; the proxy alone, where it runs, would answer `/healthz` `503` and every other request `500`).
`/api` is behind neither: it has its own keys. Both cover the site's pages and files alike: photographs, logos, the
image optimizer, the sitemap. With `MEDIA_BASE_URL` set, though, the records' pictures are the public picture store's,
not the site's files, and no password covers them: their addresses are predictable, and the committed picture list
names every one. Next.js itself answers a few addresses before either password is asked: a doubled or trailing slash or
a backslash (`//x`, `/x/`, `\x`) gets a `308` redirect to the cleaned address, which carries no content and leads to the
password like any other.

While either password is on, the site may not be indexed (`lib/indexing.ts`): `robots.txt` disallows everything, the
sitemap lists nothing, every page says `noindex, nofollow`, and every answer of the proxy and of the API, files,
redirects and refusals included, carries `X-Robots-Tag: noindex, nofollow`. The review stage does the same with no
password. The answers that Next.js or Node.js give before either runs carry no `X-Robots-Tag`: Next.js's `308` for a
trailing or doubled slash or a backslash (above), its `500` to `TRACE` and its `400` to a method outside its seven, the
`500` of every request while the environment is invalid (above), and Node.js's own `400` or `431` to a request it
cannot read (a header of more than 16 KB, say). None of them carries a page or a file.

### The browser's own prompt: `SITE_ACCESS_PASSWORD_SHA256`

One setting turns it on: `SITE_ACCESS_PASSWORD_SHA256`, the SHA-256 of a password that
`npm run agent:keygen -- --site-password` makes (18 random bytes) and prints with its digest. **Make it no other way**:
the site holds only the digest and cannot tell a strong password from a weak one, and nothing limits how many passwords
someone may try (see below), so a password chosen by hand is not protected against guessing. Set, the site shows nothing
without it: the browser asks once (HTTP Basic: any user name, the password) and remembers it; there is no page of the
site's own, no cookie and no session.

**A right password always passes**, from any address and whatever anyone else did. A wrong one counts against its
address: after 10 in 15 minutes, that address's wrong passwords are answered `429` instead of `401`, for a minute that
doubles each time up to a day; after 100 wrong passwords across all addresses in 15 minutes, for the next 15 minutes the
wrong passwords of every address that has not given the right one in the last day are answered `429` and not counted. A
request without a password is always answered `401`, the challenge that makes the browser ask for it, and is never
counted. So this guard slows no one who has the password, and it limits no guessing either: every password is checked,
and the answer says whether it was right. Failed site passwords are not written to the audit log, which holds the API's
requests only.

### The password page: `SITE_PASSWORD`

One setting turns it on: `SITE_PASSWORD`, the password itself. **Make it with
`npm run agent:keygen -- --password-page`**, which prints 18 random bytes as 24 characters, and no other way: nothing
limits guessing (below), so a password a person chooses is not protected, however long. The owner types it **only**
into the host's environment settings (on Vercel: the project's Settings, Environment Variables, for Production and
Preview), never into a file of the repository. It is one line of 12 to 256 characters, 12 being a floor and no
protection; the spaces and line breaks around it are dropped, as around every setting, and so are those around the
password a visitor types, so that one pasted with a space after it opens. A shorter, longer or multi-line value fails
closed: every request answers `500` and the log names the setting, never its value. Set, every page asks for it on the
site's own page, `/login` in Greek and `/en/login` in English (`lib/security/password-gate.ts`,
`components/pages/LoginView.tsx`):

- **Without a session**, a page (`GET` or `HEAD`) answers `303`, never cached, to the password page of its language,
  carrying where to come back to (`?next=`); anything else (a photograph, the image optimizer, the sitemap, another
  method) answers `401` in plain text. Only what the password page itself needs passes without one: its two addresses,
  Next.js's scripts and styles (`/_next/static/chunks/`, and `/_next/static/css/` in a webpack build), the fonts
  (`/_next/static/media/*.woff2`) and the logo lockups the page shows on its light ground (`afoideli-logo-gr-ink.*.svg`
  and `afoideli-logo-en-ink.*.svg` there), and `robots.txt`. They are the same for every visitor, and no record of the
  catalogue is among them. Every other file of the build's media folder needs a session like any file: the catalogue's
  photographs and documents that components import are served from it too (`/_next/static/media/<name>.<hash>.webp`, a
  maker's journal as `.pdf`).
- **The page** is the site's own, in its design and in the page's language, with no header, menu or footer: the logo,
  a line of what to do, the password field and its button, and `EL` and `EN`. Its form is a plain HTML post to the
  page's own address, which `proxy.ts` reads before any page, so it works with scripts off. Only a form the browser says
  was sent from the site itself is taken (`Sec-Fetch-Site: same-origin`, or an `Origin` of this host), as a form sends
  it, at most 4,096 bytes.
- **The right password** sets a cookie and goes on to where the visitor was going, a path of this site only (anything
  else, another site's address among them, leads Home). The cookie holds a signed token: its version, its expiry and an
  HMAC-SHA256 over them, keyed by a key derived from the password (`lib/security/session-token.ts`). Nothing is kept on
  the server, so it holds across Vercel's short-lived instances and restarts alike, for **30 days**; **changing the
  password ends every session** (on Vercel, once a redeploy brings the new value in, below). Over HTTPS it is `__Host-site-session` and `Secure`; over plain http (the
  owner's computer, `review-site.bat`) `site-session`; always `HttpOnly`, `SameSite=Lax`, `Path=/`. HTTPS is what the
  address Next.js gives the proxy says: Vercel's edge ends TLS and says so; on the owner's server, a reverse proxy that
  ends TLS sets `X-Forwarded-Proto` (nginx: `proxy_set_header X-Forwarded-Proto $scheme;`, Caddy by default), which
  `npm run serve -- --tunnel` passes on from this machine alone.
- **A wrong password** comes back to the page, which says so, with the error summary in focus. It counts against its
  address under the same policy as the browser's prompt (above): after 10 in 15 minutes, while the address is locked
  out, and for every address that has not signed in lately while the guard's alert lasts (100 wrong passwords from
  anywhere in 15 minutes), the page says that many wrong passwords have been tried lately, naming nobody's, and that
  the right one is accepted, and names no time to wait, since a right password always passes, at once. **Every refused
  submission waits a second** before its answer.

**What protects the password page, honestly.** Nothing in the site slows guessing, on one server process or on
Vercel's many. Every password is checked, the right one first and answered at once: the lock-out changes only the
words of a wrong answer, the second's wait delays only wrong answers, and guesses sent side by side never wait for one
another, so a guesser goes as fast as the host lets requests through. **What protects the site is a password nobody
can guess**: the one `npm run agent:keygen -- --password-page` makes is out of reach of guessing at any rate a host
allows; one a person chooses (a name, a year, a few common words) is not, whatever its length. On Vercel, a rate-limit
rule of its Firewall on `POST` requests to `/login` and `/en/login` (a fixed window per address, on the Pro plan,
shared by every instance) is the one thing that can slow guessing, and it caps what a flood of guesses costs; it is
optional once the password is generated.

**On Vercel**, the proxy needs the request's body to read the form: leave Vercel's `skipMiddlewareRequestBody` (in
`vercel.json`) and `VERCEL_SUPPORT_LARGE_REQUEST_BODY` unset. With either, every submission answers `400`, and the
function's log says once why. Vercel's image optimization fetches the site's own photographs (`/categories/`,
`/showrooms/`, `/floor-bath/`, `/brands/`) for itself; whether that fetch passes through the proxy, which would refuse
it, is not known from here: after the first deployment, check that a category page's photographs show once signed in
(the records' pictures come from the picture store, which the optimizer fetches directly). A setting reaches only the
deployments made after it is saved: a changed `SITE_PASSWORD` applies, and ends every session, once a redeploy goes
live, and an Instant Rollback brings back the value of the deployment it returns to (no password at all, for one made
before the setting existed). Set it for Production and Preview alike; Vercel's Deployment Protection, on by default,
also keeps preview deployments behind Vercel's own login.

### Both: the optimizer's own fetch, and `npm run serve`

The image optimizer fetches the photograph it shrinks with a request of its own that carries no headers, so no password
and no cookie. Such a request (no `Host` header) is let through for a photograph only once per optimizer request for it
that passed, within 5 seconds (`lib/security/optimizer-grants.ts`). `npm run serve`'s front proxy refuses every request
without `Host`, so this cannot be used from outside; on a bare `npm start`, an HTTP/1.0 client could fetch a photograph
in those seconds, but only by its exact address, just after someone with the password asked for it. This cannot be
narrowed further there: Next.js gives the optimizer's own request the visitor's connection, so the one thing that tells
it apart from an outside request is the address in its `X-Forwarded-For`, and on a bare `npm start` any client can name
any address there (`next/dist/server/base-server.js` keeps one a client sends). The optimizer refuses, `400`, every
address that is not a photograph of the site's image folders, before it reads or logs it.

`npm run serve` checks a new server process with a one-time password of its own (`SITE_ACCESS_SUPERVISOR_SHA256`, 32
random bytes, over Basic) whenever either password is on; both gates take it.

## Limits

| What | Limit |
| --- | --- |
| JSON body | 1 MB (1,048,576 bytes) |
| Photograph (JPEG, PNG, WebP, AVIF) | 15 MB; 6,000 pixels a side; 12 million pixels (the site's largest photograph has 5,320,000; the optimizer decoding a 50-million-pixel AVIF took a server process from 156 MB to 892 MB, and four at once to 1,392 MB) |
| Document (PDF) | 40 MB |
| A record's shape, checked before its schema | lists of 2,000 items, objects of 200 keys, 16 levels, 25,000 values in all (the site's largest record has 155, 25, 7 and 1,844); beyond them `422 invalid_record` with one problem |
| Operations in a changeset | 500 |
| Bytes of the files of a changeset | 250 MB, of which the records at most 8 MB (all of `content/` is 1.8 MB) |
| Open changesets (drafts and submitted) | 10 |
| Problems in an answer or a stored validation | 100, each message 500 characters at most, with `problemCount` beside them |
| Requests with a body, and whole-site checks, one server process takes at once | 4 and 2 (the checks run one at a time in a worker thread, the second waiting); beyond them `503 busy` with `Retry-After` |
| A whole-site check in the worker | 2 minutes, then the worker is ended and the request answers `500`; the worker's heap 1 GB |
| Note / reason | 500 / 2,000 characters |
| Requests | 600 a minute per key, 1,200 per address |
| Uploads (every `PUT`) | 120 a minute per key, 240 per address |
| Requests that check the whole site (`GET /content`, validate, submit, publish, revert) | 30 a minute per key |
| Wrong API keys and wrong site passwords (a guard each, one policy) | 10 wrong in 15 minutes from one address: its wrong attempts are answered `429` (the password page: sent back saying so, with no time to wait) for 1 minute, doubling each time to a day (forgotten after a quiet day); 100 wrong across all addresses in 15 minutes: for 15 minutes the wrong attempts of addresses that did not authenticate in the last day are refused and not counted; an IPv6 address counts by its /64. A right key or password always passes |
| The password page's form | 4,096 bytes; every refused submission waits 1 second |
| A change waiting for another to finish | 15 seconds, then `503 busy` |
| The audit log | 16 MB a file, then renamed (past 16 MB only while the rename is refused); the newest 32 renamed files kept (about 528 MB in all) |
| A page of `GET /changesets` or `GET /publishes` | 50 |

The guards, one for the site password (in `proxy.ts`, whichever of the two is on) and one for the API (in its handler),
are separate, with the same policy. Neither refuses a right key or password, so neither can be used to keep anyone
out, and so neither limits guessing either: every key and password is checked, and the answer says whether it was
right. What protects them is that nobody can guess them: 32 random bytes for each API key and 18 for either site
password, all made by `npm run agent:keygen` (`-- --site-password`, `-- --password-page`); `npm run serve`'s own checks
of a new server process use a one-time password of 32 random bytes. A wrong API key that is counted goes to the audit
log; one answered `429` is written nowhere, so a flood adds at most the ceiling's lines. A right key's requests refused
for its rate limits (`429 rate_limited`) are written once a minute at most, one line for all of them, so that a key
looping past its limits adds a line a minute, not one per request.

These limits are kept in memory: they cover one server process, and a restart, or a switch to a new server process,
starts them from zero; on Vercel each instance keeps its own, as it keeps the enquiry form's. A copy hosted on the
internet also needs a limit at its edge (its proxy or CDN), which is the only thing that can slow guessing. An address
is the visitor's own only when visitors reach `npm run serve`'s port directly.
Anything on this machine that connects to `npm run serve` on the visitor's behalf, a reverse proxy for HTTPS (nginx,
Caddy) or an HTTP tunnel (cloudflared, `ngrok http`), makes every visitor arrive from this machine's address, unless
`npm run serve` is started with `--tunnel`: the front then takes the visitor's address from the last `X-Forwarded-For`
entry, which the proxy or tunnel appends, for requests from this machine only. Without it every visitor shares one
address: one lock-out here, and one budget of the enquiry form's limits, so that five requests from anyone close the form
to everyone for ten minutes (`lib/mail/limits.ts`; the server writes `enquiry: every request comes from this machine's
address…` once when it sees this). **Behind a reverse proxy on this machine**, start
`npm run serve -- --tunnel --host=127.0.0.1` (the front's port then answers this machine only) and have the proxy pass
the visitor's `Host` on and append the client's address to `X-Forwarded-For`. With nginx:
`proxy_set_header Host $host;` and `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` (nginx's default
`Host` is the upstream's address, and then every enquiry form fails Next.js's check of the request's origin), and, for
the password page's `Secure` cookie, `proxy_set_header X-Forwarded-Proto $scheme;`, whose last entry `--tunnel` passes
on. Caddy's `reverse_proxy` passes `Host` on and sets `X-Forwarded-For` and `X-Forwarded-Proto` by default; confirm them
in staging. **`--tunnel` needs a
proxy or tunnel that appends the address**: a TCP tunnel (`ngrok tcp`, `ssh -R`) adds no header, so with `--tunnel` any
visitor could name any address. On a bare `npm start` a client can name any address in `X-Forwarded-For`: it can spread
its wrong attempts over invented addresses, or charge them to someone else's address so that that address's wrong
passwords are answered `429`; it cannot keep out anyone who has the password, and it gains nothing towards guessing,
which no guard limits anyway.

## Error codes

| Code | Status | Meaning |
| --- | --- | --- |
| `bad_request` | 400 | the body is not the object the address takes, or a header is malformed |
| `invalid_path` | 400 | a content or media path outside the rules |
| `invalid_id` | 400 | an id that is not the generated form (`cs-…`, `pub-…`) |
| `invalid_json` | 400 | the body is not JSON, or not UTF-8 |
| `query_not_allowed` | 400 | the address has a query |
| `unexpected_body` | 400 | a body sent to an address that takes none |
| `unauthorized` | 401 | no key, or a wrong one (the same answer for every way of being wrong) |
| `forbidden` | 403 | the agent key on an owner address |
| `not_found` | 404 | no such address, changeset, publish or file |
| `method_not_allowed` | 405 | a method the address does not take (see `Allow`) |
| `conflict` | 409 | a publish that is not applied cannot be reverted |
| `media_exists` | 409 | the site already holds that file |
| `not_draft` | 409 | only a draft can be changed, submitted or discarded |
| `not_submitted` | 409 | only a submitted changeset can be published or rejected, once |
| `changed_since` | 409 | a file changed after the operation (or publish) was made against it |
| `payload_too_large` | 413 | the body is over its limit |
| `unsupported_media_type` | 415 | a wrong or missing `Content-Type` |
| `invalid_record` | 422 | the record fails its schema (`problems` lists each field) |
| `invalid_media` | 422 | the file is not what its name says, incomplete, or over a pixel limit |
| `required_file` | 422 | a required file cannot be deleted |
| `invalid_changeset` | 422 | the changeset (or a revert) would bring problems to the site (`problems`) |
| `limit_exceeded` | 422 | too many operations, bytes, record bytes or open changesets |
| `pdf_actions` | 422 | the changeset holds a PDF with blocking action tokens: publish with `--accept-pdf-actions` or `{"acceptPdfActions": true}` |
| `rate_limited` | 429 | too many requests or failed attempts (see `Retry-After`) |
| `internal_error` | 500 | something failed inside; the message names nothing of the server, its log has the details |
| `publish_failed` | 500 | a publish or revert failed and its files were put back, or the message says which could not be |
| `busy` | 503 | another change holds the data folder, or the process takes as many uploads or whole-site checks as it can at once (see `Retry-After`) |

## What each key can do, and what is kept where

- **The agent key** reads everything in `content/`, and makes, changes, validates, submits and discards changesets. It
  cannot publish, reject or revert, cannot write a file outside its changeset folder, cannot replace or delete a
  published photograph, and nothing it sends reaches visitors without the owner. Someone holding it can fill the data
  folder up to the limits above, read the site's content and propose any change that passes the site's checks.
- **The owner key** can do everything the agent key can, and publish, reject and revert; someone holding it can change
  the site's content (within what the checks accept) and undo publishes. Keep it off the agent's machine. Both keys go
  over the network on every request: anywhere but this machine or a trusted local network, serve the site over HTTPS.
  The site sends `Strict-Transport-Security: max-age=63072000` (two years) in production, without `includeSubDomains`
  and without `preload`: those would hold every subdomain of the owner's domain to HTTPS from the first visit. Add them
  at the edge once every subdomain is served over HTTPS.
- **The data folder** holds every changeset and every publish with its backup, for ever (the owner's word of
  2026-11-22: keep the history; each list reads a record again only when it changed, so a long history costs a list
  little), the audit log (`audit.jsonl`: one line per API change, per counted wrong API key and per owner command, with
  time, role, key name, address, method, path, ids and outcome; never a key or a body; wrong site passwords are not in
  it) and the publish marker. If it is lost, the
  published site is unaffected, but drafts, the history and the backups go with it: no publish can then be reverted.
  Back it up with the project. Nothing but the owner reads the audit log. It keeps itself to a size: when the next line
  would take `audit.jsonl` past 16 MB, the file is renamed `audit-<time of that line>-<random>.jsonl` (the names sort by
  time) and the line begins a new `audit.jsonl`; the newest 32 renamed logs are kept and older ones are removed, so the
  log holds at most about 528 MB however long a key runs at its limits. Normal use writes a few hundred lines a day, of
  about 300 bytes each, so a renamed log is years of it, and the daily backup of the deployment outline (step 9) keeps
  each before it goes. No line is lost when two processes write at the moment of a rename. Nor is one lost while the
  full log cannot be renamed (on Windows, while another program, a backup or a virus scanner, holds it open): the line is
  written past 16 MB, the server's log says "the audit log could not be kept to its size", and the next line tries the
  rename again, so the log passes its size only while the rename is refused. A renamed log that cannot be removed goes at
  the next rename.

## What is not covered

- No browser screen for the API: the owner decides from the command line or with the owner key.
- No deleting of published photographs or documents (they stay in `public/media/` when their records go), and no
  changing of the record schemas, templates or code: the API writes `content/` and `public/media/` only, never the
  picture list or the picture store (Pictures, above).
- No sending of enquiries, no database, no hosting set-up (TLS, tunnel, firewall).
- No scan of a PDF's contents. A document is checked to be a whole PDF of at most 40 MB, and visitors' browsers download
  it rather than open it (`Content-Disposition: attachment`) under a policy that runs nothing (`sandbox`); but a PDF can
  carry scripts or actions that some desktop readers run. The owner should open the documents of a changeset in a
  reader that runs no scripts, or in the browser, before publishing.
- No shared cache in front of a copy with a site password. Next.js marks static files and optimized photographs
  `Cache-Control: public`, which allows a shared cache (a CDN, a company proxy) to keep a response to a visitor who gave
  the password and hand it to someone who did not. Put no such cache in front of a password-protected copy, or set it to
  cache nothing there. Vercel's own network runs the proxy before its cache, so every request meets the password there.
- No way to sign out of the password page but to clear the cookie or wait its 30 days; changing `SITE_PASSWORD` signs
  everyone out.
- One store only, on this machine's disk (`lib/agent-api/store/fs-store.ts`). For a host that keeps no files written at
  run time (Vercel), a Git-backed store would implement the same interface (`lib/agent-api/store/types.ts`) over a
  repository: read `content/` and the picture list from the deployed commit, upload a publish's pictures to the picture
  store, write the publish (its records and the list) as one commit for the host to build and deploy, keep changesets
  and the audit log in a branch or another store, and take the lock as a ref update that fails when the ref has moved.
