// Bandcamp: its embedded player needs the release's number, not its address. `artist sync` reads it
// from the release page once and keeps it in the entry (`player`: "album=123" or "track=123").
// The compact player (120px, no tracklist): the release's page lists the tracks, and phones keep the page in view.
const host = (/** @type {URL} */ url) => url.hostname.endsWith('.bandcamp.com') || url.hostname === 'bandcamp.com';

/** @type {import('./index.js').Provider} */
export default {
	id: 'bandcamp',
	name: 'Bandcamp',
	match: host,
	handle: (url) => (url.hostname.endsWith('.bandcamp.com') ? url.hostname.split('.')[0] : undefined),
	embed: (url, entry) => {
		const id = entry?.player?.match(/^(album|track)=(\d+)$/);
		if (!id || !/^\/(album|track)\//.test(url.pathname)) return undefined;
		return { src: `https://bandcamp.com/EmbeddedPlayer/${id[1]}=${id[2]}/size=large/bgcol=ffffff/linkcol=333333/artwork=small/tracklist=false/transparent=true/`, height: 120, provider: 'bandcamp' };
	},
};

/** The release number in a Bandcamp page's HTML, as `album=123` or `track=123`. */
export function playerOf(/** @type {string} */ html) {
	const props = html.match(/<meta name="bc-page-properties" content="([^"]+)"/)?.[1];
	if (!props) return undefined;
	const { item_type, item_id } = JSON.parse(props.replaceAll('&quot;', '"'));
	const kind = { a: 'album', t: 'track' }[/** @type {'a' | 't'} */ (item_type)];
	return kind && item_id ? `${kind}=${item_id}` : undefined;
}
