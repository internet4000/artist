// What a site can add to the package's look, in its own src/theme.js (passed to the layout):
//   Background: a component drawn behind the frame (nina gaia's pixel garden);
//   icons: its own icons, by provider id, as SVG markup ({ residentadvisor: '<svg …>…</svg>' });
//   views: its own component for a kind of page, given the same data as the package's ({ home: Wall }: J. Ballard's
//   works on a wall in 3D; `offers` for the posters of what can be booked). The rest of the page (head, menu, player, the way on) stays the package's;
//   sizes: how wide a kind of picture is shown, when the site's CSS changes it ({ works: '100vw' }: one work per
//   screen), so the browser picks a copy of the right width (the package's are for its own layout);
//   Frame: its own frame around every page, instead of the package's name, menu, player and footer (Zicomobile's
//   sidebar and drawn logo). It gets { data, path, current(path) → boolean, page } and renders `page` in its <main>;
//   the package's Player is exported, for a frame that keeps it;
//   previews: for the CMS preview, a component per collection of the site's own (its src/cms.js), drawn in
//   the site's frame and given the entry's fields in the language being edited ({ gigs: GigPreview }).
// Its stylesheet is imported there too, after the package's, so it can change any token or rule.

/** @typedef {'home' | 'works' | 'artwork' | 'projects' | 'project' | 'musicians' | 'musician' | 'music' | 'release' | 'dates' | 'press' | 'about' | 'contact' | 'page' | 'notfound' | 'offers'} View */
/** @typedef {'works' | 'artwork' | 'pictures' | 'sequence' | 'projects' | 'project' | 'release' | 'releases' | 'home' | 'about' | 'musician' | 'media'} Place */
/** @typedef {{ data: import('./site.js').LayoutData, path: string, current: (path: string) => boolean, page: import('svelte').Snippet }} FrameProps */
/** @typedef {{ sizes?: Partial<Record<Place, string>>, Background?: import('svelte').Component, Frame?: import('svelte').Component<FrameProps>, icons?: Record<string, string>, views?: Partial<Record<View, import('svelte').Component<{ data: any }>>>, previews?: Record<string, import('svelte').Component<{ fields: any, slug: string, data: any }>> }} Theme */
export {};
