<script>
	// The editor: log in with an atproto account, then write its profile, works, media, dates, projects, people and
	// pages, as records in that account. Each form is drawn from the record type's lexicon.
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { NS } from '@internet4000/artist/atproto';
	import { login, signIn, signOut } from '#lib/oauth.js';
	import Field from '#lib/editor/Field.svelte';
	import { clean, fieldsOf, lexiconOf, problem, slug } from '#lib/editor/schema.js';

	const TYPES = /** @type {const} */ ([
		['profile', 'Profile'],
		['work', 'Works'],
		['media', 'Media'],
		['event', 'Dates'],
		['project', 'Projects'],
		['person', 'People'],
		['page', 'Pages'],
	]);
	/** @typedef {typeof TYPES[number][0]} Type */

	/** @type {'starting' | 'out' | 'in'} */
	let status = $state('starting');
	let handleInput = $state('');
	let failed = $state('');
	/** @type {import('@atproto/api').Agent | null} */
	let agent = null;
	let did = $state('');
	let handle = $state('');
	/** @type {Type} */
	let tab = $state('profile');
	/** @type {Record<string, { key: string, value: any }[]>} */
	let lists = $state({});
	/** What is being edited: its key ('' for a new one) and its fields. */
	/** @type {{ key: string, isNew: boolean, value: any } | null} */
	let editing = $state(null);
	let message = $state('');
	let saving = $state(false);

	const collection = (/** @type {Type} */ t) => `${NS}.${t}`;
	const picture = (/** @type {any} */ blob) => {
		const cid = blob?.ref?.toString?.() ?? blob?.ref?.$link;
		return cid ? `/@${handle}/blob/${cid}` : '';
	};

	async function load(/** @type {Type} */ t) {
		if (!agent) return;
		/** @type {{ key: string, value: any }[]} */
		const all = [];
		let cursor;
		do {
			const { data } = await agent.com.atproto.repo.listRecords({ repo: did, collection: collection(t), limit: 100, cursor });
			all.push(...data.records.map((r) => ({ key: /** @type {string} */ (r.uri.split('/').pop()), value: r.value })));
			cursor = data.records.length === 100 ? data.cursor : undefined;
		} while (cursor);
		lists[t] = all;
	}

	async function open(/** @type {Type} */ t) {
		tab = t;
		message = '';
		editing = null;
		await load(t);
		if (t === 'profile') {
			const self = lists.profile?.find((r) => r.key === 'self');
			editing = { key: 'self', isNew: !self, value: structuredClone($state.snapshot(self?.value) ?? { name: handle }) };
		}
	}

	onMount(async () => {
		try {
			const session = await login();
			agent = session.agent;
			if (!agent) return (status = 'out');
			did = session.did;
			const { data } = await agent.com.atproto.repo.describeRepo({ repo: did });
			handle = data.handle;
			status = 'in';
			// Came to follow someone: done, then back to their page.
			const state = new URLSearchParams(session.state ?? location.search);
			const follow = state.get('follow');
			if (follow && follow !== did) {
				const { data: mine } = await agent.com.atproto.repo.listRecords({ repo: did, collection: collection(/** @type {any} */ ('follow')), limit: 100 });
				if (!mine.records.some((r) => /** @type {any} */ (r.value).subject === follow))
					await agent.com.atproto.repo.createRecord({ repo: did, collection: `${NS}.follow`, record: { $type: `${NS}.follow`, subject: follow, createdAt: new Date().toISOString() } });
				const back = state.get('back');
				if (back?.startsWith('/@')) return (location.href = back);
			}
			await open('profile');
		} catch (e) {
			failed = /** @type {Error} */ (e).message;
			status = 'out';
		}
	});

	async function start(/** @type {SubmitEvent} */ event) {
		event.preventDefault();
		failed = '';
		const params = page.url.searchParams;
		const state = params.get('follow') ? new URLSearchParams({ follow: params.get('follow') ?? '', back: params.get('back') ?? '' }).toString() : '';
		try {
			await signIn(handleInput, state);
		} catch (e) {
			failed = /** @type {Error} */ (e).message;
		}
	}

	const upload = async (/** @type {File} */ file) => {
		if (!agent) throw new Error('Not logged in');
		if (file.size > 5_000_000) throw new Error('Pictures must be under 5 MB.');
		const { data } = await agent.uploadBlob(file, { encoding: file.type });
		return data.blob;
	};

	const titleOf = (/** @type {any} */ v) => v?.title || v?.name || v?.date || '';

	async function save(/** @type {SubmitEvent} */ event) {
		event.preventDefault();
		if (!agent || !editing) return;
		const record = { ...clean($state.snapshot(editing.value)), $type: collection(tab) };
		const key = editing.key || slug(titleOf(record));
		const wrong = problem(tab, record);
		if (wrong) return (message = `Not saved: ${wrong}`);
		if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(key) && key !== 'self') return (message = 'Not saved: its address must be small letters, digits and dashes.');
		if (editing.isNew && lists[tab]?.some((r) => r.key === key)) return (message = `Not saved: there is already one at “${key}”.`);
		saving = true;
		try {
			await agent.com.atproto.repo.putRecord({ repo: did, collection: collection(tab), rkey: key, record });
			message = 'Saved. Your page shows it within a minute.';
			await load(tab);
			editing = tab === 'profile' ? { key, isNew: false, value: record } : null;
		} catch (e) {
			message = `Not saved: ${/** @type {Error} */ (e).message}`;
		}
		saving = false;
	}

	async function remove() {
		if (!agent || !editing || editing.isNew || !confirm(`Delete “${titleOf(editing.value) || editing.key}”?`)) return;
		await agent.com.atproto.repo.deleteRecord({ repo: did, collection: collection(tab), rkey: editing.key });
		message = 'Deleted.';
		editing = null;
		await load(tab);
	}
	const record = $derived(fieldsOf(tab));
</script>

<svelte:head><title>Edit your page · artist.internet4000.com</title><meta name="description" content="Log in with your atproto account and write your page: works, media, dates, projects, people, pages, in your languages." /></svelte:head>

{#if status === 'starting'}
	<p>…</p>
{:else if status === 'out'}
	<h1>Your page</h1>
	<p>Log in with your atproto account (your Bluesky handle works). What you write is kept in your account, not here.</p>
	<form data-login onsubmit={start}>
		<label for="handle">Your handle</label>
		<input id="handle" name="handle" bind:value={handleInput} placeholder="you.bsky.social" autocomplete="username" required />
		<button type="submit">Log in</button>
	</form>
	{#if failed}<p data-problem>{failed}</p>{/if}
	<p data-hint>This app may only write its own kinds of records in your account (profile, works, media, dates, projects, people, pages, follows) and upload pictures: no posts, no messages.</p>
{:else}
	<header data-editor>
		<h1>@{handle}</h1>
		<p><a href={`/@${handle}/`}>See your page</a> · <a href="/feed/">Feed</a> · <button type="button" onclick={() => signOut().then(() => location.reload())}>Log out</button></p>
	</header>
	<nav data-tabs aria-label="What to edit">
		{#each TYPES as [t, name] (t)}
			<button type="button" aria-current={tab === t ? 'page' : undefined} onclick={() => open(t)}>{name}</button>
		{/each}
	</nav>
	{#if message}<p data-message role="status">{message}</p>{/if}

	{#if tab !== 'profile' && !editing}
		<p data-hint>{lexiconOf(tab).defs.main.description}</p>
		<ul data-records>
			{#each lists[tab] ?? [] as r (r.key)}
				<li><button type="button" onclick={() => (editing = { key: r.key, isNew: false, value: structuredClone($state.snapshot(r.value)) })}>{titleOf(r.value) || r.key}</button> <small>{r.key}</small></li>
			{:else}
				<li data-hint>None yet.</li>
			{/each}
		</ul>
		<button type="button" onclick={() => (editing = { key: '', isNew: true, value: {} })}>New</button>
	{:else if editing}
		<form data-record onsubmit={save}>
			{#if tab !== 'profile'}
				<div data-field>
					<label for="key">Address</label>
					{#if editing.isNew}
						<input id="key" bind:value={editing.key} placeholder={slug(titleOf(editing.value)) || 'from-its-title'} pattern="[a-z0-9][a-z0-9\-]*" />
						<p data-hint>The end of its page's address, in small letters and dashes. Others name it by this. It can't be changed later.</p>
					{:else}
						<p><code>{editing.key}</code></p>
					{/if}
				</div>
			{/if}
			{#each Object.entries(record.properties) as [key, schema] (key)}
				<Field name={key} {schema} lexicon={lexiconOf(tab)} value={editing.value[key]} {upload} {picture} required={record.required?.includes(key)} onchange={(v) => editing && (editing.value[key] = v)} />
			{/each}
			<p data-actions>
				<button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
				{#if tab !== 'profile'}<button type="button" onclick={() => (editing = null)}>Back</button>{/if}
				{#if !editing.isNew && tab !== 'profile'}<button type="button" data-danger onclick={remove}>Delete</button>{/if}
			</p>
		</form>
	{/if}
{/if}
