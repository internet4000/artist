<script>
	// The app's own pages (home, editor, feed): plain, in the package's tokens.
	import '@internet4000/artist/styles/tokens.css';
	import '../../app.css';

	let { children } = $props();
</script>

<div class="app">
	<header class="bar">
		<a href="/" class="name">artist<span>.internet4000.com</span></a>
		<nav aria-label="App"><a href="/feed/">Feed</a><a href="/edit/">Your page</a></nav>
	</header>
	<main>{@render children()}</main>
	<footer class="bar">
		<a href="https://github.com/internet4000/artist">Code</a>
		<a href="https://www.npmjs.com/package/@internet4000/artist">npm</a>
		<a href="/llms.txt">For agents</a>
	</footer>
</div>
