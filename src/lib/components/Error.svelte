<script>
	// +error.svelte: says what went wrong, with the layout's words when they're there (English otherwise).
	import { page } from '$app/state';
	import { messages } from '../i18n.js';
	import NotFound from './NotFound.svelte';

	const data = $derived(
		/** @type {import('../site.js').LayoutData} */ (page.data.ui ? page.data : { ui: messages('en'), locale: 'en', defaultLocale: 'en', artist: { name: '' } }),
	);
</script>

<svelte:head><title>{page.status}{data.artist.name ? ` · ${data.artist.name}` : ''}</title></svelte:head>
<NotFound {data} message={page.status === 404 ? undefined : page.error?.message} />
