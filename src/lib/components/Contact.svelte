<script>
	// Contact: one column of buttons: how to book, the pages for organisers, where to follow. Each says what
	// it is, so the groups' names are for screen readers.
	import { href } from '../links.js';
	import PageHead from './PageHead.svelte';
	import Links from './Links.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'contact' }> }} */
	let { data } = $props();
	const { artist, ui } = $derived(data);
</script>

<PageHead section title={ui.contact} intro={data.text.intro} />
<artist-contact>
	{#if artist.email}<p><a href="mailto:{artist.email}" data-cta>{ui.book}</a></p>{/if}
	{#if data.pages.length}
		<section aria-label={ui.forOrganisers}>
			<ul data-links>{#each data.pages as p (p.slug)}<li><a href={href(data, p.path)}>{p.title}</a></li>{/each}</ul>
		</section>
	{/if}
	{#if artist.links.length}<section aria-label={ui.follow}><Links links={artist.links} /></section>{/if}
</artist-contact>
