<script>
	// An artwork: its picture as large as the screen allows, and beside it (under it on phones) what it is, made how,
	// how large, when, its series and its story; its other pictures after. Then other works, so the page leads on.
	import Img from './Img.svelte';
	import ArtworkCard from './ArtworkCard.svelte';
	import { href, longDate } from '../links.js';
	import { fill } from '../i18n.js';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'artwork' }> }} */
	let { data } = $props();
	const { work, ui } = $derived(data);
	const facts = $derived([work.kind ? ui[work.kind] : '', work.technique, work.size].filter(Boolean));
</script>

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

{#if data.others.length}
	<section aria-label={fill(ui.nextWorks, { name: data.artist.name })}>
		<ol data-works>
			{#each data.others as other (other.slug)}<ArtworkCard work={other} where={data} />{/each}
		</ol>
	</section>
{/if}
