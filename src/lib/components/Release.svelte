<script>
	// A release: its cover, play, where else to listen, its tracks and its story.
	import { href, media, longDate } from '../links.js';
	import PlayButton from './PlayButton.svelte';
	import Links from './Links.svelte';
	import ReleaseCard from './ReleaseCard.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'release' }> }} */
	let { data } = $props();
	const { release, ui } = $derived(data);
	const here = $derived(href(data, `music/${release.slug}`));
	const privacy = $derived(release.links.find((l) => l.embed)?.name ?? '');
</script>

<artist-release>
	{#if release.cover}<img src={media(release.cover)} alt={release.coverAlt} width="600" height="600" />{/if}
	<header>
		<p><a href={href(data, 'music')}>{ui.music}</a></p>
		<h1>{release.title}</h1>
		<p>{ui[release.kind]} · <time datetime={release.date}>{ui.released.replace('{date}', longDate(release.date, data.locale))}</time></p>
		{#if release.embed}
			<PlayButton item={{ title: release.title, href: here, embed: release.embed }} label={ui.play} playing={ui.nowPlaying} />
			<p><small>{ui.playerPrivacy.replace('{name}', privacy)}</small></p>
		{/if}
		{#if release.links.length}<Links links={release.links} label={ui.listenOn} />{/if}
	</header>
	{#if release.tracks.length > 1}
		<section>
			<h2>{ui.tracks}</h2>
			<ol>
				{#each release.tracks as track, i (i)}
					<li><span>{track.title}</span>{#if track.duration}<small>{track.duration}</small>{/if}</li>
				{/each}
			</ol>
		</section>
	{/if}
	{#if release.about}<section>{@html release.about}</section>{/if}
</artist-release>

{#if data.others.length}
	<section>
		<h2><a href={href(data, 'music')}>{ui.allMusic}</a></h2>
		<artist-cards>
			{#each data.others as other (other.slug)}<ReleaseCard release={other} where={data} />{/each}
		</artist-cards>
	</section>
{/if}
