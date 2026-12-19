<script>
	// The way on: the next page of the menu, at the end of each page (when the site asks for it).
	import { fill } from '../i18n.js';
	import { href } from '../links.js';

	/** @type {{ data: import('../site.js').LayoutData & { path: string } }} */
	let { data } = $props();
	const sentences = /** @type {Record<string, keyof import('../i18n.js').Messages>} */ ({ home: 'nextHome', works: 'nextWorks', projects: 'nextProjects', musicians: 'nextMusicians', music: 'nextMusic', dates: 'nextDates', about: 'nextAbout', contact: 'nextContact' });
	const next = $derived.by(() => {
		const nav = data.nav.some((n) => n.path === '') ? data.nav : [{ section: 'home', path: '', label: data.ui.home }, ...data.nav];
		const at = nav.findIndex((n) => (n.path === '' ? data.path === '' : data.path === n.path || data.path.startsWith(`${n.path}/`)));
		return nav[(at + 1) % nav.length];
	});
	const sentence = $derived(next.section === 'musicians' && !data.music ? 'nextPeople' : sentences[next.section]);
	const text = $derived(sentence ? fill(data.ui[sentence], { name: data.artist.name }) : next.label);
</script>

<nav aria-label={data.ui.nextLabel} data-next>
	<a href={href(data, next.path)}><span>{data.ui.nextLabel}</span><strong>{text}</strong><span aria-hidden="true">→</span></a>
</nav>
