<script>
	// About: the photo, the biography, the profiles, and how to write.
	import { media } from '../links.js';
	import Links from './Links.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'about' }> }} */
	let { data } = $props();
	const { site, ui } = $derived(data);
</script>

<artist-about>
	{#if site.image}<img src={media(site.image)} alt={site.imageAlt} />{/if}
	<div>
		<header>
			<h1>{site.name}</h1>
			{#if site.location}<p>{site.location}</p>{/if}
		</header>
		{#if site.bio}<section>{@html site.bio}</section>{/if}
		{#if site.email}
			<section>
				<h2>{ui.writeTo}</h2>
				<p><a href="mailto:{site.email}">{site.email}</a></p>
			</section>
		{/if}
		{#if site.links.length}
			<section>
				<h2>{ui.elsewhere}</h2>
				<Links links={site.links} />
			</section>
		{/if}
	</div>
</artist-about>
