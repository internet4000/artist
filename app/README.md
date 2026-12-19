# artist.internet4000.com

The app of [@internet4000/artist](../README.md) on a Cloudflare Worker: anyone's profile, read from their atproto account and
shown at `/@handle`; the editor (`/edit/`), the feed (`/feed/`), the record types (`/lexicons/`) and the guide for agents
(`/llms.txt`). Design: [docs/atproto.md](../docs/atproto.md).

- `bun run dev`; `bun run verify`; `bun run deploy` (Node 22.18 or later, `cf` logged in to Internet4000's account).
- `/@demo.test/` is the package's demo content as a profile: `.test` is never a real handle.
