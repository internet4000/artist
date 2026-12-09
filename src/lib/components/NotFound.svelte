<script>
	// The page for an address that doesn't exist (404.html), and for errors while browsing.
	import { href } from '../links.js';
	import PageHead from './PageHead.svelte';

	/** @type {{ data: import('../site.js').LayoutData, message?: string }} */
	let { data, message } = $props();
</script>

<PageHead title={message ?? data.ui.notFound} />
<p><a href={href(data)}>{data.ui.backHome}</a></p>
