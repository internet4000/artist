// SoundCloud: its widget plays any profile, track or playlist address.
/** @type {import('./index.js').Provider} */
export default {
	id: 'soundcloud',
	name: 'SoundCloud',
	match: (url) => /(^|\.)soundcloud\.com$/.test(url.hostname),
	handle: (url) => url.pathname.split('/')[1] || undefined,
	embed: (url) => ({
		src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(url.href)}&auto_play=true&visual=false&show_comments=false&color=%23333333`,
		height: url.pathname.split('/').filter(Boolean).length > 1 ? 166 : 400,
	}),
};
