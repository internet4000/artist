<script>
	// A release: back to the music, its kind, title and date; play and where else to listen; the cover;
	// the tracks (with their own links when they have some); its story and label.
	import { href, media, longDate } from '../links.js';
	import PlayButton from './PlayButton.svelte';
	import Icon from './Icon.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'release' }> }} */
	let { data } = $props();
	const { release, ui } = $derived(data);
	const here = $derived(href(data, `${data.paths.music}/${release.slug}`));
	const playsFrom = $derived(release.links.find((l) => l.embed)?.name ?? '');
</script>

<header>
	<a href={href(data, data.paths.music)} data-back><span aria-hidden="true">←</span><span>{ui.music}</span></a>
	<p>{ui[release.kind]}</p>
	<h1>{release.title}</h1>
	<time datetime={release.date}>{longDate(release.date, data.dates)}</time>
</header>

<artist-actions aria-label={ui.listenOn}>
	{#if release.embed}<PlayButton item={{ slug: release.slug, title: release.title, kind: release.kind, href: here, cover: release.cover, embed: release.embed }} {ui} />{/if}
	{#each release.links as l (l.url)}
		<a href={l.url} rel="noopener"><span>{ui.listenOn}</span> <Icon provider={l.provider} /><strong>{l.name}</strong> <span aria-hidden="true">↗</span></a>
	{/each}
</artist-actions>
{#if release.embed}<p><small>{ui.playerPrivacy.replace('{name}', playsFrom)}</small></p>{/if}

<artist-release>
	{#if release.cover}<img src={media(release.cover)} alt={release.coverAlt} width="600" height="600" decoding="async" />{/if}
	<div>
		{#if release.tracks.length}
			<section>
				<h2>{ui.tracklist}</h2>
				<ol data-tracklist>
					{#each release.tracks as track, i (i)}
						<li>
							<span>{track.title}</span>
							{#if track.duration}<small>{track.duration}</small>{/if}
							{#if track.links.length}
								<p aria-label={ui.listenOn}>
									{#each track.links as l (l.url)}<a href={l.url} rel="noopener"><Icon provider={l.provider} />{l.name}</a>{/each}
								</p>
							{/if}
						</li>
					{/each}
				</ol>
			</section>
		{/if}
		{#if release.about}<section data-prose>{@html release.about}</section>{/if}
		{#if release.label}<p><small>{ui.label}: {release.label}</small></p>{/if}
	</div>
</artist-release>
