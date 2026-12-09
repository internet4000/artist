# @hwww/artist

A website for a musician or a band: releases that play in the page, dates, videos, a biography and free pages, in several languages, edited in [Sveltia CMS](https://github.com/sveltia/sveltia-cms) and published as a static site on GitLab Pages, for €0 a month. Visitors are not tracked, and no player (Bandcamp, SoundCloud, Spotify, YouTube) is contacted before they press play.

It's a package: each artist's site installs it, holds only its own content, and gets the improvements by updating it. Demo: <https://hwww.gitlab.io/artist/>. Used by <https://ketupec.gitlab.io/>.

## What a site gets

- **Home**: the artist, the latest release ready to play, the other releases, the next dates, videos.
- **Music**: every release with its cover; each release has its page with play, where else to listen, tracks and story.
- **A player that keeps playing** while visitors move around the site. It plays the first address of a release that can be embedded: Bandcamp, SoundCloud, Spotify or YouTube.
- **Dates** (upcoming and past), **Videos**, **About** (biography, profiles, contact), and **free pages** (press kit, rider…), each in the menu if wanted.
- **Languages**: English, Spanish, French and German interface out of the box; any other can be added and translated in the CMS. The first language lives at `/`, the others at `/es/`, `/fr/`…
- **For search engines and agents**: canonical and hreflang links, sitemap.xml, robots.txt, llms.txt.
- **The CMS** at `/admin/`, generated from the site's languages: Music, Dates, Videos, Pages, Settings (the artist, their profiles, colours, and every interface word).

## Make a site

1. Create a GitLab project named `<group>.gitlab.io` (the site will be at `https://<group>.gitlab.io/`), and copy into it, from this repository: `src/routes/`, `src/app.html`, `src/hooks.server.js`, `src/params.js`, `src/site.js`, `static/favicon.svg`, `vite.config.js`, `tsconfig.json` (its `maxNodeModuleJsDepth` lets TypeScript read the package, which is JavaScript with JSDoc), `.gitignore`, and the `.gitlab-ci.yml` of [ketupec.gitlab.io](https://gitlab.com/ketupec/ketupec.gitlab.io) (it has no publish job).
2. Tell Bun where the package is, in `bunfig.toml`:

   ```toml
   [install]
   minimumReleaseAge = 604800
   minimumReleaseAgeExcludes = ["@hwww/artist"]

   [install.scopes]
   hwww = "https://gitlab.com/api/v4/projects/90079481/packages/npm/"
   ```

3. `bun add @hwww/artist` and `bun add -d @sveltejs/kit @sveltejs/adapter-static @sveltejs/vite-plugin-svelte svelte vite svelte-check typescript`, then in `package.json`: `"dev": "vite dev"`, `"build": "artist build"`, `"check": "svelte-kit sync && svelte-check"`.
4. Write `artist.config.js`:

   ```js
   import { defineArtist } from '@hwww/artist/config';

   export default defineArtist({
   	url: 'https://name.gitlab.io',
   	locales: ['en', 'es', 'fr', 'de'], // the first one is at /
   	cms: { repo: 'name/name.gitlab.io', appId: '…' },
   });
   ```

5. Content: `bunx artist import-bandcamp https://name.bandcamp.com` brings every release (title, date, cover, tracks, credits, player); the rest is written in the CMS.
6. The CMS signs in with GitLab: in GitLab, *Edit profile › Applications › Add new application*, name it after the site, redirect URI `https://name.gitlab.io/admin/`, **not** confidential, scope `api`. Put its *Application ID* in `cms.appId`. Editors need Developer access to the project. `/admin/?test=true` opens the CMS on a throwaway copy, without signing in.

## Update

`bun update @hwww/artist`, then `bun run build` and look at the site before pushing. Versions follow semver: a minor version never asks a site to change its files; a major one says what to change in its release notes.

## Content

Files in `src/content/`, one JSON per entry, written by the CMS. Translated fields sit under each language, the rest under the first one:

```json
{ "en": { "title": "Naturlove", "date": "2018-01-14", "kind": "album", "about": "…" }, "es": { "about": "…" } }
```

| Folder | One file per | Fields |
| --- | --- | --- |
| `releases/` | album, EP, single | title, date, kind, cover, coverAlt*, links (addresses, the first playable one is the player), about*, tracks, player (Bandcamp's number, filled by `artist sync`) |
| `events/` | date | date, title, venue, city, country, url |
| `videos/` | video | title*, url (YouTube), date, thumbnail (filled by `artist sync`) |
| `pages/` | page at `/<file name>/` | title*, body*, menu, order |
| `settings/site.json` | | name, tagline*, bio*, image, imageAlt*, location, email, links, theme { paper, ink, accent } |
| `settings/ui.json` | | any interface word*, to change the default wording |

`*`: translated. Images live in `static/media/<folder>/<entry>/`.

## Commands (in a site)

- `artist build`: `artist sync`, the static build in `build/`, and `404.html`.
- `artist sync`: fetches what the pages need from Bandcamp and YouTube, once, and writes it into the content: Bandcamp's player number for a release that has only its address, a YouTube video's thumbnail (kept on the site, so visitors don't load it from YouTube).
- `artist import-bandcamp <url>`: every release of a Bandcamp page; existing files are left alone.

## Develop the package

This repository is the package (`src/lib/`) and its demo site (the rest), which is also the template for a new site. `bun run dev`, `bun run verify` (types, unit tests, build, browser tests with savoir-faire's quality gate). A tag `vX.Y.Z` matching `package.json` publishes the package from CI.

GPL-3.0.
