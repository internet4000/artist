// The Worker that serves artist.internet4000.com. Cloudflare's tools read this file by this name (TypeScript is
// theirs; the rest of the repository is JavaScript). `bun run build` makes the Worker, `cf deploy --prebuilt` sends it.
import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
	// Internet4000's account, where internet4000.com is.
	accountId: '46bcc6e9a78b2e839068c0685143e1a2',
	worker: {
		name: 'artist-internet4000',
		compatibilityDate: '2026-12-01',
		// SvelteKit keeps each request's context with AsyncLocalStorage.
		compatibilityFlags: ['nodejs_als'],
		domains: ['artist.internet4000.com'],
		// No logs of visitors' requests are kept.
		observability: { enabled: false },
		env: { ASSETS: bindings.assets() },
	},
});
