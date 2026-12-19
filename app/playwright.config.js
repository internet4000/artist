import { defineConfig, devices } from '@playwright/test';

// The app as built for Cloudflare, served locally by its Worker runtime (vite preview).
export default defineConfig({
	testDir: 'e2e',
	use: { baseURL: 'http://127.0.0.1:4734', contextOptions: { reducedMotion: 'reduce' } },
	projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
	webServer: { command: 'npx vite preview --port 4734 --strictPort --host 127.0.0.1', port: 4734, reuseExistingServer: false },
});
