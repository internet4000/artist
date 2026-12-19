<script>
	// The feed: what the profiles the visitor follows published lately (works, media, dates), newest first, read
	// from each one's own account, in the browser. No server keeps a timeline.
	import { onMount } from 'svelte';
	import { NS, didDocument, serviceOf, listRecords, keyOf, blobPath } from '@internet4000/artist/atproto';
	import { login } from '#lib/oauth.js';
	import Icon from '#lib/Icon.svelte';
	import Login from '#lib/Login.svelte';

	/** @typedef {{ handle: string, name: string, type: string, key: string, title: string, date: string, picture: string, href: string }} Item */
	/** @type {'starting' | 'out' | 'in'} */
	let status = $state('starting');
	/** @type {Item[]} */
	let items = $state([]);
	/** @type {{ did: string, handle: string, name: string }[]} */
	let following = $state([]);
	let loading = $state(true);
	const when = (/** @type {string} */ date) => {
		if (!/^\d{4}(-\d{2}){0,2}$/.test(date)) return date;
		const [y, m, d] = date.split('-').map(Number);
		return new Date(Date.UTC(y, (m || 1) - 1, d || 1)).toLocaleDateString(undefined, { year: 'numeric', ...(m ? { month: 'short' } : {}), ...(d ? { day: 'numeric' } : {}), timeZone: 'UTC' });
	};

	/** Someone's latest works, media and dates, with the addresses of their pages. */
	async function latest(/** @type {string} */ did) {
		const { pds, handle } = serviceOf(await didDocument(did));
		const get = (/** @type {string} */ type) => listRecords(pds, did, `${NS}.${type}`).catch(() => []);
		const profile = await fetch(`${pds}/xrpc/com.atproto.repo.getRecord?repo=${did}&collection=${NS}.profile&rkey=self`).then((r) => (r.ok ? r.json() : null)).then((r) => r?.value ?? {}, () => ({}));
		const at = (/** @type {string} */ section) => profile.sections?.find((/** @type {any} */ s) => s.name === section)?.path || section;
		const prefix = `/@${handle}`;
		const [works, artworks, media, events] = await Promise.all([get('work'), get('artwork'), get('media'), get('event')]);
		/** @type {Item[]} */
		const mine = [
			...works.map((r) => ({ type: r.value.kind || 'work', key: keyOf(r.uri), title: r.value.title, date: r.value.date ?? '', picture: blobPath(prefix, r.value.cover), href: `${prefix}/${at('music')}/${keyOf(r.uri)}/` })),
			...artworks.map((r) => ({ type: r.value.kind || 'work', key: keyOf(r.uri), title: r.value.title, date: r.value.date ?? '', picture: blobPath(prefix, r.value.image), href: `${prefix}/${at('works')}/${keyOf(r.uri)}/` })),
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

<artist-page data-wide>
	{#if status === 'starting'}
		<p role="status" data-loading>…</p>
	{:else if status === 'out'}
		<Login title="Feed" intro="What the people you follow publish: their works, media and dates, newest first. Log in to see yours." />
	{:else}
		<header>
			<h1>Feed</h1>
			{#if following.length}
				<p>Following {#each following as f, i (f.did)}{i ? ', ' : ''}<a href={`/@${f.handle}/`}>{f.name}</a>{/each}</p>
			{/if}
		</header>
		{#if loading}
			<p role="status" data-loading>Reading their accounts…</p>
		{:else if !following.length}
			<artist-empty>
				<p>You don't follow anyone yet. Open someone's page and press Follow, at the top: what they publish shows here.</p>
				<a href="/@demo.test/" data-primary>See an example page</a>
			</artist-empty>
		{:else if !items.length}
			<artist-empty><p>Nothing published yet by the people you follow.</p></artist-empty>
		{:else}
			<ul data-feed>
				{#each items as item (`${item.handle}/${item.type}/${item.key}`)}
					<li>
						<a href={item.href}>
							{#if item.picture}<img src={item.picture} alt="" loading="lazy" width="320" height="320" />{:else}<span data-blank aria-hidden="true"><Icon name="image" /></span>{/if}
							<strong>{item.title}</strong>
							<small>{item.name} · {item.type}{item.date ? ` · ${when(item.date)}` : ''}</small>
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	{/if}
</artist-page>
