<script>
	// The editor's preview, in a frame beside it: the profile as visitors will see it, drawn by the same
	// components as /@handle, from what is in the editor now, saved or not. The editor sends the account's
	// records (and the pictures chosen on this computer) with postMessage; nothing is read from elsewhere.
	// Links in it move within the preview.
	import { createSite, defineArtist, Layout, Page } from '@internet4000/artist';
	import { blobPath, siteOf } from '@internet4000/artist/atproto';
	import { where } from '#lib/where.js';

	/** @typedef {{ account: import('@internet4000/artist/atproto').Account, pictures: Record<string, string>, focus: { type: string, key: string } }} Draft */

	let draft = $state(/** @type {Draft | null} */ (null));
	let locale = $state('');
	let path = $state('');
	let focused = '';

	const prefix = $derived(draft ? `/@${draft.account.handle}` : '');
	const site = $derived.by(() => {
		if (!draft) return null;
		const { account, pictures } = draft;
		const blob = (/** @type {any} */ b) => pictures[b?.ref?.$link] ?? blobPath(prefix, b);
		const { files, config } = siteOf(account, { url: `${location.origin}${prefix}`, prefix, blob });
		return createSite(defineArtist(config), files);
	});

	/** Where the thing being edited shows on the page. */
	function pathOf(/** @type {NonNullable<typeof site>} */ s, /** @type {Draft['focus']} */ { type, key }) {
		const p = s.layout(s.config.defaultLocale).paths;
		const at = /** @type {Record<string, string>} */ ({ work: key ? `${p.music}/${key}` : p.music, media: p.music, event: p.dates, project: key ? `${p.projects}/${key}` : p.projects, person: key ? `${p.musicians}/${key}` : p.musicians, page: key });
		return at[type] ?? '';
	}

	const shown = $derived.by(() => {
		if (!site) return null;
		const lang = site.config.locales.includes(locale) ? locale : site.config.defaultLocale;
		const layout = site.layout(lang);
		// A page that isn't there (yet, or any more): the home page.
		for (const p of [path, '']) {
			try {
				return { ...layout, ...site.page(lang, p) };
			} catch {}
		}
		return null;
	});

	function receive(/** @type {MessageEvent} */ event) {
		if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'artist:draft') return;
		draft = event.data.draft;
		// Moved to something else in the editor: show it. Otherwise stay on the page the preview is on.
		const focus = JSON.stringify(event.data.draft.focus);
		if (focus !== focused && site) {
			focused = focus;
			path = pathOf(site, event.data.draft.focus);
		}
	}

	function follow(/** @type {MouseEvent} */ event) {
		const a = /** @type {Element} */ (event.target).closest?.('a[href]');
		if (!a || !site || event.defaultPrevented) return;
		const url = new URL(/** @type {HTMLAnchorElement} */ (a).href, location.href);
		if (url.hash && url.pathname === location.pathname) return;
		event.preventDefault();
		if (url.origin === location.origin && (url.pathname === prefix || url.pathname.startsWith(`${prefix}/`))) {
			({ locale, path } = where(site, url.pathname.slice(prefix.length)));
		} else if (url.origin !== location.origin) window.open(url.href, '_blank', 'noopener');
	}

	$effect(() => {
		addEventListener('message', receive);
		parent.postMessage({ type: 'artist:ready' }, location.origin);
		return () => removeEventListener('message', receive);
	});
</script>

<svelte:head><title>Preview</title><meta name="robots" content="noindex" /></svelte:head>
<svelte:document onclickcapture={follow} />

{#if shown}
	<Layout data={shown} path={shown.path}><Page data={shown} /></Layout>
{:else}
	<p>…</p>
{/if}
