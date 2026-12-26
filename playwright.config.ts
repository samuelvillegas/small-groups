import { defineConfig, devices } from '@playwright/test';
import { MOCK_RESEND_BASE_URL, MOCK_RESEND_PORT } from './tests/e2e/mock-resend.js';

export default defineConfig({
	testDir: 'tests/e2e',
	globalSetup: './tests/e2e/global-setup.ts',
	// M0-27 (log in with a code) shares a single Postgres row + Better Auth
	// rate-limit bucket across tests and projects; run strictly one at a time
	// rather than teach every spec to tolerate concurrent runs.
	fullyParallel: false,
	workers: 1,
	webServer: [
		{
			// Stands in for Resend (doc 06 §1: "login with a code, Resend
			// mocked") — see tests/e2e/mock-resend-server.ts.
			command: 'tsx tests/e2e/mock-resend-server.ts',
			port: MOCK_RESEND_PORT,
			reuseExistingServer: !process.env.CI
		},
		{
			// `node build` (the real adapter-node production server), not
			// `vite preview`: a login needs `$env/dynamic/private` (DATABASE
			// access, Better Auth's baseURL/secret), and `vite preview` doesn't
			// wire that in at all in this project's current
			// @sveltejs/kit + @sveltejs/adapter-node combination — see the
			// comment in src/lib/server/db/index.ts. `node build` is also what
			// actually runs in production, so this is the more faithful check.
			command: 'npm run build && npm run start',
			port: 4173,
			reuseExistingServer: !process.env.CI,
			env: { RESEND_BASE_URL: MOCK_RESEND_BASE_URL, PORT: '4173' }
		}
	],
	use: {
		baseURL: 'http://localhost:4173'
	},
	projects: [
		// Chromium-based for both: CI only installs chromium
		// (`npx playwright install --with-deps chromium`).
		{ name: 'Mobile', use: { ...devices['Pixel 7'] } },
		{ name: 'Desktop', use: { ...devices['Desktop Chrome'] } }
	]
});
