<script>
	// A site's own frame, for the layout's test.
	let { data, path, current, page } = $props();
</script>

<own-frame data-path={path}><b>{data.artist.name}</b>{#each data.nav as item (item.path)}<i data-current={current(item.path)}>{item.label}</i>{/each}<main>{@render page()}</main></own-frame>
