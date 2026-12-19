<script>
	// Music: the records in groups of one kind (albums, tracks, mixes…), newest group first, then the media; as a grid
	// of covers, a list or a slideshow. It opens as a grid when at least half of them have a cover. The view is in the address (?view=grid), and remembered,
	// unless the site's config sets one (musicView).
	import { page } from '$app/state';
	import Media from './Media.svelte';
	import PageHead from './PageHead.svelte';
	import PlayButton from './PlayButton.svelte';
	import ReleaseRow from './ReleaseRow.svelte';
	import Slides from './Slides.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'music' }> }} */
	let { data } = $props();
	const plural = /** @type {const} */ ({ album: 'albums', ep: 'eps', single: 'singles', track: 'tracks', live: 'lives', mix: 'mixes' });

	const views = /** @type {const} */ ({ list: 'viewList', grid: 'viewGrid', slides: 'viewSlides' });
	const KEY = 'artist:music-view';
	const all = $derived(data.groups.flatMap((g) => g.items));
	const first = $derived(/** @type {keyof typeof views} */ (all.filter((r) => r.cover).length * 2 >= all.length ? 'grid' : 'list'));
	/** The artist's profiles that play as a whole (Spotify, SoundCloud), from Settings › Artist › Links. */
	const profiles = $derived(data.artist.links.filter((l) => l.embed));
	/** @type {keyof typeof views | null} */
	let chosen = $state(null);
	/** @type {HTMLElement[]} */
	const lists = $state([]);
	const view = $derived(data.musicView ?? chosen ?? first);
	const known = (/** @type {string | null} */ v) => (v && Object.hasOwn(views, v) ? /** @type {keyof typeof views} */ (v) : null);
	// In an effect: the page is prerendered without a query. Storage may be blocked.
	$effect(() => {
		if (data.musicView) return;
		const asked = known(page.url.searchParams.get('view'));
		let kept = null;
		try {
			if (asked) localStorage.setItem(KEY, asked);
			else kept = known(localStorage.getItem(KEY));
		} catch {}
		chosen = asked ?? kept;
	});
</script>

<PageHead section title={data.groups.length ? data.ui.music : data.ui.media} intro={data.text.intro}>
	{#snippet after()}
		{#if !data.musicView && data.groups.length}<nav aria-label={data.ui.view} data-views data-sveltekit-replacestate data-sveltekit-noscroll data-sveltekit-keepfocus>
			{#each Object.entries(views) as [id, word] (id)}
				<a href="?view={id}" aria-current={view === id ? 'true' : undefined}>{data.ui[word]}</a>
			{/each}
		</nav>{/if}
	{/snippet}
</PageHead>
{#each data.groups as group, g (group.kind)}
	<section>
		<h2>{data.ui[plural[group.kind]]}</h2>
		<ol data-releases data-view={view} bind:this={lists[g]}>
			{#each group.items as release, i (release.slug)}<ReleaseRow {release} where={data} heading {view} eager={g === 0 && i < (view === 'slides' ? 1 : 4)} />{/each}
		</ol>
		{#if view === 'slides'}<Slides list={lists[g]} ui={data.ui} />{/if}
	</section>
{/each}
{#if data.media.length}
	{#if data.groups.length}
		<section>
			<h2>{data.ui.media}</h2>
			<Media media={data.media} ui={data.ui} level={3} />
		</section>
	{:else}
		<Media media={data.media} ui={data.ui} />
	{/if}
{/if}
{#if profiles.length}
	<section>
		<h2>{data.ui.listenOn}</h2>
		<artist-actions>
			{#each profiles as l (l.url)}
				{#if l.embed}<PlayButton label={l.name} title={data.ui.playerPrivacy.replace('{name}', l.name)} item={{ slug: l.provider, title: l.name, href: l.url, embed: l.embed }} ui={data.ui} />{/if}
			{/each}
		</artist-actions>
	</section>
{/if}
