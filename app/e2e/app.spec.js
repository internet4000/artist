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
	await expect(page.getByLabel('Your handle')).toBeVisible();
	await page.goto('/@demo.test/');
	await expect(page.getByRole('button', { name: 'Follow' })).toBeVisible();
});

test('logging out forgets the account on this browser at once, even if its server never answers', async ({ page }) => {
	await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, () => {}); // Every other server: no answer, ever.
	await page.goto('/@demo.test/records.json'); // A plain file of the app: nothing there moves the page.
	await page.evaluate(() => {
		localStorage.setItem('artist:did', 'did:plc:someone');
		localStorage.setItem('artist:handle', 'someone.test');
		localStorage.setItem('@@atproto/oauth-client-browser(sub)', 'did:plc:someone');
	});
	await page.goto('/me/');
	const nav = page.getByRole('navigation', { name: 'App' });
	await expect(nav.getByRole('link', { name: '@someone.test' })).toBeVisible();
	await page.getByRole('button', { name: 'Log out' }).click();
	await expect(page).toHaveURL((url) => url.pathname === '/', { timeout: 5000 }); // Home, not /me/.
	await expect(nav.getByRole('link', { name: 'Log in' })).toBeVisible();
	expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('artist:') || k.includes('(sub)')))).toEqual([]);
});

test('the editor can be tried without an account: the example page, nothing saved', async ({ page }) => {
	await page.goto('/edit/?try');
	await page.getByRole('link', { name: /^Records/ }).click();
	await page.getByRole('link', { name: /First Light/ }).click();
	await expect(page).toHaveURL(/kind=work&key=first-light/);
	await page.getByLabel('Title *').first().fill('Renamed'); // The work's own title; then its tracks'.
	await expect(page.getByText('Not saved yet')).toBeVisible();
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByText('Nothing is saved while trying.')).toBeVisible();
	// A list of parts (the menu's sections) has each part's own fields, not one box.
	await page.getByRole('link', { name: 'Profile' }).click();
	const sections = page.getByRole('group', { name: /^Sections/ });
	await sections.getByRole('button', { name: 'Add' }).click();
	await expect(sections.getByLabel('Path', { exact: true }).last()).toBeVisible();
	await expect(sections.getByRole('textbox', { name: /^Sections \d/ })).toHaveCount(0);
	await page.goBack();
	// Back to the list, by the address.
	await page.goBack();
	await expect(page.getByRole('heading', { level: 1, name: 'Records' })).toBeVisible();
});

test('pictures are only images, from the app', async ({ request }) => {
	expect((await request.get('/@demo.test/blob/not-a-cid.jpg')).status()).toBe(404);
	expect((await request.get('/@demo.test/youtube/../../x.jpg')).status()).toBe(404);
});

test('the editor’s preview shows the page as it would be saved, and moves within itself', async ({ page }) => {
	/** @type {string[]} */
	const elsewhere = [];
	page.on('request', (r) => {
		if (!r.url().startsWith('http://127.0.0.1')) elsewhere.push(r.url());
	});
	const account = await (await page.request.get('/@demo.test/records.json')).json();
	await page.goto('/');
	// As the editor does: the frame says it is ready, then gets the account with what is being edited.
	await page.evaluate((account) => {
		const frame = document.createElement('iframe');
		frame.src = '/preview/';
		frame.title = 'Preview';
		frame.style.cssText = 'width: 100%; height: 40rem';
		const send = (/** @type {any} */ draft) => frame.contentWindow?.postMessage({ type: 'artist:draft', draft }, location.origin);
		addEventListener('message', (e) => {
			if (e.data?.type === 'artist:ready') send({ account, pictures: {}, focus: { type: 'profile', key: '' } });
		});
		/** @type {any} */ (window).send = send;
		document.body.append(frame);
	}, account);
	const preview = page.frameLocator('iframe[src="/preview/"]');
	await expect(preview.getByRole('heading', { level: 1 })).toHaveText('Example Artist');

	// A name typed, not saved: the preview has it.
	await page.evaluate((account) => /** @type {any} */ (window).send({ account: { ...account, profile: { ...account.profile, name: 'Renamed' } }, pictures: {}, focus: { type: 'profile', key: '' } }), account);
	await expect(preview.getByRole('heading', { level: 1 })).toHaveText('Renamed');

	// A work being edited: the preview opens its page.
	const work = account.records.work[0];
	const key = work.uri.split('/').pop();
	await page.evaluate(([account, key]) => /** @type {any} */ (window).send({ account, pictures: {}, focus: { type: 'work', key } }), [account, key]);
	await expect(preview.getByRole('heading', { level: 1 })).toHaveText(work.value.title);

	// Its links move within the preview, not out of it.
	await preview.getByRole('navigation').first().getByRole('link', { name: 'Music' }).click();
	await expect(preview.getByRole('link', { name: new RegExp(work.value.title) }).first()).toBeVisible();
	expect(page.url()).toMatch(/\/$/);
	await expect(page.locator('iframe[src="/preview/"]')).toBeVisible();
	expect(elsewhere).toEqual([]);
});
