<script>
	// Follow, on every profile: a record in the visitor's own account says they follow this one; /feed/ shows what
	// the people they follow publish. The login is loaded only for those who have logged in here, or press it.
	import { onMount } from 'svelte';
	import { NS } from '@internet4000/artist/atproto';

	/** @type {{ did: string, handle: string }} */
	let { did, handle } = $props();
	/** @type {'unknown' | 'out' | 'self' | 'no' | 'yes' | 'busy'} */
	let state = $state('unknown');
	/** The visitor's follow record of this profile, when there is one. */
	let mine = '';
	/** @type {import('@atproto/api').Agent | null} */
	let agent = null;

	async function check() {
		const { login, signedIn } = await import('./oauth.js');
		if (!signedIn()) return (state = 'out');
		const session = await login();
		agent = session.agent;
		if (!agent) return (state = 'out');
		if (session.did === did) return (state = 'self');
		const { data } = await agent.com.atproto.repo.listRecords({ repo: session.did, collection: `${NS}.follow`, limit: 100 });
		mine = data.records.find((r) => /** @type {any} */ (r.value).subject === did)?.uri ?? '';
		state = mine ? 'yes' : 'no';
	}
	onMount(() => {
		check().catch(() => (state = 'out'));
	});

	async function toggle() {
		if (state === 'out') return (location.href = `/edit/?follow=${encodeURIComponent(did)}&back=${encodeURIComponent(location.pathname)}`);
		if (!agent || state === 'busy') return;
		const was = state;
		state = 'busy';
		try {
			const repo = /** @type {string} */ (agent.did);
			if (was === 'yes') {
				await agent.com.atproto.repo.deleteRecord({ repo, collection: `${NS}.follow`, rkey: /** @type {string} */ (mine.split('/').pop()) });
				mine = '';
				state = 'no';
			} else {
				const { data } = await agent.com.atproto.repo.createRecord({ repo, collection: `${NS}.follow`, record: { $type: `${NS}.follow`, subject: did, createdAt: new Date().toISOString() } });
				mine = data.uri;
				state = 'yes';
			}
		} catch {
			state = was;
		}
	}
</script>

{#if state === 'self'}
	<a data-follow href="/edit/">Edit</a>
{:else if state !== 'unknown'}
	<button data-follow type="button" aria-pressed={state === 'yes'} disabled={state === 'busy'} onclick={toggle} title={`Follow @${handle}: see what they publish in your feed`}>
		{state === 'yes' ? 'Following' : 'Follow'}
	</button>
{/if}

<style>
	[data-follow] {
		position: fixed;
		z-index: 30;
		top: 0.75rem;
		right: 0.75rem;
		padding: 0.45rem 0.95rem;
		border: 1px solid var(--chrome-border, currentColor);
		border-radius: 999px;
		background: var(--chrome, Canvas);
		backdrop-filter: var(--blur, none);
		color: var(--ink, CanvasText);
		font: inherit;
		font-size: var(--text-xs, 0.8rem);
		text-decoration: none;
		cursor: pointer;
		min-height: 2rem;
	}
	[data-follow][aria-pressed='true'] {
		background: var(--highlight, CanvasText);
		color: var(--on-highlight, Canvas);
	}
</style>
