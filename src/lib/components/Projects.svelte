<script>
	// Projects: the artist's bands, line-ups and aliases, each with its photo, leading to its page.
	import Img from './Img.svelte';
	import { href } from '../links.js';
	import PageHead from './PageHead.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'projects' }> }} */
	let { data } = $props();
</script>

<PageHead section title={data.ui.projects} intro={data.text.intro} />
<ol data-releases data-view="grid" data-projects>
	{#each data.projects as project, i (project.slug)}
		<li data-cover={project.image ? '' : undefined}>
			{#if project.image}<artist-cover><Img src={project.image} alt={project.imageAlt} sizes="(min-width: 48rem) 18rem, 46vw" place="projects" eager={i < 4} /></artist-cover>{/if}
			<a href={href(data, `${data.paths.projects}/${project.slug}`)}>
				<h2>{project.title}</h2>
				<small>{data.ui[project.kind]}</small>
			</a>
		</li>
	{/each}
</ol>
