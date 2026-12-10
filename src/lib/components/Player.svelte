<script>
	// The player bar at the bottom of every page: the current release, play/pause, its time; it opens
	// a panel above it with the provider's player, previous/next, shuffle and the queue (every release
	// that can play). The panel isn't modal: the page stays usable while it's open.
	// Nothing is loaded from a provider before the first press of Play.
	import { onMount } from 'svelte';
	import { player, attach, toggle, step, clock, isCurrent } from '../player.svelte.js';
	import { controllerFor, plain, providerNames } from '../controllers.js';
	import { media } from '../links.js';

	/** @type {{ ui: import('../i18n.js').Messages, queue: import('../player.svelte.js').Playing[], name: string }} */
	let { ui, queue, name } = $props();

	/** @type {HTMLDialogElement} */
	let dialog;
	/** @type {HTMLElement} */
	let mount;
	/** @type {HTMLElement | undefined} */
	let bar = $state();
	/** Where the bar starts, from the top: the panel sits above it. */
	let room = $state(0);
	/** @type {import('../controllers.js').Controller | null} */
	let controller = null;
	let loading = 0;

	const current = $derived(player.current ?? player.queue[0] ?? queue[0] ?? null);
	const kind = (/** @type {string | undefined} */ k) => (k && k in ui ? ui[/** @type {keyof typeof ui} */ (k)] : (k ?? ''));

	async function load(/** @type {import('../player.svelte.js').Playing} */ item) {
		const ticket = ++loading;
		controller?.destroy();
		controller = null;
		player.current = item;
		player.status = 'loading';
		player.position = 0;
		player.duration = 0;
		/** @type {import('../controllers.js').Events} */
		const events = {
			state: (status) => {
				if (ticket === loading) player.status = status;
			},
			time: (position, duration) => {
				if (ticket !== loading) return;
				player.position = position;
				player.duration = duration;
			},
			end: () => {
				if (ticket === loading) step(1);
			},
		};
		const { create, remote } = controllerFor(item.embed);
		player.remote = remote;
		// A player without remote control is played from its own button, and a video is watched: show them.
		if (!remote || item.embed.video) open();
		try {
			const made = await create(mount, item.embed, events);
			if (ticket !== loading) return made.destroy();
			controller = made;
			if (remote) made.play();
			else player.status = 'shown';
		} catch {
			// The remote control didn't load (blocked, offline, too slow): the provider's own player, shown.
			if (ticket !== loading) return;
			player.remote = false;
			try {
				controller = await plain(mount, item.embed, events);
				player.status = 'shown';
				open();
			} catch {
				player.status = 'failed';
			}
		}
	}

	function open() {
		place();
		if (!dialog.open) {
			dialog.show();
			// Opened at its top, whatever got the focus.
			dialog.scrollTo(0, 0);
		}
		player.open = true;
	}
	const close = () => dialog.open && dialog.close();
	const place = () => {
		if (bar) room = bar.getBoundingClientRect().top;
	};

	onMount(() => {
		if (!player.queue.length) player.queue = queue;
		// Without remote control, the bar's button shows the provider's player, which plays from its own button.
		return attach({ load, play: () => (player.remote ? controller?.play() : open()), pause: () => controller?.pause() });
	});

	const playing = $derived(player.status === 'playing');
	const title = $derived(current ? `${name} - ${current.title}` : '');
	const duration = $derived(player.duration ? clock(player.duration) : '—:—');
	const progress = $derived(player.duration ? Math.min(1, player.position / player.duration) : 0);
	/** A release's cover: its own, or the queue's for the same player. */
	const coverOf = (/** @type {import('../player.svelte.js').Playing | null} */ item) =>
		item ? item.cover || player.queue.find((q) => q.embed.src === item.embed.src)?.cover || queue.find((q) => q.embed.src === item.embed.src)?.cover || '' : '';
	const cover = $derived(coverOf(current));
	// The bar's own Play works only when the provider takes remote control (not Bandcamp's player).
	const controls = $derived(!player.current || player.remote);
</script>

{#snippet playIcon()}
	<svg viewBox="0 0 24 24" aria-hidden="true">{#if playing}<path d="M7 6h4v12H7zM14 6h4v12h-4z" />{:else}<path d="m9 6 9 6-9 6z" />{/if}</svg>
{/snippet}

<svelte:window onresize={place} />

{#if current}
	<artist-player bind:this={bar} aria-label={ui.player} role="region">
		<button type="button" onclick={() => toggle()} aria-label={playing ? ui.pause : ui.play} aria-pressed={playing}>{@render playIcon()}</button>
		<button type="button" onclick={() => (player.open ? close() : open())} data-summary>
			{#if cover}<img src={media(cover)} alt="" width="40" height="40" decoding="async" />{/if}
			<span>
				<strong>{title}</strong>
				<small>
					{kind(current.kind)}
					{#if player.status === 'failed'}· {ui.unavailable}
					{:else if player.current && !player.remote}· {ui.listenOn} {providerNames[player.current.embed.provider] ?? player.current.embed.provider}
					{:else if player.current}· {clock(player.position)} / <span aria-label="{ui.duration}: {duration}">{duration}</span>{/if}
				</small>
			</span>
		</button>
		<button type="button" onclick={() => (player.open ? close() : open())} aria-label={player.open ? ui.closePlayer : ui.openPlayer} aria-expanded={player.open} data-open>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d={player.open ? 'm6.5 10 5.5 5.5 5.5-5.5' : 'm6.5 14 5.5-5.5 5.5 5.5'} /></svg>
		</button>
		<span aria-hidden="true" style:--progress={progress}></span>
	</artist-player>
{/if}

<dialog
	bind:this={dialog}
	closedby="closerequest"
	aria-labelledby="player-title"
	onclose={() => (player.open = false)}
	onkeydown={(e) => e.key === 'Escape' && close()}
	style:--room="{room}px"
	data-player
>
	<header>
		<div>
			<p>{ui.nowPlaying} · {kind(current?.kind)}</p>
			<h2 id="player-title">{title}</h2>
		</div>
		<button type="button" onclick={close} aria-label={ui.closePlayer}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" /></svg></button>
	</header>
	<artist-embed bind:this={mount} data-video={current?.embed.video ? '' : undefined}></artist-embed>
	<nav aria-label={ui.player}>
		<button type="button" onclick={() => (player.shuffle = !player.shuffle)} aria-label={ui.shuffle} aria-pressed={player.shuffle}>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3.5c4.5 0 4.5 10 9 10H20M17 4l3 3-3 3M4 17h3.5c1.8 0 2.9-1.6 4-3.5M17 14l3 3-3 3" data-stroke /></svg>
		</button>
		<button type="button" onclick={() => step(-1)} aria-label={ui.previous}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h2v12H6zM9 12l9-6v12z" /></svg></button>
		{#if controls}<button type="button" onclick={() => toggle()} aria-label={playing ? ui.pause : ui.play} aria-pressed={playing} data-main>{@render playIcon()}</button>{/if}
		<button type="button" onclick={() => step(1)} aria-label={ui.next}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 9 6-9 6zM16 6h2v12h-2z" /></svg></button>
	</nav>
	{#if player.queue.length}
		<section aria-labelledby="queue-title">
			<h3 id="queue-title">{ui.queue}</h3>
			<ol>
				{#each player.queue as item, i (item.embed.src)}
					<li aria-current={isCurrent(item) ? 'true' : undefined}>
						<button type="button" onclick={() => toggle(item)}>
							{#if coverOf(item)}<img src={media(coverOf(item))} alt="" width="40" height="40" loading="lazy" decoding="async" />{:else}<span>{String(i + 1).padStart(2, '0')}</span>{/if}
							<strong>{item.title}</strong>
							{#if isCurrent(item)}<svg viewBox="0 0 24 24" aria-label={ui.nowPlaying} role="img" data-now><path d="M5 18V10h3v8zM10.5 18V6h3v12zM16 18v-5h3v5z" /></svg>{:else}<small>{kind(item.kind)}</small>{/if}
						</button>
					</li>
				{/each}
			</ol>
		</section>
	{/if}
</dialog>
