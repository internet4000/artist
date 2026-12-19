import { COLLECTIONS, NS } from '@internet4000/artist/atproto';

export const trailingSlash = 'never';
/** How an agent reads and writes a profile. */
export function GET({ url }) {
	const o = url.origin;
	const types = ['profile', ...Object.keys(COLLECTIONS), 'follow'];
	const text = `# artist.internet4000.com

> Websites for people who make things (music, video, photography, handwork), made from records in their own atproto account (the same account as their Bluesky one). Open source: https://github.com/internet4000/artist, npm: @internet4000/artist.

## Read a profile

- Page: ${o}/@<handle>/ (sections such as /music/, /dates/, /about/, /contact/; other languages under /<lang>/)
- In plain words: ${o}/@<handle>/llms.txt
- Its records as JSON: ${o}/@<handle>/records.json
- Or straight from the account: com.atproto.repo.listRecords on their PDS, collections ${NS}.*

## Write a profile

Records go in the person's own account, with their permission (OAuth, or an app password they give you). Each record's key is its address on the page (a slug: \`first-light\` → /@<handle>/music/first-light/); others name it by that key (\`projects\`, \`people\`). The profile is the record \`self\`. Pictures are blobs (uploadBlob, images under 5 MB).

Record types (lexicons):

${types.map((t) => `- ${NS}.${t}: ${o}/lexicons/${NS}.${t}.json`).join('\n')}

Languages: a record's fields are in the profile's first language (\`locales\`); \`translations\` holds the others, each with \`lang\` and only the fields it translates.

Sections (the profile's \`sections\`, in menu order): home, projects, musicians, music, dates, about, contact; each may have its own \`path\` and texts.

With the command line: \`npx @internet4000/artist push <handle>\` sends a site's content files (src/content) to an account, with an app password in ARTIST_APP_PASSWORD; \`npx @internet4000/artist import-atproto <handle>\` writes an account's records as content files.

## Edit by hand

${o}/edit/ (log in with the account's handle). Following: ${o}/feed/.
`;
	return new Response(text, { headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
