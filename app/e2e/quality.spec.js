import { qualityTests } from '../../e2e/quality.js';

// savoir-faire's quality gate, on the app's pages and the demo profile.
qualityTests([
	{ name: 'home', path: '/' },
	{ name: 'editor', path: '/edit/' },
	{ name: 'editor, tried', path: '/edit/?try&kind=work&key=first-light' },
	{ name: 'feed', path: '/feed/' },
	{ name: 'you', path: '/me/' },
	{ name: 'profile', path: '/@demo.test/' },
	{ name: 'profile in French', path: '/@demo.test/fr/' },
	{ name: 'works', path: '/@demo.test/music/' },
	{ name: 'work', path: '/@demo.test/music/first-light/' },
]);
