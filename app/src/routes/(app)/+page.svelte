<script>
	import { goto } from '$app/navigation';
	import { cleanHandle } from '@internet4000/artist/atproto';

	let handle = $state('');
	const see = (/** @type {SubmitEvent} */ e) => {
		e.preventDefault();
		if (handle.trim()) goto(`/@${cleanHandle(handle)}/`);
	};
</script>

<svelte:head>
	<title>artist.internet4000.com: your website, from your own account</title>
	<meta name="description" content="A website for people who make things: music, video, photography, handwork. Written in your own atproto account, shown here, on your domain, or in your site." />
</svelte:head>

<section class="hero">
	<h1>Your website, from your own account.</h1>
	<p>For people who make things: music, video, photography, handwork. Your works, media, dates, projects and pages, in several languages, with a player that keeps playing from page to page.</p>
	<p>Everything is written in your atproto account (the one your Bluesky handle is), so it stays yours: public, readable by any app or website, and shown here at <code>/@your.handle</code>.</p>
	<p class="actions"><a class="button" href="/edit/">Make your page</a></p>
</section>

<form class="see" onsubmit={see}>
	<label for="see">See someone's page</label>
	<input id="see" bind:value={handle} placeholder="their.handle" />
	<button type="submit">Go</button>
</form>

<section class="three">
	<div>
		<h2>Here</h2>
		<p><code>artist.internet4000.com/@you</code>, free. Follow others; see what they publish in your feed.</p>
	</div>
	<div>
		<h2>On your domain</h2>
		<p>The same page at your own address, as a service. <a href="https://github.com/internet4000/artist/issues/new?title=A%20domain%20for%20my%20page">Ask us</a>.</p>
	</div>
	<div>
		<h2>In your site</h2>
		<p><code>npm i @internet4000/artist</code>: the same pages and components, built from your records or your files.</p>
	</div>
</section>

<section>
	<h2>Open</h2>
	<p>Your records follow published types (<a href="/lexicons/com.internet4000.artist.profile.json">lexicons</a>): any client, website or agent can read them, and write them with your permission. Agents start at <a href="/llms.txt">/llms.txt</a>. Nothing about visitors is stored; profiles load nothing from other sites before you press Play.</p>
</section>
