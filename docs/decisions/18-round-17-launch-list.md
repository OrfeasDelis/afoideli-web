## Round 17: the launch list after the owner's questions on deployment (2026-11-22, 16:25)

**The owner's words.** Asked whether the missing search-engine pieces, the consent banner and the tracking should go on the launch list: "Do so yes." In the same exchange: "We talking hundreds and hundreds of collections", "How do i run seo afterwards or ads?" and "if we might need to build a cms would that be easy?".

**Added to the launch list.** Nothing is built by this entry; production and deployment stay paused by his word of 21 November.

- **Tracking, with a consent banner. This replaces D-10** ("None in the pages. Server logs and Search Console. No banner."), the default of R-32 he took on 20 November. The reason is his: he means to run ads, and telling which ad brings an enquiry needs a tag in the pages. The tag loads only after consent; the banner offers refusal as plainly as acceptance; the Content-Security-Policy names each host it allows; a sent enquiry is the event counted. Which platforms (Google, Meta, both) is his to say and decides the tags; until he says, nothing is added to a page. The Cookies page and the privacy notice (R-34, R-35) name what is set.
- **Link previews** (Open Graph tags and share images): R-30's remainder, open since wave 2. A share image only from a photograph whose rights are cleared.
- **Company data for search engines**, beside the two showrooms' data built under R-33. Product data stays out, as R-33 recorded: the site shows no prices.
- **A speed measurement on the staging server**, added to the staging checklist of the deployment outline (`docs/round-17/readiness.md`).
- **Redirects from the current site's addresses** stay R-31. The mechanism is built (`proxy.ts` answers 308 from `content/site/redirects.json`); the entries for www.afoideli.gr's addresses are not, and wait for R-43's facts.

**Scale, as he describes it.** Measured today: 34 collections are 4.1 MB of records and 88 MB of pictures. Records stay files behind `lib/content`; they need no database. Pictures leave git before they pass about 1 GB: the deployment outline already keeps `content/` and `public/media/` in a shared folder outside every release (R-44, option A). Long listings then need paging, deferred since the plan, and the search moves to the server. None of the three is a launch item for the 34 collections.

**An editing screen, if wanted later.** Not for launch. The agent API holds what such a screen needs underneath: drafts as changesets, the site's own schemas, publish, reject and revert, an audit log, and a publish shown without a rebuild. Missing are the screen itself (forms, picture upload, preview, approve), sign-in for staff and roles. Simple edits are a small build on that; entering a whole new collection by hand stays slower than collecting and digesting it.

**The platforms (the owner, 16:30):** "Both." Google and Meta, so the consent banner covers the tags of both, and neither loads before consent.

**Open.** Who hosts the current site and whether that server runs Node (R-43).

