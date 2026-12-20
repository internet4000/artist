<script>
	// Music: the records in groups of one kind (albums, tracks, mixes…), newest group first, then the media; as a grid
	// of covers, a list or a slideshow. It opens as a grid when at least half of them have a cover. The view is in the address (?view=grid), and remembered,
	// unless the site's config sets one (musicView). An artist in several bands can narrow it to one band, or to their own
	// records (?by=band, ?by=- ): the page is built whole, the browser narrows it.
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
	/** The band asked for (?by=slug), '-' for the artist's own records, or none. */
	let by = $state(/** @type {string | null} */ (null));
	const bands = $derived(data.bands ?? []);
	const theirs = (/** @type {{ projects: string[] }} */ x) => (by === '-' ? x.projects.length === 0 : !by || x.projects.includes(by));
	const shown = $derived(by ? data.groups.map((g) => ({ ...g, items: g.items.filter(theirs) })).filter((g) => g.items.length) : data.groups);
	const shownMedia = $derived(by ? data.media.filter(theirs) : data.media);
	const all = $derived(shown.flatMap((g) => g.items));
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
		const asked = page.url.searchParams.get('by');
		by = asked === '-' || bands.some((b) => b.slug === asked) ? asked : null;
	});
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
		{#if bands.length}<nav aria-label={data.ui.projects} data-bands data-sveltekit-replacestate data-sveltekit-noscroll data-sveltekit-keepfocus>
			<a href={page.url.pathname} aria-current={by ? undefined : 'true'}>{data.ui.all}</a>
			{#each bands as band (band.slug)}<a href="?by={band.slug}" aria-current={by === band.slug ? 'true' : undefined}>{band.title}</a>{/each}
			{#if data.groups.some((g) => g.items.some((r) => r.projects.length === 0))}<a href="?by=-" aria-current={by === '-' ? 'true' : undefined}>{data.artist.name}</a>{/if}
		</nav>{/if}
	{/snippet}
</PageHead>
{#each shown as group, g (group.kind)}
	<section>
		<h2>{data.ui[plural[group.kind]]}</h2>
		<ol data-releases data-view={view} bind:this={lists[g]}>
			{#each group.items as release, i (release.slug)}<ReleaseRow {release} where={data} heading {view} eager={g === 0 && i < (view === 'slides' ? 1 : 4)} />{/each}
		</ol>
		{#if view === 'slides'}<Slides list={lists[g]} ui={data.ui} />{/if}
	</section>
{/each}
{#if shownMedia.length}
	{#if data.groups.length}
		<section>
			<h2>{data.ui.media}</h2>
			<Media media={shownMedia} ui={data.ui} level={3} />
		</section>
	{:else}
		<Media media={shownMedia} ui={data.ui} />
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
