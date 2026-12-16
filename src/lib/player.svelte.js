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
