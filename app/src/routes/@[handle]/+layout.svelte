<script>
	import { Layout } from '@internet4000/artist';
	import Follow from '#lib/Follow.svelte';

	let { data, children } = $props();
</script>

<Layout {data}>{@render children()}</Layout>
<Follow did={data.did} handle={data.handle} />
