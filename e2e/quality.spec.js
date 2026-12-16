import { qualityTests } from './quality.js';

// savoir-faire's quality gate, on each kind of page.
qualityTests([
	{ name: 'home', path: '/' },
	{ name: 'music', path: '/music/' },
	{ name: 'music as a list', path: '/music/?view=list' },
	{ name: 'music as a slideshow', path: '/music/?view=slides' },
	{ name: 'release', path: '/music/first-light/' },
	{ name: 'dates', path: '/dates/' },
	{ name: 'about', path: '/fr/about/' },
	{ name: 'contact', path: '/contact/' },
	{ name: 'page', path: '/press/' },
	{ name: 'not found', path: '/not-found/' },
]);
