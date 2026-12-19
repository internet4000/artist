// This site's settings that are code. Everything else is content: src/content, edited at /admin/.
import { defineArtist } from '@internet4000/artist/config';

export default defineArtist({
	url: 'https://hwww.gitlab.io/artist',
	locales: ['en', 'es', 'fr', 'de'],
	// The demo shows every section the package has: works too.
	sections: ['works', 'music', 'dates', 'about', 'contact'],
	next: true,
	cms: { repo: 'hwww/artist' },
});
