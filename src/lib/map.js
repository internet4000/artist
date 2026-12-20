// `artist map`: where each kind of content of a site is (its folder, its name in the CMS, its page, how many), and
// the entries that look like they are in the wrong place, for the person or the agent who looks after the site.
// It reads only; what to do with a doubt is the artist's decision.
import { releaseOf } from './content.js';

/** Which section's page shows each folder of src/content. */
const SHOWN_IN = /** @type {Record<string, string>} */ ({ records: 'music', media: 'music', projects: 'projects', people: 'musicians', events: 'dates', artworks: 'works', press: 'press' });

/** A tool's sentence left in a text: what a translator or a chatbot says before or after the text itself. */
const LEFTOVER = /(here is the translation|here'?s the translation|hier ist die übersetzung|voici la traduction|aquí está la traducción|as an ai\b|translation of your text|übersetzung deines textes)/i;

/** An address that is a whole profile or website, not one recording: a Bandcamp, SoundCloud or YouTube channel, a site's home. */
export function isProfile(/** @type {string} */ address) {
	if (!URL.canParse(address)) return false;
	const url = new URL(address);
	const parts = url.pathname.split('/').filter(Boolean);
	const host = url.hostname.replace(/^www\./, '');
	if (host.endsWith('bandcamp.com')) return !/^(album|track)$/.test(parts[0] ?? '');
	if (host === 'soundcloud.com') return parts.length <= 1;
	if (/(^|\.)youtube\.com$/.test(host)) return !url.searchParams.has('v') && !/^(shorts|embed|live)$/.test(parts[0] ?? '');
	if (/youtu\.be$|vimeo\.com$|spotify\.com$|facebook\.com$/.test(host)) return false;
	// Any other site: its home, or a page of it (a band's own website).
	return true;
}

/** Every text of an entry, in every language, with where it is. @param {unknown} value @returns {[string, string][]} */
const texts = (value, at = '') =>
	typeof value === 'string' ? [[at, value]] : value && typeof value === 'object' ? Object.entries(value).flatMap(([k, v]) => texts(v, at ? `${at}.${k}` : k)) : [];

/**
 * The site's map and its doubts.
 * @param {import('./config.js').ArtistConfig} config
 * @param {Record<string, any>} content Files as `./content/<folder>/<name>.json` → their data, as vite.js reads them.
 * @param {{ name: string, label: string, folder?: string, files?: { file: string }[] }[]} collections The CMS's collections.
 * @param {number} [year] This year: dates far from it are doubtful.
 */
export function siteMap(config, content, collections, year = new Date().getFullYear()) {
	const at = (/** @type {string} */ section) => `/${config.paths[/** @type {keyof typeof config.paths} */ (section)] ?? section}/`;
	const entries = Object.entries(content).map(([file, data]) => ({ file: file.replace(/^\.\/content\//, 'src/content/'), folder: file.split('/')[2], data }));
	const map = collections.map((c) => {
		const folder = c.folder?.replace(/^src\/content\//, '') ?? 'settings';
		const address =
			folder === 'offers' ? config.offers.map((o) => `/${o.page}/`).join(', ') || '—'
			: folder === 'pages' ? '/<name>/'
			: SHOWN_IN[folder] ? (config.sections.includes(/** @type {any} */ (SHOWN_IN[folder])) || folder === 'people' ? `${at(SHOWN_IN[folder])}${['media', 'events'].includes(folder) ? '' : '<name>/'}` : 'not shown (section off)')
			: '—';
		return { name: c.name, label: c.label, folder: c.folder ?? `${c.files?.length ?? 0} files`, address, count: c.folder ? entries.filter((e) => `src/content/${e.folder}` === c.folder).length : (c.files?.length ?? 0) };
	});
	/** @type {{ file: string, why: string }[]} */
	const doubts = [];
	const main = (/** @type {any} */ data) => data?.[config.defaultLocale] ?? data ?? {};
	for (const { file, folder, data } of entries) {
		const fields = main(data);
		if (folder === 'records' && ['album', 'ep'].includes(fields.kind)) {
			const release = releaseOf(file, fields);
			const playable = release.embed || release.tracks.some((t) => t.embed);
			const sites = (fields.links ?? []).filter(isProfile);
			if (!playable && sites.length) doubts.push({ file, why: `an ${fields.kind} with nothing to play, and a link to a website or profile (${sites[0]}): a band or a project, rather than a record?` });
			else if (!playable && !(fields.links ?? []).length) doubts.push({ file, why: `an ${fields.kind} with nothing to play and no link: a record to complete (its Bandcamp or YouTube address), or a band?` });
		}
		if (folder === 'media' && fields.url && isProfile(fields.url)) doubts.push({ file, why: `its address is a whole profile or website (${fields.url}), not one video, sound or photo: it belongs to a band or project (their links), or to the artist's links` });
		for (const [where, date] of texts(fields).filter(([k, v]) => /(^|\.)(date|end)$/.test(k) && /^\d{4}-/.test(v))) {
			const y = Number(date.slice(0, 4));
			if (y < 1950 || y > year + 5) doubts.push({ file, why: `${where}: ${date}, far from today: a typing slip?` });
		}
		for (const [where, text] of texts(data)) if (LEFTOVER.test(text)) doubts.push({ file, why: `${where}: a tool's sentence is left in the text ("${text.match(LEFTOVER)?.[0]}")` });
	}
	return { map, doubts };
}

/** The map as lines to print. @param {ReturnType<typeof siteMap>} result */
export function mapText({ map, doubts }) {
	const width = Math.max(...map.map((m) => m.label.length));
	const lines = map.map((m) => `${m.label.padEnd(width)}  ${String(m.count).padStart(3)}  ${m.folder.padEnd(24)}  ${m.address}`);
	return [
		`${'In the CMS'.padEnd(width)}  ${'how many'.padStart(3)}  ${'folder'.padEnd(24)}  page`,
		...lines,
		'',
		doubts.length ? `${doubts.length} to look at (ask the artist before moving anything):` : 'Nothing looks out of place.',
		...doubts.map((d) => `  ${d.file}: ${d.why}`),
	].join('\n');
}
