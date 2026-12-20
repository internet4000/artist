import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import { createRawSnippet } from 'svelte';
import Layout from './Layout.svelte';
import Frame from '../test/Frame.svelte';
import { createSite } from '../site.js';
import { defineArtist } from '../config.js';

const site = createSite(defineArtist({ url: 'https://name.example' }), {
	'./content/settings/site.json': { name: 'Zico', email: 'a@b.example' },
	'./content/events/a.json': { title: 'Bal', date: '2026-01-01' },
});
const children = createRawSnippet(() => ({ render: () => '<p>The page</p>' }));

describe('the frame', () => {
	it('is the package’s, without a theme', () => {
		const { body } = render(Layout, { props: { data: site.layout('en'), children, path: 'dates' } });
		expect(body).toContain('<artist-frame');
		expect(body).toContain('<p>The page</p>');
	});
	it('is the site’s own when its theme brings one: the same menu, the current entry, the page inside', () => {
		const { body } = render(Layout, { props: { data: site.layout('en'), theme: { Frame }, children, path: 'dates' } });
		expect(body).not.toContain('<artist-frame');
		expect(body).toContain('<b>Zico</b>');
		expect(body).toMatch(/<i data-current="true">Dates<\/i>/);
		expect(body).toMatch(/<main><p>The page<\/p>/);
	});
});
