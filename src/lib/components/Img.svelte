<script>
	// An image of the site: the browser picks the width it needs (`sizes`: how wide it's shown), its space is
	// kept, and a blurred stand-in shows until it's there, then it sharpens (motion.css). Loaded when scrolled
	// to, or at once (`eager`) for what is on screen first. An image it has no widths of (an outside address, one just added in the
	// CMS) is shown as it is.
	import images from 'virtual:artist-images';
	import { media } from '../links.js';

	/** @type {{ src: string, alt?: string, sizes: string, eager?: boolean }} */
	let { src, alt = '', sizes, eager = false } = $props();
	const url = $derived(media(src));
	const image = $derived(url.endsWith(src) ? images[src] : undefined);
	let arrived = $state(false);
</script>

<img
	srcset={image?.sizes.map(([width, to]) => `${media(to)} ${width}w`).join(', ')}
	sizes={image ? (eager ? sizes : `auto, ${sizes}`) : undefined}
	src={url}
	{alt}
	width={image?.width ?? 600}
	height={image?.height ?? 600}
	loading={eager ? 'eager' : 'lazy'}
	fetchpriority={eager ? 'high' : undefined}
	decoding="async"
	onload={() => (arrived = !eager)}
	data-arrived={arrived ? '' : undefined}
	style:background={image?.blur ? `url(${image.blur}) center / cover no-repeat` : undefined}
/>
