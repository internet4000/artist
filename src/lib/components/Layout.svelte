<script>
	// The frame of every page: the name, the menu, the languages, the player, the footer.
	import { page } from '$app/state';
	import '../styles/tokens.css';
	import '../styles/base.css';
	import { href } from '../links.js';
	import Player from './Player.svelte';
	import Links from './Links.svelte';
	import Theme from './Theme.svelte';

	/** @type {{ data: import('../site.js').LayoutData, children: import('svelte').Snippet }} */
	let { data, children } = $props();
	const path = $derived(page.params.path ?? '');
	const current = (/** @type {string} */ item) => path === item || path.startsWith(`${item}/`);
</script>

<Theme theme={data.site.theme} />

<a href="#content" data-skip>{data.ui.skipToContent}</a>
<header>
	<a href={href(data)} aria-current={path === '' ? 'page' : undefined} data-name>{data.site.name}</a>
	<nav aria-label={data.ui.menu}>
		<ul>
			{#each data.nav as item (item.path)}
				<li><a href={href(data, item.path)} aria-current={current(item.path) ? 'page' : undefined}>{item.label}</a></li>
			{/each}
		</ul>
	</nav>
	{#if data.locales.length > 1}
		<nav aria-label={data.ui.language}>
			<ul>
				{#each data.locales as { code, name } (code)}
					<li>
						<a href={href(data, path, code)} hreflang={code} lang={code} aria-current={code === data.locale ? 'true' : undefined} title={name}>{code}</a>
					</li>
				{/each}
			</ul>
		</nav>
	{/if}
</header>

<main id="content" tabindex="-1">
	{@render children()}
</main>

<footer>
	{#if data.site.links.length}<Links links={data.site.links} />{/if}
	<p>
		{#if data.site.email}<a href="mailto:{data.site.email}">{data.site.email}</a> · {/if}© {new Date().getFullYear()} {data.site.name}
	</p>
</footer>

<Player ui={data.ui} />
