// $app/paths, for the CMS preview: the site's addresses, and the images the editor just added.
/* global __ARTIST_BASE__ */
const base = /** @type {string} */ (__ARTIST_BASE__);

/** Set by the preview on each render: Sveltia's getAsset, for images not saved yet. */
export const assets = { find: /** @type {(src: string) => string | undefined} */ (() => undefined) };

export const resolve = (/** @type {string} */ path) => `${base}${path.startsWith('/') ? path : `/${path}`}`;
export const asset = (/** @type {string} */ src) => assets.find(src) ?? `${base}${src}`;
