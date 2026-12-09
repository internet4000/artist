<script>
	import { Layout } from '@hwww/artist';

	let { data, children } = $props();
</script>

<Layout {data}>{@render children()}</Layout>
