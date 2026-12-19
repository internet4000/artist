// Sveltia CMS, generated from the site's config: the same fields as src/lib/site.js reads.
// Served at /admin/ (index.html) and /admin/config.js by two thin routes in the site.
// Fields that are translated say `i18n: true`; the rest are written once, in the default language.
import { keys, messages } from './i18n.js';

/** Pinned: update by hand to a release at least a week old (supply chain). */
export const SVELTIA = 'https://unpkg.com/@sveltia/cms@5.1.0/dist/sveltia-cms.js';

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
	const media = (/** @type {string} */ name) => ({ media_folder: `/static/media/${name}/{{filename}}`, public_folder: `/media/${name}/{{filename}}` });
	const folder = (/** @type {string} */ name) => ({ folder: `src/content/${name}`, extension: 'json', format: 'json', create: true, i18n: true });
	const en = messages('en');
	// Projects (bands, line-ups, aliases), only on a site that has them (sections: 'projects').
	const hasProjects = config.sections.includes('projects');
	const whose = (/** @type {string} */ what) =>
		hasProjects
			? [{ name: 'projects', label: 'Projects', widget: 'relation', collection: 'projects', value_field: '{{slug}}', search_fields: ['title'], display_fields: ['title'], multiple: true, required: false, hint: `Optional: whose ${what} it is. It shows on their page too.` }]
			: [];
	const projects = {
		name: 'projects',
		label: 'Projects',
		label_singular: 'Project',
		description: 'Your bands, line-ups (solo, duo, trio) and the other names you release under. Each one has its page, with the records, media and dates that name it.',
		...folder('projects'),
		...media('projects'),
		slug: '{{title}}',
		identifier_field: 'title',
		summary: '{{title}}',
		fields: [
			{ name: 'title', label: 'Name', widget: 'string' },
			{ name: 'kind', label: 'Kind', widget: 'select', default: 'band', options: [{ label: 'Band', value: 'band' }, { label: 'Line-up of yours (solo, duo, trio)', value: 'lineup' }, { label: 'Alias: another name you release under', value: 'alias' }] },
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
		label: 'Musicians',
		label_singular: 'Musician',
		description: hasProjects ? 'Who plays in your projects: each one has a page, reached from the projects they play in.' : 'Who plays with you: each one has a page, listed on the About page.',
		...folder('people'),
		...media('people'),
		slug: '{{title}}',
		identifier_field: 'title',
		summary: '{{title}} · {{instrument}}',
		fields: [
			{ name: 'title', label: 'Name', widget: 'string' },
			{ name: 'instrument', label: 'What they play', widget: 'string', required: false, i18n: true, hint: 'Optional, like Drums, or Voice and guitar.' },
			...image('image', 'Photo'),
			{ name: 'about', label: 'About', widget: 'markdown', required: false, i18n: true, hint: 'Optional: their story, in a few lines.' },
			links('Profiles', 'Optional: their own website, Instagram…'),
			{ name: 'order', label: 'Position', widget: 'number', value_type: 'int', required: false, hint: 'Optional: smaller comes first.' },
		],
	};
	return {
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
			people,
			{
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
					{ name: 'kind', label: 'Kind', widget: 'select', default: 'album', options: [{ label: 'Album', value: 'album' }, { label: 'EP', value: 'ep' }, { label: 'Single', value: 'single' }, { label: 'Track', value: 'track' }, { label: 'Mix or DJ set', value: 'mix' }] },
					...image('cover', 'Cover'),
					links('Where to listen', 'Bandcamp, SoundCloud, Spotify, YouTube, Apple Music… The first one that can play in the page is the player.'),
					{ name: 'label', label: 'Record label', widget: 'string', required: false, hint: 'Optional.' },
						{ name: 'about', label: 'About', widget: 'markdown', required: false, i18n: true, hint: 'Optional: credits, the story of the record.' },
					{ name: 'tracks', label: 'Tracks', widget: 'list', required: false, summary: '{{fields.title}} {{fields.duration}}', fields: [{ name: 'title', label: 'Title', widget: 'string' }, { name: 'duration', label: 'Duration', widget: 'string', required: false, hint: 'Optional, like 4:05' }, links('Where to listen to this track', 'Optional: when the tracks are sold or streamed one by one (Beatport, Spotify…).')] },
					...whose('music'),
					{ name: 'player', label: 'Bandcamp player', widget: 'hidden' },
				],
			},
			{
				name: 'events',
				label: 'Dates',
				label_singular: 'Date',
				description: 'Concerts and appearances. Past ones stay, listed under past dates.',
				...folder('events'),
				slug: '{{date}}-{{title}}',
				identifier_field: 'title',
				summary: '{{date | date(\'YYYY-MM-DD\')}} · {{title}} · {{city}}',
				sortable_fields: { fields: ['date', 'title'], default: { field: 'date', direction: 'descending' } },
				fields: [
					date,
					{ name: 'title', label: 'Event', widget: 'string', i18n: true, hint: 'As announced, like Fête de la musique' },
					{ name: 'venue', label: 'Venue', widget: 'string', required: false },
					{ name: 'city', label: 'City', widget: 'string', required: false },
					{ name: 'country', label: 'Country', widget: 'string', required: false },
					{ name: 'url', label: 'Link', widget: 'string', required: false, hint: 'Optional: tickets or the event’s page.' },
					...whose('date'),
				],
			},
			{
				name: 'media',
				label: 'Media',
				label_singular: 'Video, sound or photo',
				description: 'Videos, sounds and photos, after the records on the Music page: a YouTube or SoundCloud address, or a photo.',
				...folder('media'),
				...media('media'),
				slug: '{{title}}',
				identifier_field: 'title',
				sortable_fields: { fields: ['date', 'title'], default: { field: 'date', direction: 'descending' } },
				fields: [
					{ name: 'title', label: 'Title', widget: 'string', i18n: true },
					{ name: 'url', label: 'Address', widget: 'string', required: false, pattern: ['^https?://', 'An address that starts with https://'], hint: 'A video or a sound: its YouTube, SoundCloud or Spotify address. Or leave it empty and add a photo below.' },
					...image('file', 'Photo'),
					{ ...date, required: false, hint: 'Optional: the newest come first.' },
					...whose('medium'),
					{ name: 'thumbnail', label: 'Thumbnail', widget: 'hidden' },
				],
			},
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
						fields: /** @type {const} */ (['home', ...(hasProjects ? /** @type {const} */ (['projects']) : []), ...(config.sections.includes('musicians') ? /** @type {const} */ (['musicians']) : []), 'music', 'dates', 'about', 'contact']).map((section) => ({
							name: section,
							label: en[section],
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
	};
}

/** /admin/index.html: Sveltia, then the config; ?test=true edits a throwaway copy in the browser. */
export const cmsPage = () => `<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<meta name="robots" content="noindex" />
		<title>Edit the site</title>
	</head>
	<body>
		<script>window.CMS_MANUAL_INIT = true;</script>
		<script src="${SVELTIA}"></script>
		<script type="module">
			import config from './config.js';
			if (new URLSearchParams(location.search).has('test')) config.backend = { name: 'test-repo' };
			// The preview: the site's own pages, with the entry being edited (built by artist build).
			await import('./preview.js').catch(() => console.info('No preview: run artist build.'));
			CMS.init({ config });
		</script>
	</body>
</html>
`;
