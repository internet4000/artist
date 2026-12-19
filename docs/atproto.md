# Profiles on atproto

`@internet4000/artist` makes the website of someone who makes things: music, video, photography, handwork. The same
pages, player and features read their content from one of two places:

- **files** in a repository (`src/content/**/*.json`), edited in Sveltia CMS, built into a static site: what the
  package has done since 0.1, and what the sites made with it keep doing;
- **records** in the person's own atproto account (their PDS, the server that holds their Bluesky data), written by
  the editor at `artist.internet4000.com/edit/`, by any atproto client, or by an agent.

The data stays theirs: public, in their account, readable by any client or website. We keep no account, no database
and no copy.

## What people get

1. **A page at `artist.internet4000.com/@handle`**, as soon as their account has a profile record. Server-rendered by a
   Cloudflare Worker from their records, so search engines and link previews read it; nothing loads from another site
   before the visitor presses Play (pictures come through the Worker).
2. **An editor** at `/edit/`: log in with atproto (OAuth, in the browser), arrange the sections and pages, add works,
   media, dates, projects and people, in several languages. It writes records to their account. Beside the form (over
   it on a phone), a preview shows the page as visitors will see it, with what is typed and the pictures chosen, before
   saving: `/preview/`, the same components as `/@handle`, fed by the editor with postMessage, in the browser.
3. **Following and a feed**: a Follow button on each page writes a `follow` record to the visitor's own account; `/feed/`
   shows what the people they follow published, read from each one's account in the browser.
4. **Their own domain**, as a paid service: the Worker answers on it too (Cloudflare for SaaS, a domain → handle
   table). Or, for free, **the npm package in their own site**, linked to their account (`atproto: '<handle or DID>'` in
   artist.config.js): each build reads the account (content, pictures, the menu), and each visitor's browser reads it
   once more and shows what changed since, also a page added since (the host's 404 page draws it): edits show at once,
   the next build makes them static. A picture added since comes from their account's server until then, and a video
   added since has no thumbnail. Their languages stay in the site (they need its build). Or `artist import-atproto
   <handle>` once, to leave: their records as content files, and the site builds as any other.
5. **AI first**: every profile is also plain text and data (`/@handle/llms.txt`, `/@handle/records.json`); the record
   types are published (`/lexicons/`), and `/llms.txt` tells an agent how to read and write a profile. An agent with
   the person's permission writes records like the editor does (`artist push`, an app password, or OAuth).

## Record types (lexicons)

Under `com.internet4000.artist`, in `lexicons/`. Each record's key is its address on the page (`harbors` →
`/@handle/music/harbors/`), so links stay readable; other records name it by that key.

| Type | Key | What it is | Files' equivalent |
| --- | --- | --- | --- |
| `profile` | `self` | name, role, bio, picture, links, colours, languages, and the **sections** in their order, each with its address and texts | `settings/site.json`, `settings/sections.json`, the config's `sections`, `paths`, `locales` |
| `work` | slug | a release, a series, a film, a collection: title, date, kind, cover, tracks or parts, links, projects | `records/` |
| `media` | slug | a video, a sound, a photo, a link | `media/` |
| `event` | slug | a date: concert, exhibition, workshop | `events/` |
| `project` | slug | a band, a line-up, an alias, a collective | `projects/` |
| `person` | slug | someone in the projects | `people/` |
| `page` | slug | a free page, in the menu, the footer or elsewhere | `pages/` |
| `follow` | tid | the account someone follows | — |

**Languages**: a record's fields are in the profile's first language; `translations` holds the others, each with only
the fields it translates (`{ lang: 'de', title: '…' }`), as the files' `{ en: {…}, de: {…} }` do.

**Pictures** are blobs in the account. The Worker serves them from its own address
(`/@handle/blob/<cid>`), so visitors' browsers contact only us.

Once published, a field can be added but never changed or removed: records written by older editors must keep
reading.

## How it's built

- **The package** (`src/lib`) gains `atproto.js`: resolve a handle, find its PDS, list its records, turn them into the
  files and config `createSite` already takes. Links carry the profile's prefix (`config.prefix`, `/@handle`).
- **The app** (`app/`): SvelteKit on Cloudflare Workers, using the package from this repository. Routes: `/`,
  `/@handle/…` (pages, `llms.txt`, `records.json`, `blob/<cid>`, YouTube thumbnails), `/edit/`, `/preview/`, `/feed/`,
  `/llms.txt`, `/lexicons/`, `/client-metadata.json` (the OAuth client's description).
- **Caching**: a profile's records are kept a minute in the Worker's cache, pictures for a year (a blob never changes).
- **The command** gains `artist import-atproto <handle>` (records → files) and `artist push <handle>` (files →
  records, with an app password): the sites made with files can move to an account, and back.

## What it is not, yet

- **Private data** ("spaces", permissioned data) is being designed in atproto; profiles are public until it exists.
- **A list of every profile** needs to follow the network (Jetstream): a second service, later.
- **Blocks inside a page** (a home page made of chosen parts) come after sections and pages can be arranged.
- **Kinds beyond music**: `work.kind` accepts any word; the pages name albums, EPs, singles, tracks and mixes, and
  show other kinds as works, until their words exist.
- **An MCP server** for agents, after the editor's OAuth is proven: the same writes, as tools.

## Rules

- Nothing about visitors is stored or sent anywhere. No cookies on profiles; the editor keeps the login in the
  browser.
- Nothing loads from another site before Play, on profiles. The editor and the feed talk to people's PDSes, which is
  what they are for.
- The static sites keep their rules (no server, €0); the hosted app is the one place with a server, on Cloudflare's
  free plan until custom domains are sold.
