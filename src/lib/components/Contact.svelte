<script>
	// Contact: where to follow, and how to book.
	import { href } from '../links.js';
	import PageHead from './PageHead.svelte';
	import Links from './Links.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'contact' }> }} */
	let { data } = $props();
	const { artist, ui } = $derived(data);
</script>

<PageHead section title={ui.contact} intro={data.text.intro} />
<artist-contact>
	{#if artist.links.length}
		<section>
			<h2>{ui.follow}</h2>
			<Links links={artist.links} />
		</section>
	{/if}
	{#if artist.email}
		<section>
			<h2>{ui.bookingVia}</h2>
			<p><a href="mailto:{artist.email}" data-cta>{ui.book}</a></p>
		</section>
	{/if}
	{#if data.pages.length}
		<section>
			<h2>{ui.forOrganisers}</h2>
			<ul data-links>{#each data.pages as p (p.slug)}<li><a href={href(data, p.slug)}>{p.title}</a></li>{/each}</ul>
		</section>
	{/if}
</artist-contact>
