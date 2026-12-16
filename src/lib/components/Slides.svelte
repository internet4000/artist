<script>
	// The buttons of a slideshow: one slide back, one further, for who can't scroll sideways. Not there when
	// every slide already shows.
	/** @type {{ list: HTMLElement | undefined, ui: import('../i18n.js').Messages }} */
	let { list, ui } = $props();
	let start = $state(true);
	let end = $state(true);

	$effect(() => {
		if (!list) return;
		const at = list;
		const look = () => {
			start = at.scrollLeft <= 1;
			end = at.scrollLeft + at.clientWidth >= at.scrollWidth - 1;
		};
		const size = new ResizeObserver(look);
		size.observe(at);
		at.addEventListener('scroll', look, { passive: true });
		return () => {
			size.disconnect();
			at.removeEventListener('scroll', look);
		};
	});
	/** To the next slide's start: the snapping does the rest. @param {1 | -1} way */
	const go = (way) => {
		const slide = list?.firstElementChild;
		if (list && slide) list.scrollBy({ left: way * (slide.getBoundingClientRect().width + (Number.parseFloat(getComputedStyle(list).columnGap) || 0)) });
	};
</script>

{#if !start || !end}
	<!-- aria-disabled, not disabled: at the last slide the keyboard's focus stays on the button. -->
	<p data-slides>
		<button type="button" onclick={() => go(-1)} aria-label={ui.previous} aria-disabled={start}><span aria-hidden="true">←</span></button>
		<button type="button" onclick={() => go(1)} aria-label={ui.next} aria-disabled={end}><span aria-hidden="true">→</span></button>
	</p>
{/if}
