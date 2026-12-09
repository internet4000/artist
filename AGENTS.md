# @hwww/artist

## Brief

- **What**: a package that makes a musician's website: releases that play in the page, dates, videos, biography, free pages, in several languages, edited in Sveltia CMS, static on GitLab Pages. Inspired by zicomobile.frama.io (Zico) and ninagaia.gitlab.io.
- **For whom**: artists and bands who want their own site without a developer (they edit in the CMS); the people who install it for them; visitors (fans, organisers, press) who listen, find the dates and write.
- **Objectives** (to confirm with the owner): a new artist's site in an hour; updates by bumping a version, without touching the site's files; €0 a month.
- **Must never become**: a site that tracks visitors or loads a player before they press play; a theme only a developer can update; a framework with options for everything.
- **Users**: ketupec.gitlab.io.
- **Exceptions to savoir-faire**:
  - Interface words are JSON in `src/lib/messages/<locale>.json` merged with the site's `settings/ui.json`, not Paraglide: a package can't own its site's Paraglide compile, and artists change wording in the CMS.
  - The package is plain JavaScript with JSDoc (checked by svelte-check): Node loads `vite.js` and `bin/artist.js` from node_modules, where it won't strip TypeScript, and shipping sources needs no build step.
  - CMS labels are in English only (Sveltia's own interface follows the editor's browser).

## Commands

- `bun run dev`, `bun run verify` (check, unit tests, build, browser tests). Run verify before every commit.
- `bun run gate:update` refreshes `e2e/quality.js` from savoir-faire; never edit that copy.
- Release: bump `version` in package.json, commit, tag `vX.Y.Z`, push the tag: CI publishes to this project's npm registry.

## Rules that are easy to get wrong

- **The site's files are an interface.** A site keeps thin copies of `src/routes/**`, `src/site.js`, `src/params.js`, `src/hooks.server.js`, `vite.config.js`. Changing what they must contain is a major version; prefer doing it inside the package (`site.page()` decides views; a new view needs no new route).
- **Schema and CMS together**: `src/lib/site.js` reads the fields that `src/lib/cms.js` edits. Change both, and the README's content table.
- **Players load on play only**: providers (`src/lib/providers/`) return an embed; nothing is contacted before a press of Play. Bandcamp needs its number (`player`), fetched once by `artist sync`.
- **Every interface word** is a key in the four `messages/*.json` (same keys in each); the CMS lists them from `en.json`.
- Classless: elements and `artist-*` elements; CSS values in `styles/tokens.css`; a site's colours come from the CMS (`Theme.svelte`).
- Versions stay pinned to what's at least a week old (`bunfig.toml`); `@playwright/test` matches the CI image.

Shared practices: `~/src/hwww/savoir` (savoir-faire skill).
