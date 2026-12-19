<script>
	// The app's few icons (24px grid, drawn with the text's colour). Decorative: the label next to it says what it is.
	/** @type {{ name: keyof typeof PATHS }} */
	let { name } = $props();
</script>

<script module>
	const PATHS = {
		home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
		feed: 'M4 5h16M4 12h16M4 19h10',
		edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
		me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6 8-6s8 2 8 6',
		search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
		plus: 'M12 5v14M5 12h14',
		back: 'M15 5l-7 7 7 7',
		next: 'M9 5l7 7-7 7',
		eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
		close: 'M6 6l12 12M18 6 6 18',
		up: 'M12 19V5M6 11l6-6 6 6',
		down: 'M12 5v14M6 13l6 6 6-6',
		trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
		out: 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h10',
		link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
		image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5h.01',
	};
</script>

<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d={PATHS[name]} /></svg>
