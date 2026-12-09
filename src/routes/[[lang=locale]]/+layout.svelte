<script>
	import { Layout } from '@hwww/artist';
	import theme from '../../theme.js';

	let { data, children } = $props();
</script>

<Layout {data} {theme}>{@render children()}</Layout>
