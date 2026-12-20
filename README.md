# @internet4000/artist

A website for someone who makes things (music first; video, photography, handwork next): works that play in the page, media (videos, sounds, photos), dates, a biography and free pages, in several languages. Visitors are not tracked, and no player (Bandcamp, SoundCloud, Spotify, YouTube, Facebook) is contacted before they press play.

Its content comes from one of two places, and shows the same:

- **Files** in the site's repository, edited in [Sveltia CMS](https://github.com/sveltia/sveltia-cms), built into a static site (GitLab or GitHub Pages, €0 a month). Used by ketupec, nina gaia, Romeo Natur, Shangl Hangl and 200ok records.
- **Records in the person's own atproto account** (the one their Bluesky handle is): written at <https://artist.internet4000.com/edit/>, shown at `https://artist.internet4000.com/@their.handle`, readable by any app, site or agent. See [docs/atproto.md](docs/atproto.md); the record types are in [lexicons/](lexicons/); the app is in [app/](app/).

`npm i @internet4000/artist`. Demo: <https://artist.internet4000.com/@demo.test/>.

## What a site gets

- **A frame**: the name and the menu on top, the page in a pane that scrolls, the player bar and a footer with the languages and the profiles' icons.
- **Home**: who (where, what, genres), the latest release ready to play, the next dates.
- **Music**: records grouped by kind (albums, EPs, singles, tracks, mixes), as a grid of covers, a list or a slideshow (the visitor chooses; it opens as a grid when at least half of them have a cover); each release has its page with play, where else to listen, tracks (with their own links), label and story. After the records, the media: videos, sounds and photos, each with its picture; the page is « Media » when there are no records.
- **A player that keeps playing** while visitors move around the site, with a queue of every release that can play, previous, next and shuffle. It appears with the first Play. The profiles that play as a whole (Spotify, SoundCloud) are at the end of the music page. It plays the first address of a release that can be embedded: Bandcamp, SoundCloud, Spotify or YouTube; SoundCloud, YouTube and Spotify show their time and are controlled from the bar.
- **Dates** (upcoming, or where to follow them; past ones; pages for organisers such as a rider), **About**, **Contact** (profiles, booking), and **free pages**, each in the menu, on the dates or contact page, in the footer (legal notice, privacy), or only at their address. A section without content stays out of the menu until it has some.
- **Projects** (optional, `sections: ['projects', …]`): an artist's bands, line-ups (solo, duo, trio) and aliases, each with its page: photo, story, profiles, then the music, videos and dates that name it (their « Projects » field in the CMS). A release says whose it is. A project without a photo shows its newest cover. Without the section, a site is one artist, as before.
- **Musicians**: who plays, each with their page (photo, instrument, story, profiles, the projects they play in), listed on their projects' pages, or on About for a site without projects; `sections: ['musicians', …]` gives them a page of their own in the menu.
- **Languages**: English, Spanish, French, German and Romanian interface out of the box; any other can be added and translated in the CMS. The first language lives at `/`, the others at `/es/`, `/fr/`…
- **For search engines and agents**: canonical and hreflang links, sitemap.xml, robots.txt, llms.txt.
- **Small movements**: the frame closes around the page at the first load, each page's parts rise into place, a site's background changes colour from page to page; none of it for visitors who ask for less motion (`--enter`, `--stagger`, `--veil-duration`).
- **Light images**: artists upload photos as they are; the build makes each in several widths (WebP), so a phone downloads a small one, and a blurred stand-in shows until it's there, then sharpens into it. A site's own components can use it: `import Img from '@internet4000/artist/Img.svelte'`. What's on screen first loads first, the rest when scrolled to.
- **The CMS** at `/admin/`, generated from the site's languages: Music, Dates, Videos, Pages, Settings (the artist, their profiles, colours, each page's introduction, and every interface word). Its preview pane shows the entry as the site will: the same components, in the site's frame and theme. It speaks the site's first language when that is English, French, German or Spanish (or `cms.locale`); its thin route passes the config: `cmsPage(config)`.

## Make a site

1. Create a GitLab project named `<group>.gitlab.io` (the site will be at `https://<group>.gitlab.io/`), and copy into it, from this repository: `src/routes/`, `src/app.html`, `src/hooks.server.js`, `src/params.js`, `src/site.js`, `static/favicon.svg`, `vite.config.js`, `tsconfig.json` (its `maxNodeModuleJsDepth` lets TypeScript read the package, which is JavaScript with JSDoc), `.gitignore`, and `ci/gitlab-ci.yml` as `.gitlab-ci.yml`: one quick job that builds and publishes, about a minute (images already made are kept between runs). Run `bun run verify` (types, browser tests) yourself before each commit of code.
2. In `bunfig.toml`, install only versions a week old, except this package's:

   ```toml
   [install]
   minimumReleaseAge = 604800
   minimumReleaseAgeExcludes = ["@internet4000/artist"]
   ```

3. `bun add @internet4000/artist` and `bun add -d @sveltejs/kit @sveltejs/adapter-static @sveltejs/vite-plugin-svelte svelte vite svelte-check typescript`, then in `package.json`: `"dev": "vite dev"`, `"build": "artist build"`, `"check": "svelte-kit sync && svelte-check"`.
4. Write `artist.config.js`:

   ```js
   import { defineArtist } from '@internet4000/artist/config';

   export default defineArtist({
   	url: 'https://name.gitlab.io',
   	locales: ['en', 'es', 'fr', 'de'], // the first one is at /
   	cms: { repo: 'name/name.gitlab.io', appId: '…' },
   	// Optional:
   	sections: ['home', 'music', 'dates', 'about', 'contact'], // the menu, in order (default: music, dates, about, contact); add 'projects' for bands, line-ups, aliases, 'press' for what was written about them
   	paths: { dates: 'events' }, // another address for a section
   	next: true, // each page ends with a link to the next one
   	musicView: 'grid', // the music page in one view only; without it, visitors choose grid, list or slideshow
   	forms: ['https://xxxx.sibforms.com'], // where the site's own forms (a newsletter) may send; without it, only to the site itself
   	csp: { 'frame-src': ['https://player.vimeo.com'], 'worker-src': ['blob:'] }, // what the pages may load besides the package's: whole https addresses, or 'self', 'blob:', 'data:'
   	// (the players' hosts are added for the players the content uses, and only those: no Facebook frame on a site without a Facebook video)
   	redirects: { '/old-page/': '/new/' }, // old addresses that lead to new ones: a _redirects file, written by artist build
   	offers: { concert: 'live', workshop: 'workshop' }, // what can be booked or joined (Offers in the CMS), by kind: each a poster on that page (a page of the CMS), the first of each on the home page; a theme draws its own with views.offers
   	dates: { en: 'en-GB' }, // how a language writes dates (16 March 2026)
   	analytics: { script: 'https://eu.umami.is/script.js', attributes: { 'data-website-id': '…' } }, // visitor numbers, off without it: one cookieless script, its host the only one allowed
   });
   ```

5. Content: `bunx artist import-bandcamp https://name.bandcamp.com` brings every release (title, date, cover, tracks, credits, player); the rest is written in the CMS. Or from an atproto account: `bunx artist import-atproto their.handle`. And the other way: `ARTIST_APP_PASSWORD=… bunx artist push their.handle` writes the site's content to the account (an app password, never in a file).
6. The CMS signs in with GitLab: in GitLab, *Edit profile › Applications › Add new application*, name it after the site, redirect URI `https://name.gitlab.io/admin/`, **not** confidential, scope `api`. Put its *Application ID* in `cms.appId`. Editors need Developer access to the project. `/admin/?test=true` opens the CMS on a throwaway copy, without signing in.

## Make it look like the artist

Every site has the same features; its look is its own. Colours (background, text, accent) are content: *Settings › Artist › Colours*. Anything else goes in `src/theme.js` (optional), which the layout and the CMS preview both use:

```js
import './theme.css'; // fonts, tokens (--link, --font-display…), any rule: it wins over the package's (layered) CSS
import Garden from './Garden.svelte';

/** @type {import('@internet4000/artist/theme').Theme} */
export default {
	Background: Garden, // drawn behind the frame
	icons: { residentadvisor: '<svg viewBox="0 0 24 24">…</svg>' }, // icons Simple Icons doesn't have
	// Frame: Sidebar, // a frame of its own instead of the package's name, menu, player and footer
};
```

A `Frame` gets `{ data, path, current, page }`: the layout's data (artist, `nav`, `ui`, `queue`…), the page's path, `current(path)` (is this menu entry the page?) and the page to render (`{@render page()}`, in its `<main id="content">`). It may keep the package's player: `import { Player } from '@internet4000/artist'`, `<Player ui={data.ui} queue={data.queue} name={data.artist.name} />`. A site with a layout and pages of its own can use it too: `import Player from '@internet4000/artist/Player.svelte'` (alone: the package's index also brings its layout's styles) and `import '@internet4000/artist/styles/player.css'` (the player's styles alone, which it places and colours with the tokens), and play buttons written as HTML, `<a href="https://www.youtube.com/watch?v=…" role="button" data-artist-play="slug">`: pressed, it plays that entry of `queue`; without JavaScript the link opens it. They get `data-current`, and `aria-pressed` while it plays.

and in `src/routes/[[lang=locale]]/+layout.svelte`: `import theme from '../../theme.js'` and `<Layout {data} {theme}>`.

The tokens are in [tokens.css](src/lib/styles/tokens.css). The ones that change a site's character most:

| Token | What it does |
|---|---|
| `--hr`, `--hr-active`, `--hr-mark` | the horizontal rules, the one of the row under the pointer, the square under a title; `transparent` removes them |
| `--hr-patch` | what's behind a row's words, interrupting its line; `transparent` when there are no lines |
| `--frame-gap` | the space between the menu, the page, the player and the footer, and around them |
| `--radius-s`, `--radius`, `--radius-l` | the corners: covers and the page, buttons and cards, the bars |
| `--frame-line` | the frame's outlines, blended so they're the opposite of what's behind; `#fff` is the full opposite |
| `--highlight`, `--on-highlight` | what is filled (the current tab, the chosen view, Play) and its text; the text's colour by default |
| `--veil` | what covers the background so the text stays readable |
| `--chrome`, `--chrome-border` | the bars' surface, and the lines inside them |

## Search engines

Every page has a title, a description, its other languages, a picture for sharing and, where it applies, what it is in schema.org's words: the artist, a video, a record, a concert. `searchTitle` and `description` say it better than the menu's word ("Drum workshop in Berlin" rather than "Workshop").

## A site's own pages

`createSite(config, files, { paths })` and `artist(config, { paths, files })` add pages of your own (addresses in no language) to the build and the sitemap. The page's data may bring `head: { title, description, image, things }`, `things` being schema.org objects; a page the package doesn't draw has `view: 'custom'` and puts `<Head {data} />` first.

## Update


From 0.x to 1.0: `bunx artist migrate` moves `releases/` to `records/` and `videos/` to `media/` (with their files in `static/media/`), takes `'videos'` out of the sections (videos are on the music page, which is « Media » when there are no records), and lists what the site's own code still says about them.
`bun update @internet4000/artist`, then `bun run build` and look at the site before pushing. Versions follow semver: a minor version never asks a site to change its files; a major one says what to change in its release notes.

## Content

Files in `src/content/`, one JSON per entry, written by the CMS. Translated fields sit under each language, the rest under the first one:

```json
{ "en": { "title": "Naturlove", "date": "2018-01-14", "kind": "album", "about": "…" }, "es": { "about": "…" } }
```

| Folder | One file per | Fields |
| --- | --- | --- |
| `records/` | album, EP, single, track, mix | title, date, kind, label, cover, coverAlt*, links (addresses, the first playable one is the player), about*, tracks { title, duration, links }, player (Bandcamp's number, filled by `artist sync`) |
| `people/` | musician | title, instrument*, image, imageAlt*, about*, links, order; a project lists its own (`people`), in its order |
| `artworks/` | painting, drawing, photograph, print, sculpture, installation (Works in the CMS, section `works`) | title*, date (a year is enough), kind, technique*, size, image, imageAlt*, more { image, alt }, about*, projects (its series), order |
| `events/` | date: a concert, an exhibition, a performance, a screening | date, end (what lasts stays coming until then), kind, title*, venue, city, country, url |
| `media/` | video, sound, photo | title*, url (YouTube, SoundCloud…), file (a photo), fileAlt*, date, thumbnail (filled by `artist sync`); the kind comes from the address or the file |
| `pages/` | page at `/<file name>/` | title*, body*, place (menu, dates, contact, footer, none), order, searchTitle*, description* |
| `settings/site.json` | | name, role*, genres, tagline*, bio*, image, imageAlt*, location, email, links, theme { paper, ink, accent } |
| `settings/sections.json` | | for home, projects, music, dates, about, contact: { intro*, searchTitle*, description* } |
| `settings/ui.json` | | any interface word*, to change the default wording |

`*`: translated. Images live in `static/media/<folder>/<entry>/`.

## Commands (in a site)

- `artist map`: where each kind of content is (its folder, its name in the CMS, its page, how many), and the entries that look misplaced: a band entered as an album, a profile's address as a medium, a date far from today, a translation tool's sentence left in a text. It reads only: what to move is the artist's decision. Start here, person or agent, when the content seems in the wrong place.
- `artist build`: `artist sync`, the static build in `build/`, `404.html`, and the CMS preview (`build/admin/preview.js`). A site linked to an atproto account (`atproto` in artist.config.js) first reads it into `src/content` and `static/media/atproto` (both then ignored by git), and has no CMS: it is edited at artist.internet4000.com/edit/, and visitors' browsers show what changed since the build (docs/atproto.md).
- `artist sync`: fetches what the pages need from Bandcamp and YouTube, once, and writes it into the content: Bandcamp's player number for a release that has only its address, a YouTube video's thumbnail (kept on the site, so visitors don't load it from YouTube).
- `artist import-bandcamp <url>`: every release of a Bandcamp page; existing files are left alone.

## Bugs and ideas: open an issue

Working on a site made with this package, as a person or an AI agent, and found a bug, or something every artist would use? You are welcome to open an issue: <https://github.com/internet4000/artist/issues/new/choose>.

- **Say**: the site's address and the package's version (in its `package.json`); what you did, what you expected, what happened (a screenshot, the browser); for an idea, which artist it helps and why.
- **Where a fix goes**: what is the site's own (its content, `src/theme.js`, `src/theme.css`, its own views) is fixed in the site; what every artist would need goes into the package, through an issue first. `artist map` helps tell the two apart for content.
- **An agent without access to GitHub** writes the issue's title and text for its person to post, and says so.

## Develop the package

This repository is the package (`src/lib/`) and its demo site (the rest), which is also the template for a new site. `bun run dev`, `bun run verify` (types, unit tests, build, browser tests with savoir-faire's quality gate). A tag `vX.Y.Z` matching `package.json` publishes the package from CI.

GPL-3.0.
