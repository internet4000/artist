# @internet4000/artist

## Brief

- **What**: a package that makes the website of someone who makes things (musicians first): works that play in the page, dates, media, biography, free pages, in several languages. Content is files edited in Sveltia CMS (static sites), or records in the person's own atproto account, served by the app at artist.internet4000.com (`app/`, docs/atproto.md). Inspired by zicomobile.frama.io (Zico) and ninagaia.gitlab.io.
- **For whom**: artists and bands who want their own site without a developer (they edit in the CMS); the people who install it for them; visitors (fans, organisers, press) who listen, find the dates and write.
- **Objectives** (to confirm with the owner): a new artist's site in an hour; updates by bumping a version, without touching the site's files; €0 a month.
- **Must never become**: a site that tracks visitors with cookies or without having chosen it (`analytics`, off by default: one cookieless script the site names), or loads a player before they press play; a theme only a developer can update; a framework with options for everything.
- **Users**: ketupec, nina gaia, Romeo Natur (openhandsdrums), Shangl Hangl, 200ok records (static, still on the GitLab copy hwww/artist until they move to npm); artist.internet4000.com.
- **Exceptions to savoir-faire**:
  - Interface words are JSON in `src/lib/messages/<locale>.json` merged with the site's `settings/ui.json`, not Paraglide: a package can't own its site's Paraglide compile, and artists change wording in the CMS.
  - The package is plain JavaScript with JSDoc (checked by svelte-check): Node loads `vite.js` and `bin/artist.js` from node_modules, where it won't strip TypeScript, and shipping sources needs no build step.
  - CMS labels are in English only (Sveltia's own interface follows the editor's browser).

## Commands

- `bun run dev`, `bun run verify` (check, unit tests, build, browser tests). Run verify before every commit.
- `bun run gate:update` refreshes `e2e/quality.js` from savoir-faire; never edit that copy.
- Release: bump `version` in package.json, commit, tag `vX.Y.Z`, push the tag: GitHub Actions publishes it on npm (`release.yml`, trusted publishing: no secret).
- The app: `cd app`, `bun run dev`, `bun run verify` (types, build for Cloudflare, browser tests on the demo profile `/@demo.test/`); Cloudflare builds and deploys main itself (Workers Builds, root `app`); by hand: `bun run deploy` (cf, logged in to Internet4000's Cloudflare account). Node 22.18 or later (`.nvmrc`): Cloudflare's config loader needs it.

## Issues

People and agents working on the sites that use the package are invited to open issues at <https://github.com/internet4000/artist/issues> (README, "Bugs and ideas"). Read them before working on something they touch; a fix that closes one says `Fixes #n` in its commit.

## Rules that are easy to get wrong

- **The site's files are an interface.** A site keeps thin copies of `src/routes/**`, `src/site.js`, `src/params.js`, `src/hooks.server.js`, `vite.config.js`. Changing what they must contain is a major version; prefer doing it inside the package (`site.page()` decides views; a new view needs no new route).
- **Schema and CMS together**: `src/lib/content.js` reads the fields that `src/lib/cms.js` edits. Change both, and the README's content table. content.js stays pure (no SvelteKit, no Node): the CMS preview runs it in the browser.
- **The preview is the site**: `src/lib/preview/` builds the same components for Sveltia's preview pane, with shims for `$app/paths` and `$app/state`. A component may use only those two from `$app`; the e2e test opens the CMS and fails on any warning.
- **Players load on play only**: providers (`src/lib/providers/`) return an embed; `controllers.js` loads SoundCloud's, YouTube's and Spotify's scripts at the first Play of theirs, never before (the e2e test checks). Bandcamp needs its number (`player`), fetched once by `artist sync`.
- **Images go through `Img.svelte`**, with `sizes` (how wide it's shown): `src/lib/images.js` makes the widths at build (`/_img/`, cached in node_modules/.cache, never committed).
- **Every interface word** is a key in the five `messages/*.json` (same keys in each); the CMS lists them from `en.json`.
- Classless: elements, `data-*` and `artist-*` elements; CSS values in `styles/tokens.css`, all CSS in `@layer artist.*` so a site's own CSS wins; a site's colours come from the CMS (`Theme.svelte`), the rest from its optional `src/theme.js`. Custom elements here are light DOM (not shadow DOM): the site's stylesheet must reach into them, in the preview too.
- The layout comes from nina gaia's site (ninagaia.gitlab.io); she uses the package, so a change to it is a change to her site: look at both.
- Versions stay pinned to what's at least a week old (`bunfig.toml`); `@playwright/test` matches the CI image.

- **Records and files are one model.** A field added to the content is added to its lexicon too (`scripts/lexicons.py`, then `python3 scripts/lexicons.py`), to `atproto.js` (records → files) and `records.js` (files → records); `atproto.test.js` checks the round trip. A published lexicon field is never changed or removed.
- **Links go through `href()`** (links.js), which adds the profile's prefix (`/@handle`): never write an internal address by hand.
- **The app keeps visitors private**: profiles load nothing from another site before Play (pictures and thumbnails come through the Worker), the login is in the browser and asks only for this app's record types (`app/src/lib/client.js`), handles are resolved by the app. The blob route serves images only.

Shared practices: `~/src/hwww/savoir` (savoir-faire skill).
