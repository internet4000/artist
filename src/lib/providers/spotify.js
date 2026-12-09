// Spotify: albums, tracks, playlists and artists have an embed page beside their address.
/** @type {import('./index.js').Provider} */
export default {
	id: 'spotify',
	name: 'Spotify',
	match: (url) => url.hostname === 'open.spotify.com',
	embed: (url) => {
		const [kind, id] = url.pathname.replace(/^\/intl-[\w-]+/, '').split('/').filter(Boolean);
		if (!['album', 'track', 'playlist', 'artist', 'episode', 'show'].includes(kind) || !id) return undefined;
		return { src: `https://open.spotify.com/embed/${kind}/${id}`, height: kind === 'track' ? 152 : 352, provider: 'spotify' };
	},
};
