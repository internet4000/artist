<script>
	// The frame of every page: the name and the menu on top, the page in between, then the player bar and
	// the footer (languages, profiles). A site's theme (src/theme.js) can add a background behind the frame
	// and its own icons, or bring its own frame (`Frame`: a sidebar, a logo, a menu of its own) around the page.
	import { page } from '$app/state';
	import { setContext } from 'svelte';
	import '../styles/tokens.css';
	import '../styles/base.css';
	import '../styles/motion.css';
	import { href } from '../links.js';
	import Player from './Player.svelte';
	import Icon from './Icon.svelte';
	import Theme from './Theme.svelte';
	import { follow, live } from '../live.svelte.js';

	/** @type {{ data: import('../site.js').LayoutData, theme?: import('../theme.js').Theme, path?: string, children: import('svelte').Snippet }} */
	let { data, theme = {}, path: given, children } = $props();
	setContext('artist:icons', () => theme.icons ?? {});
	setContext('artist:views', () => theme.views ?? {});
	setContext('artist:sizes', () => theme.sizes ?? {});

	// A site linked to an atproto account: its visitors' browsers read the account again, and show what changed since the build.
	$effect(() => follow(data.live));
	/** @type {import('../site.js').LayoutData} */
	const shown = $derived(live.site ? { ...data, ...live.site.layout(data.locale) } : data);

	const path = $derived(given ?? /** @type {string} */ (page.data.path ?? ''));
	const current = (/** @type {string} */ item) => (item === '' ? path === '' : path === item || path.startsWith(`${item}/`));
	const Background = $derived(theme.Background);
	const Frame = $derived(theme.Frame);
	const { artist, ui } = $derived(shown);
	// The page's language, also after moving to another one without reloading (the server wrote the first).
	$effect(() => {
		document.documentElement.lang = data.locale;
	});

	// The pane scrolls, not the window, so the browser doesn't do this: a page opens at its top, and
	// the Back button returns to where it was.
	/** @type {HTMLElement | undefined} */
	let pane = $state();
	/** @type {Map<string, number>} */
	const left = new Map();
	let back = false;
	$effect(() => {
		// Read first, whatever `back` is: the effect runs when it changes.
		const before = left.get(path) ?? 0;
		const top = back ? before : 0;
		back = false;
		if (pane) pane.scrollTop = top;
	});
</script>

<svelte:window onpopstate={() => (back = true)} onclickcapture={() => (back = false)} />

<Theme theme={artist.theme} />
<!-- Visitor numbers, only when the site turns them on (analytics in artist.config.js). -->
<svelte:head>{#if shown.analytics}{@html shown.analytics}{/if}</svelte:head>

{#if Frame}
	<!-- The site's own frame: the same data, the page's path, whether a menu entry is the current page, and the page. -->
	<Frame data={shown} {path} {current} page={children} />
{:else}
<a href="#content" data-skip>{ui.skipToContent}</a>
{#if Background}<Background />{/if}

<artist-frame>
	<header>
		<a href={href(shown)} data-wordmark>{artist.name}</a>
		<nav aria-label={ui.menu}>
			{#each shown.nav as item (item.path)}
				<a href={href(shown, item.path)} aria-current={current(item.path) ? 'page' : undefined}>{item.label}</a>
			{/each}
		</nav>
	</header>

	<!-- Focusable: the pane scrolls, and a keyboard must be able to scroll it even without links (axe: scrollable-region-focusable). -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<main id="content" tabindex="0" bind:this={pane} onscroll={() => pane && left.set(path, pane.scrollTop)}>
		<!-- Each page is made anew, also from one release to another, so its entrance plays (motion.css). -->
		{#key path}{@render children()}{/key}
	</main>

	<Player {ui} queue={shown.queue} name={artist.name} />

	<footer>
		{#if shown.locales.length > 1}
			<nav aria-label={ui.language}>
				{#each shown.locales as { code, name } (code)}
					<a href={href(shown, path, code)} hreflang={code} lang={code} aria-label={name} aria-current={code === shown.locale ? 'page' : undefined}>{code.toUpperCase()}</a>
				{/each}
			</nav>
		{/if}
		{#if artist.links.length}
			<nav aria-label={ui.follow}>
				{#each artist.links as l (l.url)}
					<a href={l.url} rel="me noopener" aria-label={l.name} title={l.name}><Icon provider={l.provider} /></a>
				{/each}
			</nav>
		{/if}
		{#if shown.legal.length}
			<ul data-legal>
				{#each shown.legal as item (item.path)}<li><a href={href(shown, item.path)} aria-current={current(item.path) ? 'page' : undefined}>{item.label}</a></li>{/each}
			</ul>
		{/if}
		<p>© {new Date().getUTCFullYear()} {artist.name}</p>
	</footer>

	{#each ['header', 'main', 'player', 'footer'] as of (of)}<artist-line data-of={of} aria-hidden="true"></artist-line>{/each}
</artist-frame>
{/if}
