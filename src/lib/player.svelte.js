// What the player plays, shared by every page: it keeps playing while visitors move around the site.
/** @typedef {{ title: string, by?: string, href: string, embed: { src: string, height: number, video?: boolean }, provider?: string }} Playing */

export const player = $state(/** @type {{ current: Playing | null }} */ ({ current: null }));

export const play = (/** @type {Playing} */ item) => {
	player.current = item;
};
export const stop = () => {
	player.current = null;
};
