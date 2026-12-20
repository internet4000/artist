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

/** Spotify: its player frame answers messages (the protocol of Spotify's iframe API, whose script runs
 *  through eval, which the site's Content Security Policy forbids: so no script, the messages only).
 *  It says `ready`, we acknowledge; then play, pause, resume; it reports `playback_update` (ms). */
/** @type {Create} */
async function spotify(mount, embed, events) {
	const iframe = frame(mount, embed.src, embed.height, 'Spotify');
	const send = (/** @type {Record<string, unknown>} */ message) => iframe.contentWindow?.postMessage(message, 'https://open.spotify.com');
	let was = true;
	let ended = false;
	/** @type {(value?: unknown) => void} */
	let ready = () => {};
	const isReady = new Promise((done) => (ready = done));
	const listen = (/** @type {MessageEvent} */ e) => {
		if (e.source !== iframe.contentWindow || e.origin !== 'https://open.spotify.com') return;
		if (e.data?.type === 'ready') {
			send({ command: 'load_complete_ack' });
			ready();
		}
		if (e.data?.type === 'playback_update') {
			const { isPaused, position, duration } = e.data.payload ?? {};
			if (isPaused !== was) events.state(isPaused ? 'paused' : 'playing');
			was = isPaused;
			events.time(position / 1000, duration / 1000);
			// The end: paused at the last second, once.
			if (isPaused && duration > 0 && position >= duration - 1000 && !ended) {
				ended = true;
				events.end();
			}
			if (!isPaused) ended = false;
		}
	};
	window.addEventListener('message', listen);
	await isReady;
	let started = false;
	return {
		// play starts the release from its beginning; resume continues it.
		play: () => {
			send({ command: started ? 'resume' : 'play' });
			started = true;
		},
		pause: () => send({ command: 'pause' }),
		destroy: () => {
			window.removeEventListener('message', listen);
			mount.replaceChildren();
		},
	};
}

/** Bandcamp, and any player without remote control: shown, played from its own button.
 *  Bandcamp says nothing to the page (one message, "playerinited"), but a press inside its player moves
 *  the focus into it: that's taken as Play. Pausing reloads it, which stops it (from the start next time). */
/** @type {Create} */
export async function plain(mount, embed, events) {
	const iframe = frame(mount, embed.src, embed.height, embed.provider);
	const pressed = () => {
		if (document.activeElement === iframe) events.state('playing');
	};
	window.addEventListener('blur', pressed);
	return {
		play: () => {},
		pause: () => {
			iframe.src = embed.src;
			events.state('paused');
		},
		destroy: () => {
			window.removeEventListener('blur', pressed);
			mount.replaceChildren();
		},
	};
}

/** A file of the site itself, in the browser's own player: it says everything, and nothing is loaded from elsewhere. */
/** @type {Create} */
async function file(mount, embed, events) {
	const media = document.createElement(embed.video ? 'video' : 'audio');
	media.controls = true;
	media.src = embed.src;
	if (embed.video) media.setAttribute('playsinline', '');
	media.addEventListener('play', () => events.state('playing'));
	media.addEventListener('pause', () => !media.ended && events.state('paused'));
	media.addEventListener('ended', () => events.end());
	media.addEventListener('timeupdate', () => events.time(media.currentTime, media.duration));
	mount.replaceChildren(media);
	return {
		play: () => void media.play().catch(() => events.state('paused')),
		pause: () => media.pause(),
		destroy: () => {
			media.pause();
			mount.replaceChildren();
		},
	};
}

/** @type {Record<string, Create>} */
const controllers = { soundcloud, youtube, spotify, file };

/** How long a remote control may take to load before the plain player is shown instead. */
const PATIENCE = 10000;

/** The controller for an embed: a remote one when its provider has a script, the plain player otherwise. */
export const controllerFor = (/** @type {import('./providers/index.js').Embed} */ embed) => {
	const remote = controllers[embed.provider];
	if (!remote) return { create: plain, remote: false };
	/** @type {Create} */
	const create = (mount, e, events) =>
		Promise.race([remote(mount, e, events), new Promise((_, fail) => setTimeout(() => fail(new Error(`${e.provider} didn’t answer`)), PATIENCE))]);
	return { create, remote: true };
};

/** A provider's name, as the bar says it: Listen on Bandcamp. */
export const providerNames = /** @type {Record<string, string>} */ ({ bandcamp: 'Bandcamp', soundcloud: 'SoundCloud', spotify: 'Spotify', youtube: 'YouTube', facebook: 'Facebook' });

/** The hosts the remote controls' scripts come from, for the Content Security Policy (Spotify needs none). */
export const SCRIPTS = ['https://w.soundcloud.com', 'https://www.youtube.com'];
