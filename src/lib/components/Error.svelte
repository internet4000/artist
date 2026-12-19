<script>
	// +error.svelte: says what went wrong, with the layout's words when they're there (English otherwise).
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { messages } from '../i18n.js';
	import NotFound from './NotFound.svelte';
	import Page from './Page.svelte';
	import { live, pageAt } from '../live.svelte.js';

	const data = $derived(
		/** @type {import('../site.js').LayoutData} */ (page.data.ui ? page.data : { ui: messages('en'), locale: 'en', defaultLocale: 'en', artist: { name: '' } }),
	);

	const added = $derived(page.status === 404 && live.site !== null && pageAt(live.site, page.url.pathname) !== null);

	// Just after the site was published, a browser may mix its new code with page data it kept from before:
	// every link then fails. The page itself, loaded again, is whole. Only after a click, so it can't loop.
	onMount(() => {
		const arrived = performance.getEntriesByType('navigation')[0]?.name;
		if (page.status >= 500 && arrived && new URL(arrived).pathname !== location.pathname) location.reload();
	});
</script>

<svelte:head>{#if !added}<title>{page.status}{data.artist.name ? ` · ${data.artist.name}` : ''}</title>{/if}</svelte:head>
<!-- A page added to the site's account since the build: the account has it (live.svelte.js). -->
{#if added}
	<Page data={/** @type {any} */ (page.data)} />
{:else}
	<NotFound {data} message={page.status === 404 ? undefined : page.error?.message} />
{/if}
