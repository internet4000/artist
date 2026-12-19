<script>
	// You: the account in use (its handle, your page, its address to share) and logging out; or logging in.
	import Icon from '#lib/Icon.svelte';
	import Login from '#lib/Login.svelte';
	import { account, logOut } from '#lib/account.svelte.js';

	let copied = $state(false);
	let leaving = $state(false);
	const address = $derived(`${location.origin}/@${account.handle}/`);

	async function copy() {
		await navigator.clipboard.writeText(address);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}
</script>

<svelte:head><title>{account.handle ? `@${account.handle}` : 'Log in'} · artist.internet4000.com</title><meta name="description" content="Your account on artist.internet4000.com: your page, its address, logging in and out." /></svelte:head>

<artist-page>
	{#if account.did}
		<artist-me>
			<span data-avatar aria-hidden="true">{(account.handle || '?').charAt(0).toUpperCase()}</span>
			<h1>@{account.handle}</h1>
			<p><code>{account.did}</code></p>
		</artist-me>
		<ul data-rows>
			<li><a href={`/@${account.handle}/`}><Icon name="eye" /><span>Your page</span><Icon name="next" /></a></li>
			<li><a href="/edit/"><Icon name="edit" /><span>Edit it</span><Icon name="next" /></a></li>
			<li><button type="button" onclick={copy}><Icon name="link" /><span>{copied ? 'Copied' : 'Copy its address'}</span><small>{address}</small></button></li>
			<li><button type="button" data-danger disabled={leaving} onclick={() => ((leaving = true), logOut())}><Icon name="out" /><span>{leaving ? 'Logging out…' : 'Log out'}</span></button></li>
		</ul>
	{:else}
		<Login />
	{/if}
</artist-page>
