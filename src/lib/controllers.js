// Remote controls for the players that have one: SoundCloud, YouTube and Spotify each publish a small
// script that lets the page play, pause and follow the time of their player. The script is loaded the
// first time someone plays something from that provider, never before. Bandcamp has none: its player
// is shown, and played from its own button.
//
// A controller: create(mount, embed, events) → { play(), pause(), destroy() }, where events are
// { state(status), time(position, duration), end() }, in seconds.

/** @typedef {{ state: (status: 'playing' | 'paused') => void, time: (position: number, duration: number) => void, end: () => void }} Events */
/** @typedef {{ play: () => void, pause: () => void, destroy: () => void }} Controller */
/** @typedef {(mount: HTMLElement, embed: import('./providers/index.js').Embed, events: Events) => Promise<Controller>} Create */

/** @type {Map<string, Promise<void>>} */
const scripts = new Map();
const script = (/** @type {string} */ src) => {
	if (!scripts.has(src)) {
		scripts.set(
			src,
			new Promise((done, fail) => {
				const s = document.createElement('script');
				s.src = src;
				s.async = true;
				s.onload = () => done();
				s.onerror = () => fail(new Error(`${src} didn’t load`));
				document.head.append(s);
			}),
		);
	}
	return /** @type {Promise<void>} */ (scripts.get(src));
};

const frame = (/** @type {HTMLElement} */ mount, /** @type {string} */ src, /** @type {number} */ height, /** @type {string} */ title) => {
	const iframe = document.createElement('iframe');
	iframe.src = src;
	iframe.title = title;
	iframe.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
	if (height) iframe.height = String(height);
	mount.replaceChildren(iframe);
	return iframe;
};

/** @type {Create} */
async function soundcloud(mount, embed, events) {
	const iframe = frame(mount, embed.src, embed.height, 'SoundCloud');
	await script('https://w.soundcloud.com/player/api.js');
	const SC = /** @type {any} */ (window).SC;
	const widget = SC.Widget(iframe);
	let duration = 0;
	await new Promise((ready) => widget.bind(SC.Widget.Events.READY, ready));
	widget.getDuration((/** @type {number} */ ms) => (duration = ms / 1000));
	widget.bind(SC.Widget.Events.PLAY, () => events.state('playing'));
	widget.bind(SC.Widget.Events.PAUSE, () => events.state('paused'));
	widget.bind(SC.Widget.Events.FINISH, () => events.end());
	widget.bind(SC.Widget.Events.PLAY_PROGRESS, (/** @type {{ currentPosition: number }} */ e) => events.time(e.currentPosition / 1000, duration));
	return { play: () => widget.play(), pause: () => widget.pause(), destroy: () => mount.replaceChildren() };
}

/** @type {Create} */
async function youtube(mount, embed, events) {
	const iframe = frame(mount, `${embed.src}&origin=${encodeURIComponent(location.origin)}`, 0, 'YouTube');
	const w = /** @type {any} */ (window);
	if (!w.YT?.Player) {
		const ready = new Promise((done) => {
			const before = w.onYouTubeIframeAPIReady;
			w.onYouTubeIframeAPIReady = () => {
				before?.();
				done(undefined);
			};
		});
		await script('https://www.youtube.com/iframe_api');
		await ready;
	}
	/** @type {ReturnType<typeof setInterval> | undefined} */
	let ticking;
	const player = await new Promise((done) => {
		const p = new w.YT.Player(iframe, {
			events: {
				onReady: () => done(p),
				onStateChange: (/** @type {{ data: number }} */ e) => {
					if (e.data === 1) {
						events.state('playing');
						clearInterval(ticking);
						ticking = setInterval(() => events.time(p.getCurrentTime(), p.getDuration()), 500);
					}
					if (e.data === 2) {
						events.state('paused');
						clearInterval(ticking);
					}
					if (e.data === 0) {
						clearInterval(ticking);
						events.end();
					}
				},
			},
		});
	});
	return {
		play: () => player.playVideo(),
		pause: () => player.pauseVideo(),
		destroy: () => {
			clearInterval(ticking);
			player.destroy();
			mount.replaceChildren();
		},
	};
}

/** @type {Promise<any> | undefined} */
let spotifyApi;
/** @type {Create} */
async function spotify(mount, embed, events) {
	const w = /** @type {any} */ (window);
	spotifyApi ??= new Promise((done) => {
		w.onSpotifyIframeApiReady = done;
		script('https://open.spotify.com/embed/iframe-api/v1');
	});
	const api = await spotifyApi;
	const [kind, id] = new URL(embed.src).pathname.replace('/embed/', '').split('/');
	const target = document.createElement('div');
	mount.replaceChildren(target);
	const controller = await new Promise((done) => api.createController(target, { uri: `spotify:${kind}:${id}`, height: embed.height, width: '100%' }, done));
	let was = true;
	controller.addListener('playback_update', (/** @type {{ data: { isPaused: boolean, position: number, duration: number } }} */ e) => {
		const { isPaused, position, duration } = e.data;
		if (isPaused !== was) events.state(isPaused ? 'paused' : 'playing');
		was = isPaused;
		events.time(position / 1000, duration / 1000);
		if (isPaused && duration > 0 && position >= duration) events.end();
	});
	return { play: () => controller.resume(), pause: () => controller.pause(), destroy: () => (controller.destroy(), mount.replaceChildren()) };
}

/** Bandcamp, and any player without remote control: shown, played from its own button. */
/** @type {Create} */
async function plain(mount, embed) {
	frame(mount, embed.src, embed.height, embed.provider);
	return { play: () => {}, pause: () => {}, destroy: () => mount.replaceChildren() };
}

/** @type {Record<string, Create>} */
const controllers = { soundcloud, youtube, spotify };

/** The controller for an embed: a remote one when its provider has a script, the plain player otherwise. */
export const controllerFor = (/** @type {import('./providers/index.js').Embed} */ embed) => ({ create: controllers[embed.provider] ?? plain, remote: embed.provider in controllers });

/** The hosts these scripts and players come from, for the Content Security Policy. */
export const SCRIPTS = ['https://w.soundcloud.com', 'https://www.youtube.com', 'https://open.spotify.com'];
