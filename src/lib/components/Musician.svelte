<script>
	// A musician: their photo, what they play, their story and profiles, then the projects they play in.
	import Img from './Img.svelte';
	import Icon from './Icon.svelte';
	import { href } from '../links.js';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'musician' }> }} */
	let { data } = $props();
	const { musician, ui } = $derived(data);
</script>

<artist-project data-musician>
	{#if musician.image}<Img src={musician.image} alt={musician.imageAlt} sizes="(min-width: 48rem) 45vw, 92vw" place="musician" eager />{/if}
	<div>
		<header>
			<h1>{musician.title}</h1>
			{#if musician.instrument}<p>{musician.instrument}</p>{/if}
		</header>
		{#if musician.about}<div data-prose>{@html musician.about}</div>{/if}
		{#if data.projects.length}
			<section>
				<h2>{ui.playsIn}</h2>
				<ul data-links>
					{#each data.projects as p (p.slug)}<li><a href={href(data, `${data.paths.projects}/${p.slug}`)}>{p.title}</a></li>{/each}
				</ul>
			</section>
		{/if}
		{#if musician.links.length}
			<artist-actions role="group" aria-label={ui.follow}>
				{#each musician.links as l (l.url)}<a href={l.url} rel="noopener"><Icon provider={l.provider} />{l.name}<span aria-hidden="true">↗</span></a>{/each}
			</artist-actions>
		{/if}
	</div>
</artist-project>
