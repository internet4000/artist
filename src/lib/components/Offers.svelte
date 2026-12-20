<script>
	// What people can book or join (offers), each a poster as large as the screen: its picture, its number, its title,
	// what it is, who plays it, what is good to know, its dates still to come on the visitor's day, its video or sound,
	// and one button: an e-mail to the artist. On the home page, each leads to its page instead.
	// A site draws its own with `views.offers` (src/theme.js).
	import Img from './Img.svelte';
	import PlayButton from './PlayButton.svelte';
	import { href } from '../links.js';
	import { split } from '../content.js';
	import { today } from '../today.svelte.js';

	/** @type {{ data: import('../site.js').LayoutData & { view: string, offers: ReturnType<import('../site.js').Site['offers']> } }} */
	let { data } = $props();
	const home = $derived(data.view === 'home');
	const day = today(() => data.today);
	const label = (/** @type {string} */ path) => data.nav.find((item) => item.path === path)?.label;
	const format = $derived(new Intl.DateTimeFormat(data.dates, { day: 'numeric', month: 'long', timeZone: 'UTC' }));
	const mail = (/** @type {string} */ subject) => `mailto:${data.artist.email}?subject=${encodeURIComponent(subject)}`;
</script>

{#each data.offers as offer, i (offer.slug)}
	{@const dates = split(offer.dates, day.value).upcoming}
	<artist-offer id={offer.slug}>
		{#if offer.image}
			<figure>
				<Img src={offer.image} alt={offer.imageAlt} sizes="(min-width: 48rem) 50vw, 100vw" eager={!home && i === 0} />
				{#if offer.credit}<figcaption>© {offer.credit}</figcaption>{/if}
			</figure>
		{/if}
		<div>
			{#if !home}<span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>{/if}
			<h2>{offer.title}</h2>
			{#if offer.summary}<p data-summary>{offer.summary}</p>{/if}
			<div data-prose>{@html offer.text}</div>
			{#if offer.tags.length}<ul data-tags>{#each offer.tags as tag (tag)}<li>{tag}</li>{/each}</ul>{/if}
			{#if offer.who.length}
				<p data-who>{#each offer.who as w, j (w.slug)}{#if j > 0}, {/if}<a href={href(data, w.path)}>{w.title}</a>{/each}</p>
			{/if}
			{#if !home && offer.facts.length}
				<dl>{#each offer.facts as fact (fact.label)}<div><dt>{fact.label}</dt><dd>{fact.value}</dd></div>{/each}</dl>
			{/if}
			{#if dates.length}
				<ol aria-label={data.ui.upcoming}>
					{#each dates as date (date.slug)}
						{@const place = [date.venue, date.city].filter(Boolean).join(', ') || date.title}
						<li>
							<time datetime={date.date}>{format.format(new Date(`${date.date}T00:00:00Z`))}</time>
							{#if date.url}<a href={date.url} rel="noopener">{place}</a>{:else}<span>{place}</span>{/if}
						</li>
					{/each}
				</ol>
			{/if}
			{#if offer.medium?.embed}
				<p><PlayButton item={{ slug: offer.medium.slug, title: offer.title, kind: offer.medium.kind === 'video' ? 'video' : 'track', href: offer.medium.url, embed: offer.medium.embed }} ui={data.ui} wide /></p>
			{/if}
			{#if home}
				<p><a href={href(data, offer.page)} data-pill>{label(offer.page)} <span aria-hidden="true">→</span></a></p>
			{:else if offer.action && data.artist.email}
				<p><a href={mail(offer.title)} data-pill>{offer.action}</a></p>
			{/if}
		</div>
	</artist-offer>
{/each}
