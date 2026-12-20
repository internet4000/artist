// Sveltia CMS, generated from the site's config: the same fields as src/lib/site.js reads.
// Served at /admin/ (index.html) and /admin/config.js by two thin routes in the site.
// Fields that are translated say `i18n: true`; the rest are written once, in the default language.
import { keys, messages } from './i18n.js';
import fr from './messages/cms/fr.json' with { type: 'json' };
import de from './messages/cms/de.json' with { type: 'json' };
import es from './messages/cms/es.json' with { type: 'json' };

/** The languages the CMS speaks: its labels and hints, written in English here, and their translations. */
const WORDS = /** @type {Record<string, Record<string, string>>} */ ({ en: {}, fr, de, es });
export const CMS_LOCALES = Object.keys(WORDS);

/** The CMS's language: the one the config says (cms.locale), else the site's first, when the CMS speaks it; else English. */
export const cmsLocale = (/** @type {Pick<import('./config.js').ArtistConfig, 'cms' | 'defaultLocale'>} */ config) =>
	[config.cms.locale, config.defaultLocale].find((l) => l && l in WORDS) ?? 'en';

/** A language's CMS words: its own, and the interface's (Projects, Tour…) by their English wording. */
const wordsOf = (/** @type {string} */ lang) => {
	const ui = messages(lang);
	return { ...Object.fromEntries(Object.entries(messages('en')).map(([key, english]) => [english, ui[/** @type {keyof typeof ui} */ (key)]])), ...WORDS[lang] };
};

/** The config with its labels, hints, descriptions and patterns' messages in a language. @template T @param {T} value @returns {T} */
function translate(value, /** @type {Record<string, string>} */ words) {
	if (Array.isArray(value)) return /** @type {T} */ (value.map((v) => translate(v, words)));
	if (!value || typeof value !== 'object') return value;
	return /** @type {T} */ (
		Object.fromEntries(
			Object.entries(value).map(([key, v]) => {
				if (['label', 'label_singular', 'hint', 'description'].includes(key) && typeof v === 'string') return [key, words[v] ?? v];
				if (key === 'pattern' && Array.isArray(v) && typeof v[1] === 'string') return [key, [v[0], words[v[1]] ?? v[1]]];
				return [key, translate(v, words)];
			}),
		)
	);
}

/** Pinned, and kept at the latest release (evergreen): update by hand, then run the CMS's tests. */
export const SVELTIA = 'https://unpkg.com/@sveltia/cms@5.13.0/dist/sveltia-cms.js';

const links = (/** @type {string} */ label, /** @type {string} */ hint) => ({
	name: 'links',
	label,
	widget: 'list',
	required: false,
	hint,
	field: { name: 'url', label: 'Address', widget: 'string', pattern: ['^https?://', 'An address that starts with https://'] },
});
const image = (/** @type {string} */ name, /** @type {string} */ label) => [
	{ name, label, widget: 'image', required: false },
	{ name: `${name}Alt`, label: 'What the image shows', widget: 'string', required: false, i18n: true, hint: 'For people who can’t see it.' },
];
/** What search engines show. @param {string} otherwise */
const search = (otherwise) => [
	{ name: 'searchTitle', label: 'Title for search engines', widget: 'string', required: false, i18n: true, hint: 'Optional: what people would search for, like Drum workshop in Berlin. Your name is added.' },
	{ name: 'description', label: 'Description for search engines', widget: 'string', required: false, i18n: true, hint: `Optional, one or two sentences: ${otherwise} is used otherwise.` },
];
const date = { name: 'date', label: 'Date', widget: 'datetime', time_format: false, format: 'YYYY-MM-DD' };

/** The Sveltia config for a site. */
export function cmsConfig(/** @type {import('./config.js').ArtistConfig} */ config) {
	const { cms, locales, defaultLocale } = config;
	const lang = cmsLocale(config);
	const media = (/** @type {string} */ name) => ({ media_folder: `/static/media/${name}/{{filename}}`, public_folder: `/media/${name}/{{filename}}` });
	const folder = (/** @type {string} */ name) => ({ folder: `src/content/${name}`, extension: 'json', format: 'json', create: true, i18n: true });
	// The interface's words, as the site says them in the CMS's language (their own translations).
	const en = messages(lang);
	// Projects (bands, line-ups, aliases), only on a site that has them (sections: 'projects').
	const hasProjects = config.sections.includes('projects');
	// A musician's site has records and media; an artist's has works. Each CMS shows only what its site uses, in its words.
	const hasMusic = config.sections.includes('music');
	const hasWorks = config.sections.includes('works');
	const hasDates = config.sections.includes('dates');
	const hasPress = config.sections.includes('press');
	// What can be booked or joined, by kind, each on its page (offers in artist.config.js).
	const hasOffers = config.offers.length > 0;
	const hasPeople = hasProjects || config.sections.includes('musicians');
	const whose = (/** @type {string} */ what) =>
		hasProjects
			? [{ name: 'projects', label: 'Projects', widget: 'relation', collection: 'projects', value_field: '{{slug}}', search_fields: ['title'], display_fields: ['title'], multiple: true, required: false, hint: `Optional: whose ${what} it is. It shows on their page too.` }]
			: [];
	const projects = {
		name: 'projects',
		label: hasMusic ? 'Projects' : 'Series',
		label_singular: hasMusic ? 'Project' : 'Series',
		description: hasMusic
			? 'Your bands, line-ups (solo, duo, trio) and the other names you release under. Each one has its page, with the records, media and dates that name it.'
			: 'Your series and projects: each one has its page, with the works and dates that name it.',
		...folder('projects'),
		...media('projects'),
		slug: '{{title}}',
		identifier_field: 'title',
		summary: '{{title}}',
		fields: [
			{ name: 'title', label: 'Name', widget: 'string' },
			hasMusic
				? { name: 'kind', label: 'Kind', widget: 'select', default: 'band', options: [{ label: 'Band', value: 'band' }, { label: 'Line-up of yours (solo, duo, trio)', value: 'lineup' }, { label: 'Alias: another name you release under', value: 'alias' }, { label: 'Production: a film, a stage piece', value: 'production' }, ...(hasWorks ? [{ label: 'Series of works', value: 'series' }] : [])] }
				: { name: 'kind', label: 'Kind', widget: 'hidden', default: 'series' },
			{ name: 'tagline', label: 'In one line', widget: 'string', required: false, i18n: true, hint: 'Optional: under the name, like Hip hop from Berlin.' },
			...image('image', 'Photo'),
			{ name: 'about', label: 'About', widget: 'markdown', required: false, i18n: true, hint: 'Optional: who plays, what it sounds like, its story.' },
			{ name: 'people', label: 'Musicians', widget: 'relation', collection: 'people', value_field: '{{slug}}', search_fields: ['title'], display_fields: ['title'], multiple: true, required: false, hint: 'Optional: who plays in it, in this order (add them under Musicians first). Each one leads to their page.' },
			links('Profiles', 'Optional: its own Bandcamp, YouTube, Instagram…'),
			{ name: 'order', label: 'Position', widget: 'number', value_type: 'int', required: false, hint: 'Optional: smaller comes first.' },
		],
	};
	const people = {
		name: 'people',
		label: hasMusic ? 'Musicians' : 'People',
		label_singular: hasMusic ? 'Musician' : 'Person',
		description: hasMusic
			? hasProjects ? 'Who plays in your projects: each one has a page, reached from the projects they play in.' : 'Who plays with you: each one has a page, listed on the About page.'
			: 'Who works with you: each one has a page, listed on the About page.',
		...folder('people'),
		...media('people'),
		slug: '{{title}}',
		identifier_field: 'title',
		summary: '{{title}} · {{instrument}}',
		fields: [
			{ name: 'title', label: 'Name', widget: 'string' },
			hasMusic
				? { name: 'instrument', label: 'What they play', widget: 'string', required: false, i18n: true, hint: 'Optional, like Drums, or Voice and guitar.' }
				: { name: 'instrument', label: 'What they do', widget: 'string', required: false, i18n: true, hint: 'Optional, like Curator, or Photographs.' },
			...image('image', 'Photo'),
			{ name: 'about', label: 'About', widget: 'markdown', required: false, i18n: true, hint: 'Optional: their story, in a few lines.' },
			links('Profiles', 'Optional: their own website, Instagram…'),
			{ name: 'order', label: 'Position', widget: 'number', value_type: 'int', required: false, hint: 'Optional: smaller comes first.' },
		],
	};
	const artworks = {
		name: 'artworks',
		label: 'Works',
		label_singular: 'Work',
		description: 'Paintings, drawings, photographs, prints, sculptures, installations: one entry per piece, on the Works page, each with its own page.',
		...folder('artworks'),
		...media('artworks'),
		slug: '{{title}}',
		identifier_field: 'title',
		summary: '{{title}} · {{date | date(\'YYYY\')}}',
		sortable_fields: { fields: ['order', 'date', 'title'], default: { field: 'date', direction: 'descending' } },
		fields: [
			{ name: 'title', label: 'Title', widget: 'string', i18n: true },
			{ name: 'image', label: 'Picture', widget: 'image', hint: 'The whole piece, as large as you have it: the site makes it light.' },
			{ name: 'imageAlt', label: 'What the picture shows', widget: 'string', required: false, i18n: true, hint: 'For people who can’t see it, like Four crouching figures in blue wash.' },
			{ name: 'date', label: 'Year', widget: 'string', required: false, pattern: ['^\\d{4}(-\\d{2}){0,2}$', 'A year (2024), or a month or a day (2024-03, 2024-03-15)'], hint: 'Optional: when it was made. A year is enough.' },
			{ name: 'kind', label: 'Kind', widget: 'select', required: false, options: ['painting', 'drawing', 'photograph', 'print', 'sculpture', 'installation'].map((value) => ({ label: en[/** @type {'painting'} */ (value)], value })) },
			{ name: 'technique', label: 'Technique', widget: 'string', required: false, i18n: true, hint: 'Optional, like Acrylic on canvas, or Ink and watercolour on paper.' },
			{ name: 'size', label: 'Size', widget: 'string', required: false, hint: 'Optional, like 60 × 70 cm.' },
			{ name: 'about', label: 'About', widget: 'markdown', required: false, i18n: true, hint: 'Optional: its story, where it was shown.' },
			{
				name: 'more',
				label: 'More pictures',
				widget: 'list',
				required: false,
				hint: 'Optional: details, other sides, the piece in place. Shown under it, on its page.',
				summary: '{{fields.alt}}',
				fields: [
					{ name: 'image', label: 'Picture', widget: 'image' },
					{ name: 'alt', label: 'What it shows', widget: 'string', required: false },
				],
			},
			...(hasProjects ? [{ name: 'projects', label: 'Series', widget: 'relation', collection: 'projects', value_field: '{{slug}}', search_fields: ['title'], display_fields: ['title'], multiple: true, required: false, hint: 'Optional: the series or project it belongs to. It shows on its page too.' }] : []),
			{ name: 'order', label: 'Position', widget: 'number', value_type: 'int', required: false, hint: 'Optional: smaller comes first; without it, the newest first.' },
		],
	};
	return translate({
		load_config_file: false,
		backend: {
			name: 'gitlab',
			repo: cms.repo,
			branch: cms.branch,
			base_url: cms.host,
			api_root: `${cms.host}/api/v4`,
			auth_type: 'pkce',
			app_id: cms.appId,
		},
		site_url: config.url,
		media_folder: 'static/media',
		public_folder: '/media',
		slug: { encoding: 'ascii', clean_accents: true },
		i18n: { structure: 'single_file', locales, default_locale: defaultLocale },
		collections: [
			...(hasProjects ? [projects] : []),
			...(hasWorks ? [artworks] : []),
			// Who plays in a project: only where there are projects, or a page of the people.
			...(hasProjects || config.sections.includes('musicians') ? [people] : []),
			...(hasMusic ? [{
				name: 'records',
				label: 'Records',
				label_singular: 'Record',
				description: 'Albums, EPs, singles, tracks and mixes, on the Music page. Paste their addresses (Bandcamp, SoundCloud, Spotify, YouTube): the first one that can play is the player.',
				...folder('records'),
				...media('records'),
				slug: '{{title}}',
				identifier_field: 'title',
				summary: '{{date | date(\'YYYY\')}} · {{title}}',
				sortable_fields: { fields: ['date', 'title'], default: { field: 'date', direction: 'descending' } },
				fields: [
					{ name: 'title', label: 'Title', widget: 'string' },
					date,
					{ name: 'kind', label: 'Kind', widget: 'select', default: 'album', options: [{ label: 'Album', value: 'album' }, { label: 'EP', value: 'ep' }, { label: 'Single', value: 'single' }, { label: 'Track', value: 'track' }, { label: 'Live recording', value: 'live' }, { label: 'Mix or DJ set', value: 'mix' }] },
					...image('cover', 'Cover'),
					links('Where to listen', 'Bandcamp, SoundCloud, Spotify, YouTube, Apple Music… The first one that can play in the page is the player.'),
					{ name: 'label', label: 'Record label', widget: 'string', required: false, hint: 'Optional.' },
						{ name: 'about', label: 'About', widget: 'markdown', required: false, i18n: true, hint: 'Optional: credits, the story of the record.' },
					{ name: 'tracks', label: 'Tracks', widget: 'list', required: false, summary: '{{fields.title}} {{fields.duration}}', fields: [{ name: 'title', label: 'Title', widget: 'string' }, { name: 'duration', label: 'Duration', widget: 'string', required: false, hint: 'Optional, like 4:05' }, links('Where to listen to this track', 'Optional: when the tracks are sold or streamed one by one (Beatport, Spotify…).')] },
					...whose('music'),
					{ name: 'player', label: 'Bandcamp player', widget: 'hidden' },
				],
			}] : []),
			...(hasDates ? [{
				name: 'events',
				label: 'Dates',
				label_singular: 'Date',
				description: hasMusic ? 'Concerts, exhibitions and appearances. Past ones stay, listed under past dates.' : 'Exhibitions, performances and screenings. Past ones stay, listed under past dates.',
				...folder('events'),
				slug: '{{date}}-{{title}}',
				identifier_field: 'title',
				summary: '{{date | date(\'YYYY-MM-DD\')}} · {{title}} · {{city}}',
				sortable_fields: { fields: ['date', 'title'], default: { field: 'date', direction: 'descending' } },
				fields: [
					{ ...date, label: 'Date', hint: 'The day it is, or opens.' },
					{ name: 'end', label: 'Until', widget: 'datetime', time_format: false, format: 'YYYY-MM-DD', required: false, hint: 'Optional: the last day, for what lasts (an exhibition). It stays under coming dates until then.' },
					{ name: 'kind', label: 'Kind', widget: 'select', default: hasMusic ? 'concert' : 'exhibition', options: [{ label: 'Concert', value: 'concert' }, { label: 'Exhibition', value: 'exhibition' }, { label: 'Performance', value: 'performance' }, { label: 'Screening', value: 'screening' }, { label: 'Tour (its stops are dates too)', value: 'tour' }] },
					{ name: 'title', label: 'Event', widget: 'string', i18n: true, hint: hasMusic ? 'As announced, like Fête de la musique' : 'As announced, like Ten years of the gallery (group show)' },
					{ name: 'venue', label: 'Venue', widget: 'string', required: false },
					{ name: 'city', label: 'City', widget: 'string', required: false },
					{ name: 'country', label: 'Country', widget: 'string', required: false },
					{ name: 'lat', label: 'Latitude', widget: 'number', value_type: 'float', min: -90, max: 90, required: false, hint: 'Optional, with the longitude: where the venue is on a map, like 44.4236 (OpenStreetMap: right-click › Show address).' },
					{ name: 'lng', label: 'Longitude', widget: 'number', value_type: 'float', min: -180, max: 180, required: false, hint: 'Optional, like 2.6156.' },
					{ name: 'tour', label: 'Tour', widget: 'relation', collection: 'events', value_field: '{{slug}}', search_fields: ['title'], display_fields: ['title'], filters: [{ field: 'kind', values: ['tour'] }], required: false, hint: 'Optional: the tour this date is a stop of.' },
					{ name: 'url', label: 'Link', widget: 'string', required: false, hint: 'Optional: tickets or the event’s page.' },
					...whose('date'),
					...(hasOffers ? [{ name: 'offer', label: 'Offer', widget: 'relation', collection: 'offers', value_field: '{{slug}}', search_fields: ['title'], display_fields: ['title'], required: false, hint: 'Optional: what it is a date of. It shows on its poster too.' }] : []),
				],
			}] : []),
			...(hasMusic ? [{
				name: 'media',
				label: 'Media',
				label_singular: 'Video, sound or photo',
				description: 'Videos, sounds and photos, after the records on the Music page: a YouTube, Facebook or SoundCloud address, a sound file, or a photo.',
				...folder('media'),
				...media('media'),
				slug: '{{title}}',
				identifier_field: 'title',
				sortable_fields: { fields: ['date', 'title'], default: { field: 'date', direction: 'descending' } },
				fields: [
					{ name: 'title', label: 'Title', widget: 'string', i18n: true },
					{ name: 'url', label: 'Address', widget: 'string', required: false, pattern: ['^https?://', 'An address that starts with https://'], hint: 'A video or a sound: its YouTube, Facebook, SoundCloud or Spotify address. Or leave it empty and add a sound file or a photo below.' },
					{ name: 'audio', label: 'Sound file', widget: 'file', required: false, hint: 'Or a sound of your own: an MP3, played in the page.' },
					...image('file', 'Photo'),
					{ ...date, required: false, hint: 'Optional: the newest come first.' },
					...whose('medium'),
					{ name: 'thumbnail', label: 'Thumbnail', widget: 'hidden' },
				],
			}] : []),
			...(hasOffers ? [{
				name: 'offers',
				label: 'Offers',
				label_singular: 'Offer',
				description: 'What people can book or join: a concert, a workshop, a show. Each one fills a screen on the page of its kind; the first of each kind is also on the home page.',
				...folder('offers'),
				...media('offers'),
				slug: '{{title}}',
				identifier_field: 'title',
				summary: '{{title}} · {{kind}}',
				sortable_fields: { fields: ['order', 'title'], default: { field: 'order', direction: 'ascending' } },
				fields: [
					// A name, like a record's: the same in every language.
					{ name: 'title', label: 'Title', widget: 'string' },
					{ name: 'kind', label: 'Kind', widget: 'select', default: config.offers[0].kind, options: config.offers.map((k) => ({ label: k.type, value: k.kind })), hint: 'Which page it is on.' },
					{ name: 'summary', label: 'In one line', widget: 'string', required: false, i18n: true, hint: 'Optional: under the title.' },
					{ name: 'text', label: 'Text', widget: 'markdown', i18n: true, hint: 'Two or three sentences: what it is, for whom.' },
					{ name: 'tags', label: 'Keywords', widget: 'list', required: false, i18n: true, hint: 'Optional: one or two words each, like an instrument or a theme.' },
					...(hasPeople ? [{ name: 'players', label: 'Who plays', widget: 'relation', collection: hasProjects ? 'projects' : 'people', value_field: '{{slug}}', search_fields: ['title'], display_fields: ['title'], multiple: true, required: false, hint: 'Optional: each one leads to their page.' }] : []),
					{
						name: 'facts',
						label: 'Good to know',
						widget: 'list',
						required: false,
						i18n: true,
						summary: '{{fields.label}}: {{fields.value}}',
						hint: 'Optional: one line each, like Duration: 90 minutes; Language: English.',
						fields: [
							{ name: 'label', label: 'What', widget: 'string', i18n: true },
							{ name: 'value', label: 'Answer', widget: 'string', i18n: true },
						],
					},
					{ name: 'action', label: 'Button', widget: 'string', required: false, i18n: true, hint: 'Opens an e-mail to you with the title as subject. Empty: no button.' },
					...image('image', 'Photo'),
					{ name: 'credit', label: 'Photographer', widget: 'string', required: false },
					{ name: 'medium', label: 'Video or sound', widget: 'string', required: false, pattern: ['^https?://', 'An address that starts with https://'], hint: 'Optional: a YouTube, SoundCloud or Bandcamp address, played from the poster.' },
					{ name: 'order', label: 'Position', widget: 'number', value_type: 'int', required: false, hint: 'Optional: smaller comes first.' },
				],
			}] : []),
			...(hasPress ? [{
				name: 'press',
				label: 'Press',
				label_singular: 'Article',
				description: 'What was written about you: the Press page lists it, newest first, each line leading to the article.',
				...folder('press'),
				slug: '{{date}}-{{title}}',
				identifier_field: 'title',
				summary: '{{date | date(\'YYYY-MM-DD\')}} · {{source}} · {{title}}',
				sortable_fields: { fields: ['date', 'title'], default: { field: 'date', direction: 'descending' } },
				fields: [
					{ name: 'title', label: 'Title', widget: 'string', hint: 'The article’s, as published.' },
					{ name: 'source', label: 'Published in', widget: 'string', required: false, hint: 'The newspaper, magazine, radio or blog.' },
					{ ...date, required: false },
					{ name: 'url', label: 'Address', widget: 'string', required: false, pattern: ['^https?://', 'An address that starts with https://'] },
					{ name: 'quote', label: 'Quote', widget: 'text', required: false, i18n: true, hint: 'Optional: a few words of it, exactly as written.' },
				],
			}] : []),
			{
				name: 'pages',
				label: 'Pages',
				label_singular: 'Page',
				description: 'Other pages: press kit, rider, workshops… Each one gets its own address and, if you want, a place in the menu.',
				...folder('pages'),
				...media('pages'),
				slug: '{{title}}',
				identifier_field: 'title',
				fields: [
					{ name: 'title', label: 'Title', widget: 'string', i18n: true },
					{ name: 'body', label: 'Text', widget: 'markdown', i18n: true },
					{
						name: 'place',
						label: 'Where it is linked',
						widget: 'select',
						default: 'menu',
						options: [
							{ label: 'In the menu', value: 'menu' },
							{ label: 'On the dates page, for organisers (rider, press kit)', value: 'dates' },
							{ label: 'On the contact page', value: 'contact' },
							{ label: 'In the footer of every page (legal notice, privacy)', value: 'footer' },
							{ label: 'Only at its address', value: 'none' },
						],
					},
					{ name: 'order', label: 'Position', widget: 'number', value_type: 'int', required: false, hint: 'Optional: smaller comes first.' },
					{ name: 'path', label: 'Address', widget: 'string', required: false, pattern: ['^[a-z0-9-]+(/[a-z0-9-]+)*$', 'Small letters, digits, - and /, like about/charter'], hint: 'Optional: its address on the site, if not made from its title (about/charter).' },
					...search('the start of the text'),
				],
			},
			{
				name: 'settings',
				label: 'Settings',
				i18n: true,
				...media('settings'),
				files: [
					{
						name: 'site',
						label: 'Artist',
						file: 'src/content/settings/site.json',
							i18n: true,
						fields: [
							{ name: 'name', label: 'Name', widget: 'string' },
							{ name: 'role', label: 'What you do', widget: 'string', required: false, i18n: true, hint: 'Optional, like DJ & producer, or Band.' },
							{ name: 'genres', label: 'Genres', widget: 'list', required: false, hint: 'Optional: on the home page, separated by commas.' },
							{ name: 'tagline', label: 'In one line', widget: 'string', required: false, i18n: true, hint: 'Under the name on the home page, and when the site is shared.' },
							{ name: 'bio', label: 'Biography', widget: 'markdown', required: false, i18n: true },
							...image('image', 'Photo'),
							...(hasMusic || hasWorks
								? [{ name: 'featured', label: 'On the home page', widget: 'relation', collection: hasMusic ? 'records' : 'artworks', value_field: '{{slug}}', search_fields: ['title'], display_fields: ['title'], multiple: true, required: false, hint: `Optional: the ${hasMusic ? 'records' : 'works'} shown first on the home page, in this order. Without them, the newest three.` }]
								: []),
							{ name: 'location', label: 'Based in', widget: 'string', required: false, i18n: true, hint: 'Like Berlin, Germany' },
							{ name: 'email', label: 'Contact e-mail', widget: 'string', required: false, hint: 'For bookings; shown on the contact page.' },
							links('Profiles', 'Bandcamp, SoundCloud, YouTube, Spotify, Instagram…: their names are recognised from the address.'),
							{
								name: 'theme',
								label: 'Colours',
								widget: 'object',
								required: false,
								collapsed: true,
								hint: 'Optional: empty, the site follows the visitor’s light or dark mode.',
								fields: [
									{ name: 'paper', label: 'Background', widget: 'color', required: false },
									{ name: 'ink', label: 'Text', widget: 'color', required: false },
									{ name: 'accent', label: 'Accent', widget: 'color', required: false, hint: 'Buttons and the player.' },
								],
							},
						],
					},
					{
						name: 'sections',
						label: 'Pages’ introductions (optional)',
						file: 'src/content/settings/sections.json',
							i18n: true,
							editor: { preview: false },
						fields: /** @type {const} */ (['home', ...(hasWorks ? /** @type {const} */ (['works']) : []), ...(hasProjects ? /** @type {const} */ (['projects']) : []), ...(config.sections.includes('musicians') ? /** @type {const} */ (['musicians']) : []), ...(hasMusic ? /** @type {const} */ (['music']) : []), ...(hasDates ? /** @type {const} */ (['dates']) : []), ...(hasPress ? /** @type {const} */ (['press']) : []), 'about', 'contact']).map((section) => ({
							name: section,
							label: section === 'musicians' && !hasMusic ? en.people : en[section],
							widget: 'object',
							required: false,
							collapsed: true,
							fields: [
								{ name: 'intro', label: 'Introduction', widget: 'text', required: false, i18n: true },
								...search('the introduction'),
							],
						})),
					},
					{
						name: 'ui',
						label: 'Interface words',
						file: 'src/content/settings/ui.json',
							i18n: true,
							editor: { preview: false },
						fields: keys.map((key) => ({ name: key, label: en[key], widget: 'string', required: false, i18n: true, hint: 'Empty: the default wording.' })),
					},
				],
			},
		],
	}, lang === 'en' ? {} : wordsOf(lang));
}

const TITLES = /** @type {Record<string, string>} */ ({ en: 'Edit the site', fr: 'Modifier le site', de: 'Website bearbeiten', es: 'Editar el sitio' });

/** /admin/index.html: Sveltia, then the config; ?test=true edits a throwaway copy in the browser. In the CMS's language, given the config. */
export const cmsPage = (/** @type {Pick<import('./config.js').ArtistConfig, 'cms' | 'defaultLocale'> | undefined} */ config = undefined) => {
	const lang = config ? cmsLocale(config) : 'en';
	// The site's own fields' widgets (cms.widgets: a module of static/admin/ that registers them).
	const widgets = config?.cms.widgets ? `\n\t\t\t(await import(${JSON.stringify(`./${config.cms.widgets.replace(/^\.?\//, '')}`)})).default(CMS);` : '';
	return `<!doctype html>
<html lang="${lang}">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<meta name="robots" content="noindex" />
		<title>${TITLES[lang]}</title>
	</head>
	<body>
		<script>window.CMS_MANUAL_INIT = true;</script>
		<script src="${SVELTIA}"></script>
		<script type="module">
			import config from './config.js';
			if (new URLSearchParams(location.search).has('test')) config.backend = { name: 'test-repo' };${widgets}
			// The preview: the site's own pages, with the entry being edited (built by artist build).
			await import('./preview.js').catch(() => console.info('No preview: run artist build.'));
			CMS.init({ config });
		</script>
	</body>
</html>
`;
};
