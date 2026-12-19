<script>
	// The app's shell (savoir-faire: app-shell): finding a page, alone on top; the places at the bottom on phones,
	// as a rail on the left from 64rem; who you are, always in sight. Profiles (/@handle) have their own frame.
	import '@internet4000/artist/styles/tokens.css';
	import '../../app.css';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { cleanHandle } from '@internet4000/artist/atproto';
	import Icon from '#lib/Icon.svelte';
	import { account, remember } from '#lib/account.svelte.js';

	let { children } = $props();
	let find = $state('');
	onMount(remember);

	const places = $derived([
		{ href: '/', icon: /** @type {const} */ ('home'), label: 'Home' },
		{ href: '/feed/', icon: /** @type {const} */ ('feed'), label: 'Feed' },
		{ href: '/edit/', icon: /** @type {const} */ ('edit'), label: 'Your page' },
		{ href: '/me/', icon: /** @type {const} */ ('me'), label: account.handle ? `@${account.handle}` : 'Log in' },
	]);
	const here = (/** @type {string} */ href) => (href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href));

	function go(/** @type {SubmitEvent} */ event) {
		event.preventDefault();
		const handle = cleanHandle(find);
		if (handle) goto(`/@${handle}/`);
	}
</script>

<svelte:head><link rel="canonical" href={page.url.origin + page.url.pathname} /></svelte:head>

<artist-app>
	<header>
		<a href="/" data-name><strong>artist</strong><span>.internet4000</span></a>
		<form role="search" onsubmit={go}>
			<Icon name="search" />
			<input type="search" bind:value={find} aria-label="Find someone's page, by their handle" placeholder="Find a page" autocapitalize="none" spellcheck="false" enterkeyhint="go" />
		</form>
	</header>
	<main>{@render children()}</main>
	<nav aria-label="App">
		<ul>
			{#each places as p (p.href)}
				<li>
					<a href={p.href} aria-current={here(p.href) ? 'page' : undefined}><Icon name={p.icon} /><span>{p.label}</span></a>
				</li>
			{/each}
		</ul>
		<p><a href="https://github.com/internet4000/artist">Code</a> <a href="/llms.txt">For agents</a></p>
	</nav>
</artist-app>
