// What a site can add to the package's look, in its own src/theme.js (passed to the layout):
//   Background: a component drawn behind the frame (nina gaia's pixel garden);
//   icons: its own icons, by provider id, as SVG markup ({ residentadvisor: '<svg …>…</svg>' });
//   views: its own component for a kind of page, given the same data as the package's ({ home: Wall }: J. Ballard's
//   works on a wall in 3D). The rest of the page (head, menu, player, the way on) stays the package's;
//   previews: for the CMS preview, a component per collection of the site's own (its src/cms.js), drawn in
//   the site's frame and given the entry's fields in the language being edited ({ offers: OfferPreview }).
// Its stylesheet is imported there too, after the package's, so it can change any token or rule.

/** @typedef {'home' | 'works' | 'artwork' | 'projects' | 'project' | 'musicians' | 'musician' | 'music' | 'release' | 'dates' | 'about' | 'contact' | 'page' | 'notfound'} View */
/** @typedef {{ Background?: import('svelte').Component, icons?: Record<string, string>, views?: Partial<Record<View, import('svelte').Component<{ data: any }>>>, previews?: Record<string, import('svelte').Component<{ fields: any, slug: string, data: any }>> }} Theme */
export {};
