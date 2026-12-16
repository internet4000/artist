// What the preview's build (build.js) gives its modules.
declare const __ARTIST_PREVIEW__: unknown;
declare const __ARTIST_BASE__: string;
declare module 'virtual:artist-theme' {
	const theme: import('../theme.js').Theme;
	export default theme;
}
/** Sveltia CMS, loaded before the preview by /admin/. */
declare const CMS: {
	registerPreviewTemplate: (name: string, component: (props: any) => unknown) => void;
	registerPreviewStyle: (url: string) => void;
};

declare module 'virtual:artist-images' {
	const images: Record<string, import('../images.js').Image>;
	export default images;
}
