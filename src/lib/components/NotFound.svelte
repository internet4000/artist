<script>
	// The page for an address that doesn't exist (404.html), and for errors while browsing.
	import { href } from '../links.js';

	/** @type {{ data: import('../site.js').LayoutData, message?: string }} */
	let { data, message } = $props();
</script>

<article>
	<h1>{message ?? data.ui.notFound}</h1>
	<p><a href={href(data)}>{data.ui.backHome}</a></p>
</article>
