// The places music and artists live online. Each provider is one module with a small contract:
//   { id, name, match(url) → boolean, handle?(url) → '@name', embed?(url, entry) → { src, height } | undefined }
// A release or a video is its addresses; the first one that can be embedded is what the player plays.
// Embeds load only when someone presses play: visitors contact no provider before that.
import bandcamp from './bandcamp.js';
import soundcloud from './soundcloud.js';
import youtube from './youtube.js';
import spotify from './spotify.js';
import facebook from './facebook.js';
import { fileEmbed } from './file.js';
import others from './others.js';

/** @typedef {{ src: string, height: number, video?: boolean, provider: string }} Embed */
/** @typedef {{ id: string, name: string, match: (url: URL) => boolean, handle?: (url: URL) => string | undefined, embed?: (url: URL, entry?: { player?: string }) => Embed | undefined }} Provider */

/** @type {Provider[]} */
export const providers = [bandcamp, soundcloud, youtube, spotify, facebook, ...others];

const parse = (/** @type {string} */ address) => {
	try {
		return new URL(address);
	} catch {
		return undefined;
	}
};

/** What an address is: its provider, a short name for it, and how to play it when it can be. */
export function link(/** @type {string} */ address, /** @type {{ player?: string }} */ entry = {}) {
	// A file of the site itself (/media/song.mp3): the browser's own player.
	const file = fileEmbed(address);
	if (file) return { url: address, provider: 'file', name: address.split('/').pop() ?? address, handle: undefined, embed: file };
	const url = parse(address);
	const provider = (url && providers.find((p) => p.match(url))) || undefined;
	return {
		url: address,
		provider: provider?.id ?? 'website',
		name: provider?.name ?? (url ? url.hostname.replace(/^www\./, '') : address),
		handle: (url && provider?.handle?.(url)) || undefined,
		embed: (url && provider?.embed?.(url, entry)) || undefined,
	};
}

/** The first address of an entry that can play in the page, as an embed. */
export const playable = (/** @type {string[]} */ addresses, entry = {}) => addresses.map((a) => link(a, entry).embed).find(Boolean);
