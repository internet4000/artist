<svelte:head>
	<title>artist.internet4000.com: your work, on a page of your own</title>
	<meta name="description" content="A website for people who make things: music, video, photography, handwork. Written in your own atproto account, shown here, on your domain, or in your site." />
</svelte:head>

<artist-home>
	<section data-hero>
		<div>
			<h1>Your work, on a page of your own.</h1>
			<p>Music, video, photography, handwork: your works, dates, projects and pages, in your languages, with a player that keeps playing from page to page. Written in your own account, so it stays yours.</p>
			<p data-actions>
				<a href="/edit/" data-primary>Make your page</a>
				<a href="/@demo.test/">See an example</a>
			</p>
		</div>
		<a href="/@demo.test/" data-example aria-label="An example page: Example Artist">
			<iframe src="/@demo.test/" title="An example page" loading="lazy" tabindex="-1" inert></iframe>
		</a>
	</section>

	<section data-steps aria-labelledby="how">
		<h2 id="how">How it works</h2>
		<ol>
			<li><h3>Log in</h3><p>With your Bluesky handle, or any atproto account. No new password.</p></li>
			<li><h3>Write it</h3><p>Your profile, works, media, dates, projects and pages. Your page shows beside the form as you type.</p></li>
			<li><h3>Share it</h3><p><code>artist.internet4000.com/@you</code>. People follow you from there, and see what you publish in their feed.</p></li>
		</ol>
	</section>

	<section data-ways aria-labelledby="ways">
		<h2 id="ways">Three ways to have it</h2>
		<ul>
			<li><h3>Here</h3><p>At <code>/@your.handle</code>, free.</p></li>
			<li><h3>On your domain</h3><p>The same page at your own address, as a service. <a href="https://github.com/internet4000/artist/issues/new?title=A%20domain%20for%20my%20page">Ask us</a>.</p></li>
			<li><h3>In your site</h3><p><code>npm i @internet4000/artist</code>: the same pages, built from your account into a site of your own.</p></li>
		</ul>
	</section>

	<section data-open aria-labelledby="open">
		<h2 id="open">Open</h2>
		<p>Your records follow published <a href="/lexicons/com.internet4000.artist.profile.json">types</a>: any app, website or agent can read them, and write them with your permission. Agents start at <a href="/llms.txt">/llms.txt</a>. Nothing about visitors is stored, and a page loads nothing from elsewhere before Play.</p>
	</section>
</artist-home>
