// The player's state, shared by every page: it keeps playing while visitors move around the site.
// Play buttons call play(); the Player component (the bar at the bottom) does the work.

/** @typedef {{ slug: string, title: string, kind?: string, href?: string, cover?: string, embed: import('./providers/index.js').Embed }} Playing */

export const player = $state(
	/** @type {{ queue: Playing[], current: Playing | null, status: 'idle' | 'loading' | 'playing' | 'paused' | 'shown' | 'failed', remote: boolean, position: number, duration: number, shuffle: boolean, open: boolean }} */ ({
		queue: [],
		current: null,
		status: 'idle',
		// Whether the bar can play and pause it (SoundCloud, YouTube, Spotify), or only show it (Bandcamp).
		remote: true,
		position: 0,
		duration: 0,
		shuffle: false,
		open: false,
	}),
);

/** @type {{ load: (item: Playing) => void, play: () => void, pause: () => void } | null} */
let engine = null;
/** The Player component registers itself here. */
export const attach = (/** @type {NonNullable<typeof engine>} */ e) => {
	engine = e;
	return () => {
		engine = null;
	};
};

/** The entry and its address: two entries may share an address (a track, and the album it's played from). */
const same = (/** @type {Playing | null | undefined} */ a, /** @type {Playing | null | undefined} */ b) => Boolean(a && b && a.slug === b.slug && a.embed.src === b.embed.src);
export const isCurrent = (/** @type {Playing} */ item) => same(item, player.current);
export const isPlaying = (/** @type {Playing} */ item) => isCurrent(item) && player.status === 'playing';

/** Plays an item, or the current one; a press on what's playing pauses it. */
export function toggle(/** @type {Playing | undefined} */ item = undefined) {
	const target = item ?? player.current ?? player.queue[0];
	if (!target) return;
	if (same(target, player.current) && player.status === 'playing') return engine?.pause();
	if (same(target, player.current) && ['paused', 'shown'].includes(player.status)) return engine?.play();
	engine?.load(target);
}

/** The next (1) or previous (-1) item of the queue; at random when shuffling. */
export function step(/** @type {1 | -1} */ delta) {
	const { queue } = player;
	if (!queue.length) return;
	const at = queue.findIndex((q) => same(q, player.current));
	const index = player.shuffle && queue.length > 1 ? (at + 1 + Math.floor(Math.random() * (queue.length - 1))) % queue.length : (at + delta + queue.length) % queue.length;
	engine?.load(queue[index]);
}

/** 0:00 */
export const clock = (/** @type {number} */ seconds) =>
	Number.isFinite(seconds) && seconds > 0 ? `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}` : '0:00';

// Play buttons written as HTML, for a site whose pages are HTML of its own: an element with data-artist-play="slug"
// plays that entry of the queue (the Player listens). A link still opens it where it is without JavaScript, or
// pressed with a modifier key. Each says what plays: data-current, and aria-pressed when it's a button.
export const PLAY = 'data-artist-play';
const find = (/** @type {string | null} */ slug, /** @type {Playing[]} */ also = []) => [...player.queue, ...also].find((q) => q.slug === slug);

/** A click on the page: plays what an HTML play button names. */
export function playFrom(/** @type {MouseEvent} */ event, /** @type {Playing[]} */ queue = []) {
	if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
	const button = /** @type {Element | null} */ (event.target)?.closest?.(`[${PLAY}]`);
	const item = button && find(button.getAttribute(PLAY), queue);
	if (!item) return;
	event.preventDefault();
	toggle(item);
}

/** Marks the HTML play buttons of the page with what plays. */
export function markButtons(/** @type {ParentNode} */ root = document, /** @type {Playing[]} */ queue = []) {
	for (const button of root.querySelectorAll(`[${PLAY}]`)) {
		const item = find(button.getAttribute(PLAY), queue);
		const current = Boolean(item && isCurrent(item));
		button.toggleAttribute('data-current', current);
		if (button.localName === 'button' || button.getAttribute('role') === 'button') button.setAttribute('aria-pressed', String(current && player.status === 'playing'));
	}
}
