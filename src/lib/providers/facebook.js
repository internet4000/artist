// Facebook: its pages are linked to; a video or a reel plays in Facebook's own player, once someone presses play.
const first = (/** @type {URL} */ url) => url.pathname.split('/').filter(Boolean)[0];
/** A video's address: /…/videos/…, /watch?v=…, /reel/…, fb.watch/… */
const isVideo = (/** @type {URL} */ url) => url.hostname === 'fb.watch' || /\/videos\/|^\/reel\/|^\/watch\/?$/.test(url.pathname);

/** @type {import('./index.js').Provider} */
export default {
	id: 'facebook',
	name: 'Facebook',
	match: (url) => /(^|\.)(facebook\.com|fb\.com|fb\.watch)$/.test(url.hostname),
	handle: (url) => (isVideo(url) ? undefined : first(url)),
	embed: (url) =>
		isVideo(url)
			? { src: `https://www.facebook.com/plugins/video.php?${new URLSearchParams({ href: url.href, show_text: 'false', autoplay: 'true' })}`, height: 0, video: true, provider: 'facebook' }
			: undefined,
};
