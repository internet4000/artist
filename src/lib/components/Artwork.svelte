<script>
	// An artwork: its picture as large as the screen allows, and beside it (under it on phones) what it is, made how,
	// how large, when, its series and its story; its other pictures after. Then the way on: the work before and the
// one after (and the ← → keys), and back to all of them.
	import Img from './Img.svelte';
	import { href, longDate } from '../links.js';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'artwork' }> }} */
	let { data } = $props();
	const { work, ui } = $derived(data);
	/** ← and → go to the work before and after, as the links do (not while typing, nor with a modifier). @param {KeyboardEvent} e */
	const keys = (e) => {
		if (e.repeat || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
		if (/** @type {HTMLElement} */ (e.target).closest?.('input, textarea, select, [contenteditable]')) return;
		const rel = { ArrowLeft: 'prev', ArrowRight: 'next' }[e.key];
		/** @type {HTMLAnchorElement | null} */ (rel && document.querySelector(`[data-sequence] a[rel=${rel}]`))?.click();
	};
	const facts = $derived([work.kind ? ui[work.kind] : '', work.technique, work.size].filter(Boolean));
</script>

<svelte:window onkeydown={keys} />

<artist-artwork>
	{#if work.image}<Img src={work.image} alt={work.imageAlt} sizes="(min-width: 48rem) 60vw, 100vw" place="artwork" eager />{/if}
	<div>
		<header>
			<h1>{work.title}</h1>
			{#if facts.length || work.date}
				<p>{facts.join(' · ')}{#if facts.length && work.date}{' · '}{/if}{#if work.date}<time datetime={work.date}>{longDate(work.date, data.dates)}</time>{/if}</p>
			{/if}
			{#if data.by?.length}<p>{#each data.by as p, i (p.slug)}{i ? ', ' : ''}<a href={href(data, `${data.paths.projects}/${p.slug}`)}>{p.title}</a>{/each}</p>{/if}
		</header>
		{#if work.about}<div data-prose>{@html work.about}</div>{/if}
	</div>
</artist-artwork>

{#if work.images.length > 1}
	<section aria-label={ui.pictures}>
		<ul data-pictures>
			{#each work.images.slice(1) as picture (picture.src)}<li><Img src={picture.src} alt={picture.alt} sizes="(min-width: 48rem) 45vw, 100vw" place="pictures" /></li>{/each}
		</ul>
	</section>
{/if}

{#if data.previous && data.next}
	<!-- The way through the works: the one before, where this one is among them (back to all), the one after; ← → too. -->
	<nav data-sequence aria-label={ui.works}>
		<a href={href(data, `${data.paths.works}/${data.previous.slug}`)} rel="prev">
			<span aria-hidden="true">←</span>
			{#if data.previous.image}<Img src={data.previous.image} sizes="4rem" place="sequence" />{/if}
			<span><small>{ui.previous}</small><span>{data.previous.title}</span></span>
		</a>
		<a href={href(data, data.paths.works)}>{data.position} / {data.count}</a>
		<a href={href(data, `${data.paths.works}/${data.next.slug}`)} rel="next">
			<span><small>{ui.next}</small><span>{data.next.title}</span></span>
			{#if data.next.image}<Img src={data.next.image} sizes="4rem" place="sequence" />{/if}
			<span aria-hidden="true">→</span>
		</a>
	</nav>
{/if}
