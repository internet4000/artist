// This site's settings that are code. Everything else is content: src/content, edited at /admin/.
import { defineArtist } from '@internet4000/artist/config';

export default defineArtist({
	url: 'https://hwww.gitlab.io/artist',
	locales: ['en', 'es', 'fr', 'de'],
	// The demo shows every section the package has: works and press too (its press kit is a page, at /press/).
	sections: ['works', 'music', 'dates', 'press', 'about', 'contact'],
	paths: { press: 'reviews' },
	next: true,
	cms: { repo: 'hwww/artist' },
});
