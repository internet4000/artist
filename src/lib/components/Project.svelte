<script>
	// A project: its photo and its story, where to find it, then its music, videos and dates: those that name it.
	import Img from './Img.svelte';
	import Icon from './Icon.svelte';
	import EventRow from './EventRow.svelte';
	import PlayButton from './PlayButton.svelte';
	import ReleaseRow from './ReleaseRow.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'project' }> }} */
	let { data } = $props();
	const { project, ui } = $derived(data);
	const releases = $derived(data.groups.flatMap((g) => g.items));
	const view = $derived(releases.every((r) => r.cover) ? 'grid' : 'list');
</script>

<artist-project>
	{#if project.image}<Img src={project.image} alt={project.imageAlt} sizes="(min-width: 48rem) 45vw, 92vw" eager />{/if}
	<div>
		<header>
			<h1>{project.title}</h1>
			<p>{[ui[project.kind], project.tagline].filter(Boolean).join(' · ')}</p>
		</header>
		{#if project.about}<div data-prose>{@html project.about}</div>{/if}
		{#if project.links.length}
			<artist-actions role="group" aria-label={ui.follow}>
				{#each project.links as l (l.url)}<a href={l.url} rel="noopener"><Icon provider={l.provider} />{l.name}<span aria-hidden="true">↗</span></a>{/each}
			</artist-actions>
		{/if}
	</div>
</artist-project>

{#if releases.length}
	<section>
		<h2>{ui.music}</h2>
		<ol data-releases data-view={view}>
			{#each releases as release (release.slug)}<ReleaseRow {release} where={data} {view} />{/each}
		</ol>
	</section>
{/if}
{#if data.videos.length}
	<section>
		<h2>{ui.videos}</h2>
		<artist-videos>
			{#each data.videos as video (video.slug)}
				<article>
					{#if video.thumbnail}<Img src={video.thumbnail} sizes="(min-width: 48rem) 24rem, 92vw" />{/if}
					<h3><a href={video.url}>{video.title}</a></h3>
					{#if video.embed}<PlayButton item={{ slug: video.slug, title: video.title, kind: 'video', href: video.url, embed: video.embed }} {ui} />{/if}
				</article>
			{/each}
		</artist-videos>
	</section>
{/if}
{#if data.upcoming.length}
	<section>
		<h2>{ui.upcoming}</h2>
		<ol data-events>{#each data.upcoming as event (event.slug)}<EventRow {event} locale={data.dates} />{/each}</ol>
	</section>
{/if}
{#if data.past.length}
	<section>
		<h2>{ui.past}</h2>
		<ol data-events>{#each data.past as event (event.slug)}<EventRow {event} locale={data.dates} />{/each}</ol>
	</section>
{/if}
