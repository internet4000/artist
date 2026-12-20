import { qualityTests } from './quality.js';

// savoir-faire's quality gate, on each kind of page.
qualityTests([
	{ name: 'home', path: '/' },
	{ name: 'music', path: '/music/' },
	{ name: 'music as a grid', path: '/music/?view=grid' },
	{ name: 'music as a slideshow', path: '/music/?view=slides' },
	{ name: 'release', path: '/music/first-light/' },
	{ name: 'works', path: '/works/' },
	{ name: 'artwork', path: '/works/red-field/' },
	{ name: 'dates', path: '/dates/' },
	{ name: 'press', path: '/reviews/' },
	{ name: 'about', path: '/fr/about/' },
	{ name: 'musician', path: '/musicians/ana/' },
	{ name: 'contact', path: '/contact/' },
	{ name: 'page', path: '/press/' },
	{ name: 'not found', path: '/not-found/' },
]);
