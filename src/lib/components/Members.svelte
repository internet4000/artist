<script>
	// Who plays: each musician's name, leading to their page, and what they play. No photos: they're on their pages.
	import { href } from '../links.js';

	/** @type {{ data: import('../site.js').LayoutData, musicians: import('../content.js').Person[], heading?: boolean }} */
	let { data, musicians, heading = true } = $props();
</script>

<section>
	{#if heading}<h2>{data.ui.musicians}</h2>{/if}
	<ul data-musicians>
		{#each musicians as m (m.slug)}
			<li><a href={href(data, `${data.paths.musicians}/${m.slug}`)}>{m.title}</a>{#if m.instrument}<span>{m.instrument}</span>{/if}</li>
		{/each}
	</ul>
</section>
