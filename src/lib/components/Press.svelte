<script>
	// Press: what was written about the artist, newest first; each line leads to the article.
	import { longDate } from '../links.js';
	import PageHead from './PageHead.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'press' }> }} */
	let { data } = $props();
	const { ui } = $derived(data);
</script>

<PageHead section title={ui.press} intro={data.text.intro} />
<ol data-events data-press>
	{#each data.press as p (p.slug)}
		<li>
			<svelte:element this={p.url ? 'a' : 'div'} href={p.url || undefined} rel={p.url ? 'noopener' : undefined}>
				{#if p.date}<time datetime={p.date}>{longDate(p.date, data.dates)}</time>{/if}
				<strong>{p.title}</strong>
				{#if p.source || p.quote}<span>{p.source}{#if p.source && p.quote}{' · '}{/if}{#if p.quote}<q>{p.quote}</q>{/if}</span>{/if}
			</svelte:element>
		</li>
	{/each}
</ol>
