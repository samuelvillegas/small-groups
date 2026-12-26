import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

// The sveltekit plugin resolves $env/dynamic/private, $env/static/private,
// etc. Needed so tests (e.g. the church-isolation suite, src/lib/server/db)
// can import server modules that use those aliases, same as the app itself.
export default defineConfig({
	plugins: [sveltekit()],
	test: {
		include: ['src/**/*.test.ts', 'tests/integration/**/*.test.ts'],
		environment: 'node'
	}
});
