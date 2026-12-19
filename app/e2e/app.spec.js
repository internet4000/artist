import { expect, test } from '@playwright/test';

test('a profile is a whole site under its handle, in its languages, asking no other site before Play', async ({ page }) => {
	/** @type {string[]} */
	const elsewhere = [];
	page.on('request', (r) => {
		if (!r.url().startsWith('http://127.0.0.1')) elsewhere.push(r.url());
	});
	await page.goto('/@demo.test/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Example Artist');
	await page.getByRole('navigation').first().getByRole('link', { name: 'Music' }).click();
	await expect(page).toHaveURL('/@demo.test/music/');
	await page.getByRole('link', { name: /First Light/ }).first().click();
	await expect(page).toHaveURL('/@demo.test/music/first-light/');
	await page.getByRole('link', { name: 'Français' }).click();
	await expect(page).toHaveURL('/@demo.test/fr/music/first-light/');
	await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
	expect(elsewhere).toEqual([]);
});

test('an unknown handle is a 404 that says so', async ({ page }) => {
	const response = await page.goto('/@nobody.invalid/');
	expect(response?.status()).toBe(404);
});

test('a handle is written one way: in small letters', async ({ page }) => {
	await page.goto('/@Demo.Test/music/');
	await expect(page).toHaveURL('/@demo.test/music/');
});

test('for agents: the guide, the record types, each profile in words and as data', async ({ request }) => {
	expect(await (await request.get('/llms.txt')).text()).toContain('com.internet4000.artist.work');
	const work = await (await request.get('/lexicons/com.internet4000.artist.work.json')).json();
	expect(work.id).toBe('com.internet4000.artist.work');
	expect(await (await request.get('/@demo.test/llms.txt')).text()).toContain('# Example Artist');
	const records = await (await request.get('/@demo.test/records.json')).json();
	expect(records.profile.name).toBe('Example Artist');
	expect(records.records.work.length).toBeGreaterThan(0);
});

test('the login describes the app, and may only write its own record types', async ({ request }) => {
	const metadata = await (await request.get('/client-metadata.json')).json();
	expect(metadata.client_id).toBe('http://127.0.0.1:4734/client-metadata.json');
	expect(metadata.scope.split(' ')).toEqual(expect.arrayContaining(['atproto', 'repo:com.internet4000.artist.work', 'blob:image/*']));
	expect(metadata.scope).not.toContain('transition:generic');
});

test('the editor and the feed ask to log in; a profile shows Follow', async ({ page }) => {
	await page.goto('/edit/');
	await expect(page.getByLabel('Your handle')).toBeVisible();
	await page.goto('/feed/');
	await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();
	await page.goto('/@demo.test/');
	await expect(page.getByRole('button', { name: 'Follow' })).toBeVisible();
});

test('pictures are only images, from the app', async ({ request }) => {
	expect((await request.get('/@demo.test/blob/not-a-cid.jpg')).status()).toBe(404);
	expect((await request.get('/@demo.test/youtube/../../x.jpg')).status()).toBe(404);
});
