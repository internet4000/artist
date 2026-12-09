// What a site can add to the package's look, in its own src/theme.js (passed to the layout):
//   Background: a component drawn behind the frame (nina gaia's pixel garden);
//   icons: its own icons, by provider id, as SVG markup ({ residentadvisor: '<svg …>…</svg>' }).
// Its stylesheet is imported there too, after the package's, so it can change any token or rule.

/** @typedef {{ Background?: import('svelte').Component, icons?: Record<string, string> }} Theme */
export {};
