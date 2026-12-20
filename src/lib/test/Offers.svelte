<script>
	// A site's own view of its offers, for the tests.
	/** @type {{ data: any }} */
	let { data } = $props();
</script>

<ol>{#each data.offers as offer (offer.slug)}<li>{offer.title}</li>{/each}</ol>
