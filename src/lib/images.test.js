import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterAll, expect, test } from 'vitest';
import { readImages } from './images.js';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'artist-'));
afterAll(() => fs.rmSync(root, { recursive: true }));

test('an image gets the widths below its own, and a blurred stand-in unless it is see-through', async () => {
	fs.mkdirSync(`${root}/media`);
	await sharp({ create: { width: 700, height: 350, channels: 3, background: 'teal' } }).jpeg().toFile(`${root}/media/My cover.jpg`);
	await sharp({ create: { width: 50, height: 50, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0.5 } } }).png().toFile(`${root}/media/logo.png`);
	fs.writeFileSync(`${root}/media/broken.jpg`, 'not an image');
	const images = await readImages(root);
	const cover = images['/media/My cover.jpg'];
	expect([cover.width, cover.height]).toEqual([700, 350]);
	expect(cover.sizes.map(([w]) => w)).toEqual([96, 192, 320, 480, 640, 700]);
	expect(cover.sizes[0][1]).toMatch(/^\/_img\/My-cover-[0-9a-f]{10}-96\.webp$/);
	expect(cover.blur).toMatch(/^data:image\/webp/);
	expect(images['/media/logo.png'].blur).toBe('');
	expect(images['/media/broken.jpg']).toBeUndefined();
});
