<script>
	// A project: its photo and its story, where to find it, then its records, media and dates: those that name it.
	import Img from './Img.svelte';
	import Icon from './Icon.svelte';
	import EventRow from './EventRow.svelte';
	import Media from './Media.svelte';
	import Members from './Members.svelte';
	import { split } from '../content.js';
	import { today } from '../today.svelte.js';
	import PlayButton from './PlayButton.svelte';
	import ReleaseRow from './ReleaseRow.svelte';
	import ArtworkCard from './ArtworkCard.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'project' }> }} */
	let { data } = $props();
	const { project, ui } = $derived(data);
	const releases = $derived(data.groups.flatMap((g) => g.items));
	const day = today(() => data.today);
	const { upcoming, past } = $derived(split(data.events, day.value));
	const view = $derived(releases.every((r) => r.cover) ? 'grid' : 'list');
</script>

<artist-project>
	{#if project.image}<Img src={project.image} alt={project.imageAlt} sizes="(min-width: 48rem) 45vw, 92vw" place="project" eager />{/if}
	<div>
		<header>
			<h1>{project.title}</h1>
			<p>{[ui[project.kind], project.tagline].filter(Boolean).join(' · ')}</p>
		</header>
		{#if project.about}<div data-prose>{@html project.about}</div>{/if}
		{#if data.musicians.length}<Members {data} musicians={data.musicians} />{/if}
		{#if project.links.length}
			<artist-actions role="group" aria-label={ui.follow}>
				{#each project.links as l (l.url)}<a href={l.url} rel="noopener"><Icon provider={l.provider} />{l.name}<span aria-hidden="true">↗</span></a>{/each}
			</artist-actions>
		{/if}
	</div>
</artist-project>

{#if data.works.length}
	<section>
		<h2>{ui.works}</h2>
		<ol data-works>{#each data.works as work (work.slug)}<ArtworkCard {work} where={data} />{/each}</ol>
	</section>
{/if}
{#if releases.length}
	<section>
		<h2>{ui.music}</h2>
		<ol data-releases data-view={view}>
			{#each releases as release (release.slug)}<ReleaseRow {release} where={data} {view} />{/each}
		</ol>
	</section>
{/if}
{#if data.media.length}
	<section>
		<h2>{ui.media}</h2>
		<Media media={data.media} {ui} level={3} />
	</section>
{/if}
{#if upcoming.length}
	<section>
		<h2>{ui.upcoming}</h2>
		<ol data-events>{#each upcoming as event (event.slug)}<EventRow {event} locale={data.dates} ui={data.ui} />{/each}</ol>
	</section>
{/if}
{#if past.length}
	<section>
		<h2>{ui.past}</h2>
		<ol data-events>{#each past as event (event.slug)}<EventRow {event} locale={data.dates} ui={data.ui} />{/each}</ol>
	</section>
{/if}
