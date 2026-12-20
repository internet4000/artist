// A sound or video file of the site itself (/media/song.mp3), played by the browser's own player: nothing to load
// from elsewhere. Its address starts with /, or is on the site's host.
const SOUND = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac)$/i;
const VIDEO = /\.(mp4|m4v|webm|ogv|mov)$/i;

/** The embed of a file at a path of the site, or undefined. */
export function fileEmbed(/** @type {string} */ address) {
	const path = address.split(/[?#]/)[0];
	if (!address.startsWith('/') || address.startsWith('//')) return undefined;
	if (SOUND.test(path)) return { src: address, height: 0, provider: 'file' };
	if (VIDEO.test(path)) return { src: address, height: 0, video: true, provider: 'file' };
	return undefined;
}
