/**
 * config/playwright.config.ts
 * Runs the authored Compression Docs against the native built-site preview.
 */

/*//////////////////////////////////////////////////
IMPORTS
//////////////////////////////////////////////////*/

// API
import { defineConfig } from '@playwright/test';
import { withResponsivePlaywright } from '@terra-symposium/reporting/viewports';
import { fileURLToPath } from 'node:url';

/*//////////////////////////////////////////////////
CONFIG
//////////////////////////////////////////////////*/

const port = 3011;
const baseURL = `http://127.0.0.1:${port}`;

export default withResponsivePlaywright(
	defineConfig({
		testDir: '../tests/docs',
		workers: 1,
		forbidOnly: true,
		projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
		reporter: [['list'], ['json', { outputFile: '../tests/results/docs-playwright.json' }]],
		expect: { timeout: 5000 },
		use: {
			baseURL,
			navigationTimeout: 5000,
			actionTimeout: 5000,
			trace: 'retain-on-failure',
		},
		webServer: {
			command: `pnpm exec docs preview --out dist/docs --host 127.0.0.1 --port ${port}`,
			cwd: fileURLToPath(new URL('../', import.meta.url)),
			env: { ASTRO_PREVIEW_BACKGROUND: '0' },
			url: baseURL,
			reuseExistingServer: false,
		},
	}),
	{
		viewportPolicy: 'all',
		outputDir: 'tests/results/docs-playwright-output',
		outputRoot: 'tests/results/docs-report',
		screenshotsDirectory: 'tests/results/docs-screenshots',
		screenshotOnlySlideshow: false,
		loadTesting: { enabled: true, defaultBudget: { warnMs: 2000, failMs: 5000 } },
	},
);
