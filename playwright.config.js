import { defineConfig, devices } from '@playwright/test';

// The browser tests run on the built demo site (bun run build first).
export default defineConfig({
	testDir: 'e2e',
	use: { baseURL: 'http://localhost:4631' },
	projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
	webServer: { command: 'bunx vite preview --port 4631 --strictPort', port: 4631, reuseExistingServer: false },
});
