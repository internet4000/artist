// SoundCloud: its widget plays any profile, track or playlist address.
/** @type {import('./index.js').Provider} */
export default {
	id: 'soundcloud',
	name: 'SoundCloud',
	match: (url) => /(^|\.)soundcloud\.com$/.test(url.hostname),
	handle: (url) => url.pathname.split('/')[1] || undefined,
	embed: (url) => ({
		src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(url.href)}&auto_play=false&visual=false&show_comments=false&show_user=false&buying=false&sharing=false&download=false`,
		height: url.pathname.split('/').filter(Boolean).length > 1 ? 166 : 400,
		provider: 'soundcloud',
	}),
};
