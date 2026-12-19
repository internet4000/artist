// This site's settings that are code. Everything else is content: src/content, edited at /admin/.
import { defineArtist } from '@internet4000/artist/config';

export default defineArtist({
	url: 'https://hwww.gitlab.io/artist',
	locales: ['en', 'es', 'fr', 'de'],
	next: true,
	cms: { repo: 'hwww/artist' },
});
