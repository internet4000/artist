<script>
	// The editor: log in with an atproto account, then write its profile, works, media, dates, projects, people and
	// pages, as records in that account. Each form is drawn from the record type's lexicon. What is open is in the
	// address (?kind=work&key=x, ?kind=work&new), so a reload or Back keeps the place. Beside the form, the page as
	// visitors will see it, before saving (/preview/).
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { NS } from '@internet4000/artist/atproto';
	import { lexToJson } from '@atproto/lexicon';
	import { login } from '#lib/oauth.js';
	import { known } from '#lib/account.svelte.js';
	import Icon from '#lib/Icon.svelte';
	import Login from '#lib/Login.svelte';
	import Field from '#lib/editor/Field.svelte';
	import { clean, fieldsOf, lexiconOf, problem, slug } from '#lib/editor/schema.js';

	const KINDS = /** @type {const} */ ([
		['profile', 'Profile', ''],
		['work', 'Records', 'record'],
		['artwork', 'Works', 'work'],
		['media', 'Media', 'media'],
		['event', 'Dates', 'date'],
		['project', 'Projects', 'project'],
		['person', 'People', 'person'],
		['page', 'Pages', 'page'],
	]);
	/** @typedef {typeof KINDS[number][0]} Kind */

	/** @type {'starting' | 'out' | 'in'} */
	let status = $state('starting');
	/** @type {import('@atproto/api').Agent | null} */
	let agent = null;
	let did = $state('');
	let handle = $state('');
	/** @type {Record<string, { key: string, value: any }[]>} */
	let lists = $state({});
	let loaded = $state(false);
	/** What is being edited: its key ('' for a new one), its fields, and how they were when opened. */
	let editing = $state(/** @type {{ key: string, isNew: boolean, value: any, was: string } | null} */ (null));
	let message = $state('');
	let saving = $state(false);
	/** Pictures chosen on this computer, by their address in the account: shown before saving. */
	/** @type {Record<string, string>} */
	const pictures = $state({});
	/** On a phone, the preview opens over the editor. */
	let previewing = $state(false);
	/** Trying it without an account (?try): the demo page, nothing saved. */
	let trying = $state(false);

	// ---- Where we are: in the address.
	const kind = $derived(/** @type {Kind} */ (KINDS.find(([k]) => k === page.url.searchParams.get('kind'))?.[0] ?? 'profile'));
	const key = $derived(page.url.searchParams.get('key') ?? '');
	const isNew = $derived(page.url.searchParams.has('new'));
	const singular = $derived(KINDS.find(([k]) => k === kind)?.[2] ?? '');
	const to = (/** @type {Record<string, string>} */ params) => goto(`/edit/?${new URLSearchParams(params)}`, { reset: false });

	const collection = (/** @type {Kind} */ k) => `${NS}.${k}`;
	const picture = (/** @type {any} */ blob) => {
		const cid = blob?.ref?.toString?.() ?? blob?.ref?.$link;
		return cid ? (pictures[cid] ?? `/@${handle}/blob/${cid}`) : '';
	};
	const titleOf = (/** @type {any} */ v) => v?.title || v?.name || v?.date || '';
	/** A record's line under its title, and its picture, in the lists. */
	const detailOf = (/** @type {Kind} */ k, /** @type {any} */ v) =>
		({ work: [v.kind, v.date], artwork: [v.kind, v.technique, v.date], media: [v.date], event: [v.date, v.city], project: [v.kind], person: [v.instrument], page: [v.place] })[k === 'profile' ? 'page' : k]?.filter(Boolean).join(' · ') ?? '';
	const coverOf = (/** @type {any} */ v) => picture(v.cover ?? v.image ?? v.file);
	const sorted = (/** @type {{ key: string, value: any }[]} */ list) =>
		[...list].sort((a, b) => String(b.value.date ?? '').localeCompare(String(a.value.date ?? '')) || titleOf(a.value).localeCompare(titleOf(b.value)));

	async function load(/** @type {Kind} */ k) {
		if (!agent) return;
		/** @type {{ key: string, value: any }[]} */
		const all = [];
		let cursor;
		do {
			const { data } = await agent.com.atproto.repo.listRecords({ repo: did, collection: collection(k), limit: 100, cursor });
			all.push(...data.records.map((r) => ({ key: /** @type {string} */ (r.uri.split('/').pop()), value: r.value })));
			cursor = data.records.length === 100 ? data.cursor : undefined;
		} while (cursor);
		lists[k] = all;
	}

	// Open what the address names, once the records are there (and again when it changes).
	let opened = '';
	$effect(() => {
		if (!loaded) return;
		const target = `${kind}/${key}/${isNew}`;
		if (target === opened) return;
		opened = target;
		message = '';
		const open = (/** @type {string} */ k, /** @type {boolean} */ fresh, /** @type {any} */ value) => {
			const copy = structuredClone($state.snapshot(value));
			editing = { key: k, isNew: fresh, value: copy, was: JSON.stringify(copy) };
		};
		if (kind === 'profile') {
			const self = lists.profile?.find((r) => r.key === 'self');
			return open('self', !self, self?.value ?? { name: handle });
		}
		if (isNew) return open('', true, {});
		const found = key && lists[kind]?.find((r) => r.key === key);
		if (found) return open(key, false, found.value);
		editing = null;
	});

	/** The demo page's records, to try the editor with: nothing is saved. */
	async function tryIt() {
		trying = true;
		did = 'did:web:demo.test';
		handle = 'demo.test';
		const account = await (await fetch('/@demo.test/records.json')).json();
		lists.profile = account.profile ? [{ key: 'self', value: account.profile }] : [];
		for (const [k] of KINDS.slice(1)) lists[k] = (account.records[k] ?? []).map((/** @type {any} */ r) => ({ key: r.uri.split('/').pop(), value: r.value }));
		status = 'in';
		loaded = true;
	}

	onMount(async () => {
		if (page.url.searchParams.has('try')) return tryIt();
		try {
			const session = await login();
			agent = session.agent;
			if (!agent) return (status = 'out');
			did = session.did;
			const { data } = await agent.com.atproto.repo.describeRepo({ repo: did });
			handle = data.handle;
			known(did, handle);
			status = 'in';
			// Came to follow someone: done, then back to their page.
			const state = new URLSearchParams(session.state ?? location.search);
			const follow = state.get('follow');
			if (follow && follow !== did) {
				const { data: mine } = await agent.com.atproto.repo.listRecords({ repo: did, collection: `${NS}.follow`, limit: 100 });
				if (!mine.records.some((r) => /** @type {any} */ (r.value).subject === follow))
					await agent.com.atproto.repo.createRecord({ repo: did, collection: `${NS}.follow`, record: { $type: `${NS}.follow`, subject: follow, createdAt: new Date().toISOString() } });
				const back = state.get('back');
				if (back?.startsWith('/@')) return (location.href = back);
			}
			// Everything, so that the lists show their counts and the preview the whole page.
			await Promise.all(KINDS.map(([k]) => load(k)));
			loaded = true;
		} catch (e) {
			message = /** @type {Error} */ (e).message;
			status = 'out';
		}
	});

	const upload = async (/** @type {File} */ file) => {
		if (!agent) throw new Error('Not logged in');
		if (file.size > 5_000_000) throw new Error('Pictures must be under 5 MB.');
		const { data } = await agent.uploadBlob(file, { encoding: file.type });
		pictures[data.blob.ref.toString()] = URL.createObjectURL(file);
		return data.blob;
	};

	const changed = $derived(editing ? JSON.stringify($state.snapshot(editing.value)) !== editing.was : false);

	async function save(/** @type {SubmitEvent} */ event) {
		event.preventDefault();
		if (trying) return (message = 'Nothing is saved while trying. Log in to make your own page.');
		if (!agent || !editing) return;
		const record = { ...clean($state.snapshot(editing.value)), $type: collection(kind) };
		const k = editing.key || slug(titleOf(record));
		const wrong = problem(kind, record);
		if (wrong) return (message = `Not saved: ${wrong}`);
		if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(k) && k !== 'self') return (message = 'Not saved: its address takes small letters, digits and dashes.');
		if (editing.isNew && lists[kind]?.some((r) => r.key === k)) return (message = `Not saved: there is already one at “${k}”.`);
		saving = true;
		try {
			await agent.com.atproto.repo.putRecord({ repo: did, collection: collection(kind), rkey: k, record });
			await load(kind);
			editing = { key: k, isNew: false, value: record, was: JSON.stringify(record) };
			message = 'Saved. Your page shows it within a minute.';
			if (kind !== 'profile' && (isNew || key !== k)) {
				opened = `${kind}/${k}/false`;
				to({ kind, key: k });
			}
		} catch (e) {
			message = `Not saved: ${/** @type {Error} */ (e).message}`;
		}
		saving = false;
	}

	async function remove() {
		if (trying) return (message = 'Nothing is deleted while trying.');
		if (!agent || !editing || editing.isNew || !confirm(`Delete “${titleOf(editing.value) || editing.key}”? This can't be undone.`)) return;
		await agent.com.atproto.repo.deleteRecord({ repo: did, collection: collection(kind), rkey: editing.key });
		await load(kind);
		to({ kind });
		message = 'Deleted.';
	}
	const record = $derived(fieldsOf(kind));

	// ---- The preview: the account as it would be if this were saved, sent to the frame beside the editor.
	/** @type {HTMLIFrameElement | undefined} */
	let frame = $state();
	let ready = $state(false);
	const plain = (/** @type {any} */ value) => lexToJson($state.snapshot(value));
	const draft = $derived.by(() => {
		if (status !== 'in' || !loaded) return null;
		const k = editing ? editing.key || slug(titleOf(editing.value)) || 'new' : '';
		/** @type {Record<string, { uri: string, value: any }[]>} */
		const records = {};
		for (const [t] of KINDS) {
			if (t === 'profile') continue;
			const list = (lists[t] ?? []).filter((r) => !(editing && kind === t && r.key === k)).map((r) => ({ uri: `at://${did}/${collection(t)}/${r.key}`, value: plain(r.value) }));
			if (editing && kind === t) list.unshift({ uri: `at://${did}/${collection(t)}/${k}`, value: plain(editing.value) });
			records[t] = list;
		}
		const self = lists.profile?.find((r) => r.key === 'self')?.value;
		const profile = plain(kind === 'profile' && editing ? editing.value : (self ?? null));
		return { account: { did, handle, pds: '', profile, records }, pictures: { ...pictures }, focus: { type: kind, key: kind === 'profile' ? '' : k } };
	});
	$effect(() => {
		const value = draft;
		if (!frame?.contentWindow || !ready || !value) return;
		const send = setTimeout(() => frame?.contentWindow?.postMessage({ type: 'artist:draft', draft: value }, location.origin), 150);
		return () => clearTimeout(send);
	});
	function hear(/** @type {MessageEvent} */ event) {
		if (event.origin === location.origin && event.source === frame?.contentWindow && event.data?.type === 'artist:ready') ready = true;
	}
</script>

<svelte:window onmessage={hear} />
<svelte:head><title>Your page · artist.internet4000.com</title><meta name="description" content="Write your page: your profile, works, media, dates, projects, people and pages, in your languages, kept in your own account." /></svelte:head>

{#if status === 'starting'}
	<artist-page><p role="status" data-loading>Opening your account…</p></artist-page>
{:else if status === 'out'}
	<artist-page>
		<Login title="Your page" intro="Log in with your Bluesky handle, or any atproto account, and write your page. It is kept in your account, not here." state={page.url.searchParams.get('follow') ? new URLSearchParams({ follow: page.url.searchParams.get('follow') ?? '', back: page.url.searchParams.get('back') ?? '' }).toString() : ''} />
		{#if message}<p role="alert" data-problem>{message}</p>{/if}
		<p>No account yet, or just looking? <a href="/edit/?try">Try the editor</a> on an example page: nothing is saved.</p>
	</artist-page>
{:else}
	<artist-editor data-previewing={previewing || undefined}>
		{#if trying}<p data-trying>You're trying the editor on an example page: nothing is saved. <a href="/edit/">Log in</a> to make yours.</p>{/if}
		<nav aria-label="What to edit">
			{#each KINDS as [k, name] (k)}
				<a href={`/edit/?kind=${k}`} aria-current={kind === k ? 'page' : undefined}>{name}{#if k !== 'profile' && lists[k]}<small>{lists[k].length}</small>{/if}</a>
			{/each}
		</nav>

		<section data-pane aria-label={editing ? 'Form' : 'List'}>
			{#if !loaded}
				<p role="status" data-loading>Reading your records…</p>
			{:else if !editing && !(isNew || key)}
				<header>
					<h1>{KINDS.find(([k]) => k === kind)?.[1]}</h1>
					<a href={`/edit/?kind=${kind}&new`} data-primary><Icon name="plus" /><span>New {singular}</span></a>
				</header>
				<p data-hint>{lexiconOf(kind).defs.main.description}</p>
				{#if lists[kind]?.length}
					<ul data-records>
						{#each sorted(lists[kind]) as r (r.key)}
							<li>
								<a href={`/edit/?kind=${kind}&key=${r.key}`}>
									{#if coverOf(r.value)}<img src={coverOf(r.value)} alt="" width="48" height="48" loading="lazy" />{:else}<span data-blank aria-hidden="true"><Icon name="image" /></span>{/if}
									<span><strong>{titleOf(r.value) || r.key}</strong><small>{detailOf(kind, r.value) || r.key}</small></span>
									<Icon name="next" />
								</a>
							</li>
						{/each}
					</ul>
				{:else}
					<artist-empty>
						<p>No {singular} yet.</p>
						<a href={`/edit/?kind=${kind}&new`} data-primary><Icon name="plus" /><span>Add the first</span></a>
					</artist-empty>
				{/if}
			{:else if !editing}
				<artist-empty>
					<p>Nothing at “{key}”: it may have been deleted.</p>
					<a href={`/edit/?kind=${kind}`}>Back to the list</a>
				</artist-empty>
			{:else}
				<form data-record onsubmit={save}>
					<header>
						{#if kind !== 'profile'}<a href={`/edit/?kind=${kind}`} data-icon aria-label="Back to the list"><Icon name="back" /></a>{/if}
						<h1>{kind === 'profile' ? 'Your profile' : editing.isNew ? `New ${singular}` : titleOf(editing.value) || editing.key}</h1>
					</header>
					{#if kind !== 'profile'}
						<div data-field>
							<label for="key">Address</label>
							{#if editing.isNew}
								<input id="key" bind:value={editing.key} placeholder={slug(titleOf(editing.value)) || 'from-its-title'} pattern="[a-z0-9][a-z0-9\-]*" />
								<p data-hint>The end of its page's address, in small letters and dashes; from its title if left empty. It can't be changed later.</p>
							{:else}
								<p><code>/@{handle}/…/{editing.key}/</code></p>
							{/if}
						</div>
					{/if}
					{#each Object.entries(record.properties) as [name, schema] (`${kind}/${name}`)}
						<Field {name} {schema} lexicon={lexiconOf(kind)} value={editing.value[name]} {upload} {picture} required={record.required?.includes(name)} onchange={(v) => editing && (editing.value[name] = v)} />
					{/each}
					<footer>
						<button type="submit" data-primary disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
						<span role="status">{message || (changed ? 'Not saved yet' : '')}</span>
						<button type="button" data-icon data-preview-here onclick={() => (previewing = true)} aria-label="Preview" title="Preview"><Icon name="eye" /></button>
						{#if !editing.isNew && kind !== 'profile'}<button type="button" data-icon data-danger onclick={remove} aria-label="Delete" title="Delete"><Icon name="trash" /></button>{/if}
					</footer>
				</form>
			{/if}
			{#if message && !editing}<p role="status" data-message>{message}</p>{/if}
		</section>

		<aside aria-label="Preview">
			<header>
				<span>Your page, as visitors will see it</span>
				<a href={`/@${handle}/`} target="_blank" rel="noopener">Open</a>
				<button type="button" data-icon data-close onclick={() => (previewing = false)} aria-label="Close the preview"><Icon name="close" /></button>
			</header>
			<iframe bind:this={frame} src="/preview/" title={`Preview of @${handle}`}></iframe>
		</aside>
		<button type="button" data-show-preview onclick={() => (previewing = true)}><Icon name="eye" /><span>Preview</span></button>
	</artist-editor>
{/if}
