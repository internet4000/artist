<script>
	// An artwork in a list: its picture, title and year; the whole card leads to its page.
	import Img from './Img.svelte';
	import { href, year } from '../links.js';

	/** @type {{ work: import('../site.js').Artwork, where: import('../site.js').LayoutData, heading?: boolean, eager?: boolean }} */
	let { work, where, heading = false, eager = false } = $props();
</script>

<li>
	{#if work.image}<Img src={work.image} alt={work.imageAlt} sizes="(min-width: 64rem) 22rem, (min-width: 40rem) 45vw, 92vw" place="works" {eager} />{/if}
	<a href={href(where, `${where.paths.works}/${work.slug}`)}>
		{#if heading}<h2>{work.title}</h2>{:else}<strong>{work.title}</strong>{/if}
		{#if work.date}<time datetime={work.date}>{year(work.date)}</time>{/if}
	</a>
</li>
