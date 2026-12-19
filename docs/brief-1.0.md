# @internet4000/artist 1.0: the brief (draft, for 4www to decide)

The best portfolio for a musician, and every site the same features. Written December 2026 from the five sites in the making: ketupec, nina gaia, Romeo Natur (Open Hands Drums), Shangl Hangl, Zico (Zicomobile). None of them is live yet, so 1.0 changes freely what 0.x did: no compatibility code, each site converted by a script.

## Principles

1. **Same features everywhere; content turns them on.** A section with no content isn't shown: no menu entry, no page, no word about it. An artist who adds a first show to book gets a Shows page.
2. **A site holds only what's its own**: its content, its look (`src/theme.css`, `src/theme.js` and its components: nina's garden, ketupec's travels, Shangl Hangl's drawing, Zico's unicyclist) and one config file (address, languages, where the CMS saves). No routes, no `site.js`, no `cms.js`: a site with its own feature is a sign the package misses one.
3. **For musicians.** The words of the trade, in the CMS and the pages: releases, shows, line-ups, musicians, tours, merch, press. Not generalised for other arts until one of them asks.
4. **One CMS, the same on every site**, in the site's language (English, French, Spanish or German), the most used first, each optional field saying so, with the same names and places on every site. What a musician learns on one site works on all of them.
5. **Unchanged**: static on GitLab Pages (gitlab.com or another GitLab, such as Framagit), never a scheduled job, €0 a month, no cookies, no visitor numbers unless the site turns them on (decision 10), nothing else from another website before Play, a visitor without JavaScript still reads everything.

## What visitors find

| Section | What it shows | Comes from |
| --- | --- | --- |
| Home | photo, name, a line, a few words, what's next (a date, a release, a show) | all |
| Music | records that play in the page, with tracks and where else to listen; then media: videos, sounds, photos | package, Zico |
| Dates | what's coming, what was played, tours on a map | package, Zico |
| Projects | bands, line-ups (solo, duo, trio), aliases, a stage: each with its page | package, Zico |
| Musicians | one page each, reached from their projects | Zico |
| Shows | what an organiser can book or a student can join: concerts, workshops; who plays, how long, what's needed; a PDF to download | Romeo, Zico |
| News | the artist's posts | Zico |
| Merch | the Etsy shop, each product with its page | Romeo, Shangl Hangl |
| About | biography, press quotes linked to their source | all, Zico |
| Contact | e-mail, networks, and a message written in the page that opens the visitor's e-mail with its subject chosen (a show, a tour's stop): no form service | all, Zico |
| Pages | free pages, in the menu, the footer (legal) or nowhere | all |

Everywhere: one player that keeps playing from page to page, every page in each language, search engine data (artist, records, concerts, products, videos), photos made light at build.

## Content (one JSON per entry, as now)

| Folder | One file per | Fields (new in **bold**) |
| --- | --- | --- |
| `settings/site.json` | | name, role, genres, tagline, bio, image, location, email, networks, colours, **shop (Etsy shop name, optional section)**, **home (where tours start)** |
| `settings/sections.json` | | each section's introduction, search title and description |
| `settings/ui.json` | | any interface word |
| **`records/`** (was `releases/`) | album, EP, single, track, mix | as now, + projects |
| **`media/`** (was `videos/`) | video, sound, photo, gallery | title, address (YouTube, Facebook) or file(s), picture, projects, date, order |
| `events/` | date | date, **time, end date, kind (concert, private, tour, stop of a tour, travel)**, title, **venue picked on OpenStreetMap (name, town, region, country, position)**, projects, **with (shared bill)**, **tour**, link |
| `projects/` | band, line-up, alias, **stage** | as now, + **musicians**, **networks** |
| **`people/`** | musician | name, instrument, biography, photo, networks, order |
| **`shows/`** | what can be booked or joined | title, kind (concert, workshop…), summary, text, photo, video, who plays (projects), duration, what the host provides, good-to-know lines, button (e-mail subject or link), order; a PDF from it at each build |
| **`posts/`** | news | title, date, summary, text, photo, projects |
| **`press/`** | quote | words, source, link, date |
| `pages/` | page | as now, + **a generated list** (dates, news, shows…) |
| `shop/` | | written at each build from Etsy's feed; never edited |
| **`settings/redirects.json`** | | old address → new one (Zico's WordPress addresses; a renamed page) |

Addresses come in each site's language (`/groupes/`, `/termine/`), the package giving them in its five languages, the CMS letting an artist rename them.

## The CMS

Sections in this order: Dates, Records, Media, Shows, News, Projects, Musicians, Press, Pages, Settings. A new date starts with the five fields a concert needs (date, title, venue, link, project); tours and rare cases after. Venues are searched on OpenStreetMap (Zico's venue widget: the editor's browser asks, never a visitor's). Lists are folded, one line each; reordering by dragging. Labels and hints in English, French, Spanish or German, as the site chooses.

## What each site gains

| Site | Today its own | In 1.0 |
| --- | --- | --- |
| ketupec | look | look; dates, shows, merch when he has some |
| nina gaia | look | look; dates with a map |
| Romeo | offers, shop, PDF riders, `site.js` (163 lines) | look; offers become shows, the rest is the package's |
| Shangl Hangl | shop, `site.js`, product pages | look; musicians (Romeo, Faris) |
| Zico | everything (Astro, 26 components) | look (unicyclist, parallax, the photo growing into its page); content converted, every old address redirected, his decisions kept as content or theme |

## How it's built

- The package owns routes, hooks and CMS config: a site's `svelte.config.js` points SvelteKit's `files` at the package (to verify: if Kit refuses, `artist sync` writes the routes, gitignored).
- Maps: MapLibre (a new dependency of the package, loaded only when a map comes on screen) and map tiles made at build for the region the dates cover (`artist tiles`, kept with the site: no map service asked). Only sites with dates that have a position pay for it: a longer build, a larger site.
- Order: (1) the content model and the CMS, with conversion scripts; (2) shows, musicians, dates/tours/maps, news, press, merch, redirects, each tried on the site it comes from; (3) convert ketupec, nina, Romeo, Shangl Hangl, each passing its own tests; (4) Zico, on a branch, page by page against his current tests, switched only when nothing is lost.

## Decided (4www, December 2026)

1. **Records and media**: two collections. *Records* (`records/`: albums, EPs, singles, tracks, mixes) have tracks and where to listen. *Media* (`media/`) are everything else one watches or listens to: a video (YouTube, Facebook), an uploaded sound, a photo or a gallery, with the projects it's about. Visitors find them on the Music page (records, then media), on each project's page and on the home page; media without records make the page « Media ».
2. **The Zicomobile** is a project of kind « stage ».
3. **One advanced player for all**, as on ketupec, Open Hands Drums and nina gaia: it plays records and media (a record's tracks one after the other), keeps a list, previous and next, and keeps playing from page to page. Zico's player (one thing, then it closes) isn't the reference: it does less.
4. **News and press** are for every site.
5. **The CMS in the site's language**: its labels and hints are translated by the package in English, French, Spanish and German, and a site chooses one (`cms: { language: 'fr' }`; English by default). Zico's is French. Sveltia's own interface follows the editor's browser; the content and the pages' words are in the site's languages.
6. **Zico's player window** (large when opened from a video, small in the corner) becomes the package's way to show a video, inside the advanced player.

7. **The advanced player for Zico too**, though he chose a simpler one on 16 December: to be told to him.
8. **Never a scheduled job.** What depends on today (a date coming or past, the next one on the home page, a tour under way) is decided in the visitor's browser by a small script; the build writes every date, sorted as on the day it was built, so a page without JavaScript is still complete. Zico's daily publish goes. Today every site's dates are split into coming and past at build (`Dates.svelte`): a site not published for a while shows past concerts as coming, so this is a fix for all.
9. **A site can leave the package** (`artist eject`): the package's code is copied into the site (`src/artist/`), its imports point there, the routes and the CMS config become the site's own files, and the dependency goes. The site is then complete in its repository, built and edited as before, and gets no more updates: from then on its developer changes anything. One way only (back into the package means converting it again). Possible because the package ships its sources (JavaScript, Svelte, CSS), without a build step. The copied code stays GPL-3.0. A test ejects the demo and builds it, so that it keeps working.
10. **Visitor numbers are a site's choice** (4www, 19 December): `analytics` in `artist.config.js` names one cookieless script (Umami, for 200okrecords); off by default. A site whose owner forbids it (Romeo's) leaves it off.

11. **Visual artists too** (4www, 19 December): painters and photographers asked (J. Ballard, Clara Lane Lens, Isa Mendoza), so principle 3 opens. One package, as long as each artist only meets their own trade: *Works* (`artworks/`: painting, drawing, photograph, print, sculpture, installation; technique, size, more pictures; a series is a project), exhibitions as dates with a kind and an end. The CMS shows only the collections of the site's sections, and a site without music says People, not Musicians, and has no records, media or player. Any language a site lists is named in itself; its words are the site's (Settings › Interface words) where the package has none.

## Still to decide

7. **Romeo's shop**: one Etsy section (a setting), when he names it.
8. Each artist hears what changes on their site before it does.

## What Zico's site brings and asks (checked December 2026 from its rules, code and history)

His choices were 4www's, made with Zico on 16 and 17 December; Zico is the one to tell.

**Against a decision above, to confirm:**
- **Player**: his site had the advanced player (`ed5d7ab`, 16 Dec) and dropped it the same day for « play, title, close » (`60794ea`), after « we want everything simple ». Decision 3 brings the list back.
- **CMS words**: his CMS is in French and in his site's words (Groupes, Spectacles, Vidéos et musique, Articles), with a test for it. Decision 5 makes it English.
- **The Zicomobile**: moved out of the projects on request (« it would be its own data model », `82b5248`); a date can be Trio Zico *on* the Zicomobile (`zicomobile: true` beside `project`). As a project of kind « stage », a date needs both a band and a stage: `projects` is a list, so it holds both.
- **Menu by hand** (`settings/navigation.json`: pages and projects, with labels), not built from the sections. Proposed for all: the menu is automatic until the artist orders it in Settings.
- **Search**: taken out of his menu (« not good, remove it for now »): a page, linked from nowhere, for whoever wants it.

**Missing above, to add:**
- Dates: `open` (a stop looking for a host), `lineup` (the poster's name), a tour's drawing, the venue's OpenStreetMap id, the place written from the venue.
- Shows: setups (on the Zicomobile, on a stage), a short name, an introduction, a video.
- Projects: a logo, where the photo's focus is, a contact of their own.
- Media: captions, author, the kind worked out from the address or the file, never asked.
- Press: a title. Posts: categories, a project. Settings: postal address, logo, icon. The home page's own fields.
- Text with a body (pages, posts, projects, musicians, shows) as Markdown files, or a body field in JSON: one choice for all.
- Addresses per site, nested pages (`/a-propos/charte/`), a band's dates at `/agenda/<band>/`, `/contact/?pour=`.
- **Playback**: MP3 files and Facebook videos (the package plays neither yet); YouTube driven by messages to its frame, without YouTube's script.
- An RSS feed of news. Building fails when two entries share an address or the menu points to something gone.
- CMS: the venue widget, reordering saved in `order`, hidden kept fields, `preview_path`, folded lists, the date's form ending at « Lien ».
- Hosting: his site is on Framagit (its own GitLab address and OAuth app), not gitlab.com: the package must take any GitLab.
- A daily publish to keep the agenda current: dropped (decision 8), the browser sorts the dates.

**The conversion must keep:** `scripts/audit.mjs` (295 paragraphs verbatim, 441 links and images, 41 old addresses), `migration/dropped.json`, every address the site has today (the same list), the ~200 redirects from WordPress (zicomobile.fr is live: its addresses have visitors), the 40 journeys of `e2e/site.spec.js` (only the player's changed, as decided), and the CMS saving to Framagit.
