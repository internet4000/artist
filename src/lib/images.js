// The images artists upload (static/media), made ready for the web: several widths in WebP, so a phone
// downloads a small one, and a tiny one, inlined, shown blurred until the real one is there. Made while
// building, and on request in `vite dev`; never in the repository. Img.svelte uses them.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = 'static';
const CACHE = 'node_modules/.cache/artist-images';
/** Where they're served, beside /media. */
const FOLDER = '/_img';
const WIDTHS = [96, 192, 320, 480, 640, 960, 1280, 1920];

/** @typedef {{ width: number, height: number, blur: string, sizes: [width: number, url: string][] }} Image */

/** One image: its size, its blurred stand-in, and the addresses of its widths. Read once per content, then kept
 * beside its widths (node_modules/.cache): a build reads only the images that are new or changed. */
async function read(/** @type {string} */ src, root = ROOT) {
	const bytes = fs.readFileSync(root + src);
	// The content's hash is in the address: a replaced image is never the browser's old one.
	const hash = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 10);
	const name = path.basename(src, path.extname(src)).replace(/[^\w-]+/g, '-');
	const known = path.join(CACHE, `${name}-${hash}.json`);
	if (fs.existsSync(known)) return /** @type {Image} */ (JSON.parse(fs.readFileSync(known, 'utf8')));
	// Phones' photos say in their metadata which way is up: turned a quarter, width and height swap.
	const meta = await sharp(bytes).metadata();
	const turned = (meta.orientation ?? 1) >= 5;
	const width = /** @type {number} */ (turned ? meta.height : meta.width);
	const height = /** @type {number} */ (turned ? meta.width : meta.height);
	const { isOpaque } = await sharp(bytes).stats();
	const tiny = isOpaque ? await sharp(bytes).autoOrient().resize(16).webp({ quality: 40 }).toBuffer() : null;
	const widths = [...WIDTHS.filter((w) => w < width), Math.min(width, 2400)];
	const image = /** @type {Image} */ ({
		width,
		height,
		// Behind a see-through image it would stay visible: none there.
		blur: tiny ? `data:image/webp;base64,${tiny.toString('base64')}` : '',
		sizes: widths.map((w) => [w, `${FOLDER}/${name}-${hash}-${w}.webp`]),
	});
	fs.mkdirSync(CACHE, { recursive: true });
	fs.writeFileSync(`${known}.part`, JSON.stringify(image));
	fs.renameSync(`${known}.part`, known);
	return image;
}

/** Every image of the site, by its address (/media/…). */
export async function readImages(root = ROOT) {
	/** @type {Record<string, Image>} */
	const images = {};
	if (!fs.existsSync(`${root}/media`)) return images;
	for (const file of fs.globSync(`${root}/media/**/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG}`).sort()) {
		const src = `/${path.relative(root, file).split(path.sep).join('/')}`;
		try {
			images[src] = await read(src, root);
		} catch (e) {
			// Shown as it is.
			console.warn(`artist: ${src}: not resized (${/** @type {Error} */ (e).message}).`);
		}
	}
	return images;
}

/** One width of an image, made once, then kept in node_modules/.cache. */
async function make(/** @type {string} */ src, /** @type {number} */ width, /** @type {string} */ url) {
	const file = path.join(CACHE, path.basename(url));
	if (!fs.existsSync(file)) {
		fs.mkdirSync(CACHE, { recursive: true });
		await sharp(ROOT + src).autoOrient().resize(width).webp({ quality: 80 }).toFile(`${file}.part`);
		fs.renameSync(`${file}.part`, file);
	}
	return file;
}

/** Writes every width into the built site. */
export async function writeImages(/** @type {string[]} */ folders) {
	let count = 0;
	for (const [src, { sizes }] of Object.entries(await readImages()))
		for (const [width, url] of sizes) {
			const file = await make(src, width, url);
			for (const folder of folders) {
				fs.mkdirSync(folder + FOLDER, { recursive: true });
				fs.copyFileSync(file, folder + url);
			}
			count++;
		}
	return count;
}

/** The Vite plugin: `virtual:artist-images` is the list, and `vite dev` makes the widths it's asked for. */
export function images() {
	const id = 'virtual:artist-images';
	/** @type {ReturnType<typeof readImages> | undefined} */
	let list;
	return /** @type {import('vite').Plugin} */ ({
		name: 'artist-images',
		resolveId: (/** @type {string} */ source) => (source === id ? `\0${id}` : undefined),
		async load(/** @type {string} */ source) {
			if (source === `\0${id}`) return `export default ${JSON.stringify(await (list ??= readImages()))}`;
		},
		configureServer(server) {
			server.middlewares.use(async (request, response, next) => {
				const url = request.url?.split('?')[0] ?? '';
				if (!url.includes(`${FOLDER}/`)) return next();
				for (const [src, { sizes }] of Object.entries(await (list ??= readImages()))) {
					const found = sizes.find(([, u]) => url.endsWith(u));
					if (!found) continue;
					response.setHeader('content-type', 'image/webp');
					return fs.createReadStream(await make(src, ...found)).pipe(response);
				}
				next();
			});
		},
	});
}
