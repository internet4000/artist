// YouTube: a video or a playlist, played through youtube-nocookie.com once someone presses play.
const videoId = (/** @type {URL} */ url) => {
	if (url.hostname === 'youtu.be') return url.pathname.slice(1) || undefined;
	if (url.searchParams.get('v')) return url.searchParams.get('v') ?? undefined;
	return url.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{6,})/)?.[1];
};

/** The video's id, when the address is one video. */
export const youtubeId = (/** @type {string} */ address) => {
	try {
		return videoId(new URL(address));
	} catch {
		return undefined;
	}
};

/** @type {import('./index.js').Provider} */
export default {
	id: 'youtube',
	name: 'YouTube',
	match: (url) => /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/.test(url.hostname),
	handle: (url) => url.pathname.match(/^\/(@[^/]+)/)?.[1],
	embed: (url) => {
		const id = videoId(url);
		const list = url.searchParams.get('list');
		if (id) return { src: `https://www.youtube-nocookie.com/embed/${id}?enablejsapi=1&rel=0`, height: 0, video: true, provider: 'youtube' };
		if (list) return { src: `https://www.youtube-nocookie.com/embed/videoseries?list=${list}&enablejsapi=1&rel=0`, height: 0, video: true, provider: 'youtube' };
		return undefined;
	},
};
