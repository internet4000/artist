import { expect, test } from '@playwright/test';
import { qualityProblems } from './quality.js';

// No provider is contacted in the tests: their players are answered with an empty page, and
// SoundCloud's remote control with a fake one that plays at once.
const FAKE_SOUNDCLOUD = `window.SC = { Widget: Object.assign(() => {
	const on = {};
	return { bind: (e, f) => { on[e] = f; if (e === 'ready') setTimeout(f); }, getDuration: (f) => f(240000),
		play: () => { on.play?.(); on.progress?.({ currentPosition: 1000 }); }, pause: () => on.pause?.() };
}, { Events: { READY: 'ready', PLAY: 'play', PAUSE: 'pause', FINISH: 'finish', PLAY_PROGRESS: 'progress' } }) };`;

test.beforeEach(async ({ page }) => {
	await page.route(/bandcamp\.com|soundcloud\.com|spotify\.com|youtube/, (route) =>
		route.request().url().endsWith('/player/api.js')
			? route.fulfill({ body: FAKE_SOUNDCLOUD, contentType: 'text/javascript' })
			: route.fulfill({ body: '<!doctype html><title>player</title>' }),
	);
});

test('nothing loads from a provider before Play; then it plays, and keeps playing on the next page', async ({ page }) => {
	/** @type {string[]} */
	const requests = [];
	page.on('request', (r) => requests.push(r.url()));
	await page.goto('/music/first-light/');
	await page.goto('/');
	expect(requests.filter((u) => /soundcloud|bandcamp|spotify|youtube/.test(u))).toEqual([]);
	await page.goto('/music/first-light/');
	await page.getByRole('button', { name: 'Play: First Light' }).click();
	const bar = page.getByRole('region', { name: 'Player' });
	await expect(bar.getByRole('button', { name: 'Pause' })).toHaveAttribute('aria-pressed', 'true');
	await expect(bar).toContainText('0:01 / 4:00');
	await expect(page.locator('artist-embed iframe')).toHaveAttribute('src', /w\.soundcloud\.com\/player/);
	await page.getByRole('link', { name: 'Dates' }).click();
	await expect(page).toHaveURL(/\/dates\/$/);
	await expect(bar.getByRole('button', { name: 'Pause' })).toBeVisible();
	// On a wide screen it opens to the right of the page, on a small one upward: the page stays uncovered.
	const main = page.locator('main');
	const before = await main.boundingBox();
	await bar.getByRole('button', { name: 'Open player' }).click();
	const queue = bar.getByRole('region', { name: 'Queue' });
	await expect(queue.getByRole('heading', { name: 'Albums' })).toBeVisible();
	await expect(queue.getByRole('listitem').filter({ hasText: 'First Light' })).toHaveAttribute('aria-current', 'true');
	const after = await main.boundingBox();
	expect(after?.width).toBeLessThan(before?.width ?? 0);
	expect((after?.x ?? 0) + (after?.width ?? 0)).toBeLessThanOrEqual((await bar.boundingBox())?.x ?? 0);
	await page.setViewportSize({ width: 400, height: 800 });
	// Measured once the layout has followed the new size (it moves with a transition).
	await expect
		.poll(async () => {
			const small = await main.boundingBox();
			return (small?.y ?? 0) + (small?.height ?? 0) - ((await bar.boundingBox())?.y ?? 0);
		})
		.toBeLessThanOrEqual(0);
	await page.keyboard.press('Escape');
	await expect(queue).toBeHidden();
	await expect(bar.getByRole('button', { name: 'Open player' })).toHaveAttribute('aria-expanded', 'false');
});

test('each page is in each language, and links to the others', async ({ page }) => {
	await page.goto('/fr/music/first-light/');
	await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
	await expect(page.getByText('Un album d’exemple')).toBeVisible();
	await page.getByRole('link', { name: 'Deutsch' }).click();
	await expect(page).toHaveURL(/\/de\/music\/first-light\/$/);
	await expect(page.getByRole('link', { name: 'Musik' }).first()).toBeVisible();
	await expect(page.locator('link[rel=alternate][hreflang=es]')).toHaveAttribute('href', /\/es\/music\/first-light\/$/);
	await page.getByRole('link', { name: 'Musik' }).first().click();
	await expect(page.getByRole('navigation', { name: 'Weiter' })).toContainText('Example Artist live erleben');
});

test('a release leads on to others', async ({ page }) => {
	await page.goto('/music/first-light/');
	await page.getByRole('link', { name: 'One Song' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('One Song');
});

test('a card is clicked as a whole, and its play button still plays', async ({ page }) => {
	for (const view of ['list', 'grid']) {
		await page.goto(`/music/?view=${view}`);
		const card = page.locator('[data-releases] > li').filter({ has: page.locator('button[data-play]') }).first();
		const link = await card.locator(':scope > a').getAttribute('href');
		await card.locator('button[data-play]').click();
		await expect(card.locator('button[data-play]')).toHaveAttribute('aria-pressed', 'true');
		const box = /** @type {{ x: number, y: number, width: number, height: number }} */ (await card.boundingBox());
		await page.mouse.click(box.x + box.width - 4, box.y + 4);
		await expect(page).toHaveURL(new RegExp(`${link}$`));
	}
});

test('the music shows as a grid, a list or a slideshow, and the choice is kept', async ({ page }) => {
	await page.goto('/music/');
	const views = page.getByRole('navigation', { name: 'View' });
	const list = page.locator('[data-releases]').first();
	// The demo's releases have no cover: it opens as a list.
	await expect(views.getByRole('link', { name: 'List' })).toHaveAttribute('aria-current', 'true');
	await views.getByRole('link', { name: 'Slideshow' }).click();
	await expect(page).toHaveURL(/\?view=slides$/);
	await expect(list).toHaveCSS('scroll-snap-type', 'x mandatory');
	await views.getByRole('link', { name: 'Grid' }).click();
	await expect(list).toHaveAttribute('data-view', 'grid');
	await page.goto('/music/');
	await expect(list).toHaveAttribute('data-view', 'grid');
});

test('a section’s title sticks to the top of the pane, with no row above it', async ({ page }) => {
	await page.setViewportSize({ width: 900, height: 420 });
	await page.goto('/music/');
	const gap = await page.locator('main').evaluate((main) => {
		const title = /** @type {HTMLElement} */ (main.querySelector('section > h2'));
		main.scrollTop += title.getBoundingClientRect().top - main.getBoundingClientRect().top + 20;
		return title.getBoundingClientRect().top - main.getBoundingClientRect().top;
	});
	expect(Math.abs(gap)).toBeLessThanOrEqual(1);
});

// GitLab Pages answers an unknown address with 404.html, a copy of /not-found/ (artist build).
/** @param {import('@playwright/test').Page} page */
const things = async (page) => JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? '{}')['@graph'].map((/** @type {any} */ t) => t['@type']);

test('each page says what it is to search engines', async ({ page }) => {
	await page.goto('/');
	expect(await things(page)).toEqual(['WebSite', 'Person']);
	await page.goto('/dates/');
	expect(await things(page)).toEqual(['ExhibitionEvent', 'MusicEvent']);
	await page.goto('/works/red-field/');
	expect(await things(page)).toEqual(['VisualArtwork', 'BreadcrumbList']);
	await page.goto('/music/');
	const seen = new Set();
	for (const link of await page.locator('[data-releases] > li > a').evaluateAll((l) => l.map((a) => /** @type {HTMLAnchorElement} */ (a).href))) {
		await page.goto(link);
		expect((await things(page))[1]).toBe('BreadcrumbList');
		const description = await page.locator('meta[name=description]').getAttribute('content');
		expect(description?.length).toBeLessThanOrEqual(161);
		expect(seen.has(description), `${link} has its own description`).toBe(false);
		seen.add(description);
	}
});

test('page data kept from before an update: the page loads again instead of failing', async ({ page }) => {
	await page.goto('/');
	await page.route('**/__data.json*', async (route) => {
		const response = await route.fetch();
		await route.fulfill({ response, body: (await response.text()).replaceAll('"groups":', '"before":') });
	});
	await page.getByRole('banner').getByRole('link', { name: 'Music' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Music');
	await expect(page.locator('[data-releases]').first()).toBeVisible();
});

test('the not-found page says so, and leads home', async ({ page }) => {
	await page.goto('/not-found/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page doesn’t exist.');
	await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
	await page.getByRole('link', { name: 'Back to the home page' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Example Artist');
});

test('the CMS and the files for robots are there', async ({ request }) => {
	const config = await (await request.get('/admin/config.js')).text();
	expect(config).toContain('"repo": "hwww/artist"');
	expect(config).toContain('"locales": [');
	expect(await (await request.get('/sitemap.xml')).text()).toContain('hreflang="de"');
	expect(await (await request.get('/llms.txt')).text()).toContain('# Example Artist');
});

// Sveltia is loaded from unpkg; the test edits a throwaway copy, in the browser.
test('the CMS opens without errors, and previews an entry as the site shows it', async ({ page }) => {
	/** @type {string[]} */
	const problems = [];
	page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/new version|sandbox/.test(m.text()) && problems.push(m.text()));
	page.on('pageerror', (e) => problems.push(e.message));
	await page.goto('/admin/?test=true');
	await page.getByRole('button', { name: 'Work with Test Repository' }).click();
	await page.goto('/admin/?test=true#/collections/records/new');
	await page.getByRole('textbox', { name: 'Title' }).fill('Night Songs');
	const preview = page.frameLocator('iframe.preview');
	await expect(preview.getByRole('heading', { level: 1 })).toHaveText('Night Songs');
	await expect(preview.getByRole('link', { name: 'Dates' })).toBeVisible();
	// In another language's tab: the same record (its title isn't translated), in that language's frame.
	await page.getByRole('radio', { name: 'German' }).first().click();
	await expect(preview.getByRole('heading', { level: 1 })).toHaveText('Night Songs');
	await expect(preview.getByRole('link', { name: 'Termine' })).toBeVisible();
	expect(problems).toEqual([]);
});

test('the player is not there until something plays', async ({ page }) => {
	await page.goto('/music/');
	await expect(page.locator('artist-player')).toHaveCount(0);
	await page.locator('main button[data-play]').first().click();
	await expect(page.locator('artist-player')).toBeVisible();
});

test('a play button written as HTML plays its entry of the queue, and says when it plays', async ({ page }) => {
	await page.goto('/music/first-light/');
	await page.waitForLoadState('networkidle');
	// As a site whose pages are its own HTML writes it: a link to the release, with the slug of its entry of the queue.
	await page.evaluate(() => {
		const a = Object.assign(document.createElement('a'), { href: 'https://soundcloud.com/x/first-light', textContent: 'Écouter' });
		a.setAttribute('role', 'button');
		a.setAttribute('data-artist-play', 'first-light');
		document.querySelector('main')?.append(a);
	});
	const button = page.getByRole('button', { name: 'Écouter' });
	await expect(page.locator('artist-player')).toHaveCount(0);
	await button.click();
	await expect(page).toHaveURL(/\/music\/first-light\/$/);
	const bar = page.getByRole('region', { name: 'Player' });
	await expect(bar).toContainText('First Light');
	await expect(button).toHaveAttribute('aria-pressed', 'true');
	await expect(button).toHaveAttribute('data-current', '');
	await button.click();
	await expect(button).toHaveAttribute('aria-pressed', 'false');
	await expect(bar.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
});

test('on a short screen, a player taller than its place can be scrolled from the keyboard', async ({ page }) => {
	await page.setViewportSize({ width: 812, height: 375 });
	await page.goto('/music/first-light/');
	await page.getByRole('button', { name: 'Play: First Light' }).click();
	const bar = page.getByRole('region', { name: 'Player' });
	await bar.getByRole('button', { name: 'Open player' }).click();
	const embed = page.locator('artist-embed');
	await expect(embed.locator('iframe')).toBeVisible();
	await expect.poll(() => embed.evaluate((e) => e.scrollHeight > e.clientHeight + 1)).toBe(true);
	await expect(embed).toHaveAttribute('tabindex', '0');
	expect(await qualityProblems(page)).toEqual([]);
});

test('the player closes with its ×: what played stops and is removed, the focus goes back, and Play brings it again', async ({ page }) => {
	await page.goto('/music/first-light/');
	const play = page.getByRole('button', { name: 'Play: First Light' });
	await play.click();
	const bar = page.getByRole('region', { name: 'Player' });
	await expect(page.locator('artist-embed iframe')).toHaveCount(1);
	await bar.getByRole('button', { name: 'Open player' }).click();
	await bar.getByRole('button', { name: 'Stop and close the player' }).click();
	await expect(page.locator('artist-player')).toHaveCount(0);
	await expect(page.locator('artist-embed iframe')).toHaveCount(0);
	await expect(play).toBeFocused();
	await expect(play).toHaveAttribute('aria-pressed', 'false');
	await play.click();
	await expect(bar.getByRole('button', { name: 'Pause' }).first()).toBeVisible();
	await expect(page.locator('artist-embed iframe')).toHaveCount(1);
	// From the keyboard too.
	await bar.getByRole('button', { name: 'Stop and close the player' }).focus();
	await page.keyboard.press('Enter');
	await expect(page.locator('artist-player')).toHaveCount(0);
});

test('the music page ends with the profiles that play as a whole, in the same player', async ({ page }) => {
	await page.goto('/music/');
	const profile = page.locator('main button[data-wide]').first();
	await expect(page.locator('artist-embed iframe')).toHaveCount(0);
	await profile.click();
	await expect(page.locator('artist-embed iframe')).toHaveAttribute('src', /spotify|soundcloud/);
});

test('a page opens at its top, and Back returns to where it was', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 500 });
	await page.goto('/music/');
	const scrolled = () => page.locator('main').evaluate((m) => m.scrollTop);
	await page.locator('main').evaluate((m) => m.scrollTo(0, 200));
	await page.locator('[data-releases] > li > a').last().evaluate((/** @type {HTMLElement} */ a) => a.click());
	await expect(page).toHaveURL(/\/music\/.+/);
	await expect.poll(scrolled).toBe(0);
	await page.goBack();
	await expect.poll(scrolled).toBe(200);
});

test.describe('with motion', () => {
	test.use({ contextOptions: { reducedMotion: 'no-preference' } });
	test('a page’s parts enter, then everything is there and still', async ({ page }) => {
		await page.goto('/');
		await page.getByRole('link', { name: 'Music', exact: true }).click();
		await expect(page).toHaveURL(/\/music\/$/);
		await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
		const hidden = await page.locator('artist-frame *').evaluateAll((all) => all.filter((e) => getComputedStyle(e).opacity !== '1' || getComputedStyle(e).translate !== 'none').map((e) => e.outerHTML.slice(0, 120)));
		expect(hidden).toEqual([]);
	});
	test('a photo’s blur is never animated (Firefox draws it with lines and dots), and is gone once it is there', async ({ page }) => {
		await page.goto('/works/');
		const imgs = page.locator('main img');
		await expect(imgs.first()).toBeVisible();
		const styles = await imgs.evaluateAll((all) => all.map((img) => ({ transition: getComputedStyle(img).transitionProperty, waiting: img.hasAttribute('data-waiting'), filter: getComputedStyle(img).filter })));
		for (const s of styles) expect(s.transition).not.toMatch(/filter|all/);
		for (const s of styles.filter((s) => !s.waiting)) expect(s.filter).toBe('none');
	});
});

test('two releases with the same address: each plays as itself, and next goes past them', async ({ page }) => {
	await page.goto('/music/');
	await page.getByRole('button', { name: 'Play: First Light' }).click();
	const bar = page.getByRole('region', { name: 'Player' });
	await bar.getByRole('button', { name: 'Open player' }).click();
	const current = bar.getByRole('region', { name: 'Queue' }).locator('li[aria-current]');
	await expect(current).toHaveText(/First Light/);
	await expect(page.getByRole('button', { name: 'Play: Encore' })).toBeVisible();
	for (const title of [/^\s*Encore/, /^\s*One Song\s*$/]) {
		await bar.getByRole('button', { name: 'Next' }).click();
		await expect(current).toHaveText(title);
	}
});

test('the legal pages are one tap away, on every page', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 568 });
	for (const path of ['/', '/music/', '/contact/']) {
		await page.goto(path);
		await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Legal notice' })).toBeInViewport();
	}
	await page.getByRole('contentinfo').getByRole('link', { name: 'Legal notice' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Legal notice');
});

test('the slideshow goes to the edges of the page, and moves with its buttons', async ({ page }) => {
	for (const width of [390, 1280, 2200]) {
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/music/?view=slides', { waitUntil: 'networkidle' });
		const list = page.locator('[data-view=slides]').first();
		const edges = await list.evaluate((l) => {
			const main = /** @type {HTMLElement} */ (l.closest('main'));
			const [a, b] = [l.getBoundingClientRect(), main.getBoundingClientRect()];
			const title = /** @type {HTMLElement} */ (main.querySelector('section > h2')).getBoundingClientRect();
			const slide = /** @type {HTMLElement} */ (l.firstElementChild).getBoundingClientRect();
			return { left: a.left - b.left - main.clientLeft, right: b.left + main.clientLeft + main.clientWidth - a.right, text: slide.left - title.left };
		});
		for (const gap of Object.values(edges)) expect(Math.abs(gap), JSON.stringify({ width, ...edges })).toBeLessThanOrEqual(1);
		expect(await page.locator('main').evaluate((m) => m.scrollWidth - m.clientWidth)).toBe(0);
	}
	await page.setViewportSize({ width: 390, height: 800 });
	const section = page.locator('main > section').filter({ has: page.getByRole('button', { name: 'Next' }) }).first();
	const list = section.locator('[data-view=slides]');
	await section.getByRole('button', { name: 'Next' }).click();
	await expect.poll(() => list.evaluate((l) => l.scrollLeft)).toBeGreaterThan(100);
	await section.getByRole('button', { name: 'Previous' }).click();
	await expect.poll(() => list.evaluate((l) => l.scrollLeft)).toBe(0);
});

test('a date becomes past on its own, in the visitor’s browser, without publishing again', async ({ page }) => {
	await page.goto('/dates/');
	const upcoming = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Upcoming dates' }) });
	await expect(upcoming.locator('[data-events] time')).toHaveText([/March 5\s–\s28, 2027/, 'June 21, 2027']);
	// An exhibition stays coming while it's on, until its last day.
	await page.clock.setFixedTime(new Date('2027-03-20T12:00:00'));
	await page.reload();
	await expect(upcoming.locator('[data-events] time').first()).toHaveAttribute('datetime', '2027-03-05');
	await page.clock.setFixedTime(new Date('2027-07-01T12:00:00'));
	await page.reload();
	await expect(page.getByRole('heading', { name: 'Upcoming dates' })).toHaveCount(0);
	const past = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Recent dates' }) });
	await expect(past.locator('[data-events] time').first()).toHaveAttribute('datetime', '2027-06-21');
	await page.goto('/');
	await expect(page.locator('main [data-events]')).toHaveCount(0);
});

test('a band’s musicians are on About, each leading to their page', async ({ page }) => {
	await page.goto('/fr/about/');
	await page.locator('[data-musicians]').getByRole('link', { name: 'Ana' }).click();
	await expect(page).toHaveURL(/\/fr\/musicians\/ana\/$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ana');
	await expect(page.getByText('Voix et guitare')).toBeVisible();
});

test('works: each piece at its own proportions, leading to its page, with its facts and its other pictures', async ({ page }) => {
	await page.goto('/works/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Works');
	await page.locator('[data-works]').getByRole('link', { name: /Red Field/ }).click();
	await expect(page).toHaveURL(/\/works\/red-field\/$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Red Field');
	await expect(page.locator('artist-artwork header p').first()).toHaveText('Painting · Oil on canvas · 80 × 55 cm · June 2024');
	await expect(page.getByRole('img', { name: 'A detail: the orange meets the red' })).toBeVisible();
	// In French, the translated facts.
	await page.goto('/fr/works/red-field/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Champ rouge');
	await expect(page.locator('artist-artwork header p').first()).toContainText('Peinture · Huile sur toile');
});

test('a work leads to the one before and the one after, by name, and back to all of them; ← → too', async ({ page }) => {
	await page.goto('/works/');
	const titles = await page.locator('main [data-works] > li').evaluateAll((l) => l.map((li) => li.querySelector('h2, strong')?.textContent?.trim() ?? ''));
	await page.locator('main [data-works] > li a').first().click();
	const way = page.getByRole('navigation', { name: 'Works' });
	await expect(way.getByRole('link', { name: `1 / ${titles.length}` })).toBeVisible();
	await expect(way.locator('a[rel=next]')).toContainText(titles[1]);
	await expect(way.locator('a[rel=prev]')).toContainText(titles.at(-1) ?? '');
	await page.keyboard.press('ArrowRight');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(titles[1]);
	await page.keyboard.press('ArrowLeft');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(titles[0]);
	await way.getByRole('link', { name: `1 / ${titles.length}` }).click();
	await expect(page).toHaveURL(/\/works\/$/);
});

test('press: what was written, newest first, each leading to the article, in the menu', async ({ page }) => {
	await page.goto('/fr/');
	await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Presse' }).click();
	await expect(page).toHaveURL(/\/fr\/reviews\/$/);
	const items = page.locator('[data-press] li');
	await expect(items).toHaveCount(2);
	await expect(items.first()).toContainText('A quiet record that stays with you');
	await expect(items.first().locator('q')).toHaveText('Des chansons qui prennent leur temps.');
	await expect(items.first().getByRole('link')).toHaveAttribute('href', 'https://example.org/a-quiet-record');
});
