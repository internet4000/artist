<script>
	// Home: the artist, the latest release ready to play, then the music, the next dates and videos.
	import { href, media } from '../links.js';
	import ReleaseCard from './ReleaseCard.svelte';
	import EventList from './EventList.svelte';
	import VideoCard from './VideoCard.svelte';
	import PlayButton from './PlayButton.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'home' }> }} */
	let { data } = $props();
	const { site, ui } = $derived(data);
	const latest = $derived(data.releases[0]);
</script>

<header>
	{#if site.image}<img src={media(site.image)} alt={site.imageAlt} />{/if}
	<hgroup>
		<h1>{site.name}</h1>
		{#if site.tagline}<p>{site.tagline}</p>{/if}
		{#if site.location}<p><small>{site.location}</small></p>{/if}
	</hgroup>
	{#if latest}
		<artist-latest>
			{#if latest.cover}<img src={media(latest.cover)} alt={latest.coverAlt} width="600" height="600" />{/if}
			<div>
				<p><small>{ui.latestRelease}</small></p>
				<h2><a href={href(data, `music/${latest.slug}`)}>{latest.title}</a></h2>
				<p>{ui[latest.kind]} · {latest.date.slice(0, 4)}</p>
				{#if latest.embed}
					<PlayButton item={{ title: latest.title, href: href(data, `music/${latest.slug}`), embed: latest.embed }} label={ui.play} playing={ui.nowPlaying} />
				{/if}
			</div>
		</artist-latest>
	{/if}
</header>

{#if data.releases.length > 1}
	<section>
		<h2><a href={href(data, 'music')}>{ui.music}</a></h2>
		<artist-cards>
			{#each data.releases.slice(1) as release (release.slug)}<ReleaseCard {release} where={data} />{/each}
		</artist-cards>
		<p><a href={href(data, 'music')}>{ui.allMusic}</a></p>
	</section>
{/if}

{#if data.upcoming.length}
	<section>
		<h2><a href={href(data, 'dates')}>{ui.upcoming}</a></h2>
		<EventList events={data.upcoming} where={data} />
	</section>
{/if}

{#if data.videos.length}
	<section>
		<h2><a href={href(data, 'videos')}>{ui.videos}</a></h2>
		<artist-cards>
			{#each data.videos as video (video.slug)}<VideoCard {video} where={data} />{/each}
		</artist-cards>
	</section>
{/if}
