<script>
	import { Layout } from '@internet4000/artist';
	import theme from '../../theme.js';

	let { data, children } = $props();
</script>

<Layout {data} {theme}>{@render children()}</Layout>
