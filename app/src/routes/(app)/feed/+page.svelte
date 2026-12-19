<script>
	// The feed: what the profiles the visitor follows published lately (works, media, dates), newest first, read
	// from each one's own account, in the browser. No server keeps a timeline.
	import { onMount } from 'svelte';
	import { NS, didDocument, serviceOf, listRecords, keyOf, blobPath } from '@internet4000/artist/atproto';
	import { login } from '#lib/oauth.js';

	/** @typedef {{ handle: string, name: string, type: string, key: string, title: string, date: string, picture: string, href: string }} Item */
	/** @type {'starting' | 'out' | 'in'} */
	let status = $state('starting');
	/** @type {Item[]} */
	let items = $state([]);
	/** @type {{ did: string, handle: string, name: string }[]} */
	let following = $state([]);
	let loading = $state(true);

	/** Someone's latest works, media and dates, with the addresses of their pages. */
	async function latest(/** @type {string} */ did) {
		const { pds, handle } = serviceOf(await didDocument(did));
		const get = (/** @type {string} */ type) => listRecords(pds, did, `${NS}.${type}`).catch(() => []);
		const profile = await fetch(`${pds}/xrpc/com.atproto.repo.getRecord?repo=${did}&collection=${NS}.profile&rkey=self`).then((r) => (r.ok ? r.json() : null)).then((r) => r?.value ?? {}, () => ({}));
		const at = (/** @type {string} */ section) => profile.sections?.find((/** @type {any} */ s) => s.name === section)?.path || section;
		const prefix = `/@${handle}`;
		const [works, media, events] = await Promise.all([get('work'), get('media'), get('event')]);
		/** @type {Item[]} */
		const mine = [
			...works.map((r) => ({ type: r.value.kind || 'work', key: keyOf(r.uri), title: r.value.title, date: r.value.date ?? '', picture: blobPath(prefix, r.value.cover), href: `${prefix}/${at('music')}/${keyOf(r.uri)}/` })),
			...media.map((r) => ({ type: 'media', key: keyOf(r.uri), title: r.value.title, date: r.value.date ?? '', picture: blobPath(prefix, r.value.file), href: `${prefix}/${at('music')}/` })),
			...events.map((r) => ({ type: 'date', key: keyOf(r.uri), title: [r.value.title, r.value.city].filter(Boolean).join(', '), date: r.value.date ?? '', picture: '', href: `${prefix}/${at('dates')}/` })),
		].map((i) => ({ ...i, handle, name: profile.name || handle }));
		return { handle, name: profile.name || handle, items: mine };
	}

	onMount(async () => {
		const session = await login().catch(() => null);
		const agent = session?.agent;
		if (!agent || !session) return (status = 'out');
		status = 'in';
		const { data } = await agent.com.atproto.repo.listRecords({ repo: session.did, collection: `${NS}.follow`, limit: 100 });
		const dids = [...new Set(data.records.map((r) => /** @type {any} */ (r.value).subject).filter((d) => typeof d === 'string'))];
		const results = await Promise.allSettled(dids.map(latest));
		following = results.flatMap((r, i) => (r.status === 'fulfilled' ? [{ did: dids[i], handle: r.value.handle, name: r.value.name }] : []));
		items = results
			.flatMap((r) => (r.status === 'fulfilled' ? r.value.items : []))
			.sort((a, b) => b.date.localeCompare(a.date))
			.slice(0, 100);
		loading = false;
	});
</script>

<svelte:head><title>Feed · artist.internet4000.com</title><meta name="description" content="What the people you follow on artist.internet4000.com published lately." /></svelte:head>

<h1>Feed</h1>
{#if status === 'starting'}
	<p>…</p>
{:else if status === 'out'}
	<p>Log in to see what the people you follow publish. <a href="/edit/">Log in</a></p>
{:else}
	{#if following.length}
		<p data-hint>Following {following.length}: {#each following as f, i (f.did)}{i ? ', ' : ''}<a href={`/@${f.handle}/`}>{f.name}</a>{/each}</p>
	{/if}
	{#if loading}
		<p>Reading their accounts…</p>
	{:else if !items.length}
		<p>Nothing yet. Follow someone from their page (the Follow button, at the top).</p>
	{:else}
		<ul data-feed>
			{#each items as item (`${item.handle}/${item.type}/${item.key}`)}
				<li>
					<a href={item.href}>
						{#if item.picture}<img src={item.picture} alt="" loading="lazy" width="96" height="96" />{:else}<span data-blank aria-hidden="true"></span>{/if}
						<span><strong>{item.title}</strong><small>{item.name} · {item.type}{item.date ? ` · ${item.date}` : ''}</small></span>
					</a>
				</li>
			{/each}
		</ul>
	{/if}
{/if}
