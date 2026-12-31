/**
 * tests/docs/navigation.spec.ts
 * Exercises the published Compression Docs content, internal links, and native workspace controls.
 */

/*//////////////////////////////////////////////////
IMPORTS
//////////////////////////////////////////////////*/

// API
import { expect } from '@playwright/test';
import { loadTest as test } from '@terra-symposium/reporting/playwright';

// TYPES
import type { Page, Route } from '@playwright/test';

/*//////////////////////////////////////////////////
CONFIG
//////////////////////////////////////////////////*/

const authoredPages = [
	['/', 'Compression project'],
	['/assessment/', 'Assessment'],
	['/assessment/assignment/', 'Assignment overview and project brief'],
	['/assessment/assignment/brief/', 'Brief'],
	['/assessment/assignment/code-submission/', 'Code submission'],
	['/assessment/assignment/report-submission/', 'Report submission'],
	['/assessment/assignment/report-writing-scaffold/', 'Report writing scaffold'],
	['/assessment/project-specifications/business/', 'Business specification'],
	['/assessment/project-specifications/technical/', 'Technical proposal'],
	['/compression/', 'Get started'],
	['/compression/build-and-formats/', 'Build and formats'],
	['/compression/guide/file-handling/', 'File handling'],
	['/compression/guide/flowchart-export/', 'Processing flow diagram'],
	['/compression/guide/reference/', 'Reference and troubleshooting'],
	['/development/tests/', 'Processing test results'],
] as const;

/*//////////////////////////////////////////////////
HELPERS
//////////////////////////////////////////////////*/

/**
 * Loads the real authored route and waits for its native Astro workspace island to hydrate.
 *
 * @param page Native Docs browser page.
 * @param path Authored route to open.
 *
 * @return Nothing; fails if the actual workspace does not mount.
 */
async function openDoc(page: Page, path: string): Promise<void> {
	await page.goto(path);
	await expectWorkspaceReady(page);
}

/**
 * Waits for the interactive island before using links that hydration can replace.
 *
 * @param page Native Docs browser page.
 *
 * @return Nothing if the island and its event handlers are ready.
 */
async function expectWorkspaceReady(page: Page): Promise<void> {
	const island = page.locator('astro-island[component-export="DocsSiteIsland"]');
	await expect(island).toHaveCount(1);
	await expect(island).not.toHaveAttribute('ssr', '');
	await expect(page.locator('html')).toHaveAttribute('data-docs-search-ready', 'true');
}

/**
 * Reads the authored document's visible links as resolved absolute URLs.
 *
 * @param page Native Docs browser page.
 *
 * @return Unique authored link destinations.
 */
async function contentLinks(page: Page): Promise<string[]> {
	return page.locator('[data-docs-body-content] a[href]').evaluateAll(links => [...new Set(links.map(link => (link as HTMLAnchorElement).href))]);
}

/**
 * Checks the actual document width without masking local table scrolling.
 *
 * @param page Native Docs browser page.
 *
 * @return Nothing; fails if the document extends beyond its viewport.
 */
async function assertViewport(page: Page): Promise<void> {
	const vals = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
	expect(vals.scroll).toBeLessThanOrEqual(vals.client + 1);
}

/**
 * Verifies same-origin content targets and any fragment against the actual built HTML.
 *
 * @param page Native Docs browser page.
 * @param href Authored destination URL.
 *
 * @return Nothing; fails for missing internal resources or anchors.
 */
async function assertLocalLink(page: Page, href: string): Promise<void> {
	const url = new URL(href);
	if (url.origin !== new URL(page.url()).origin) return;
	const fragment = decodeURIComponent(url.hash.slice(1));
	url.hash = '';
	const res = await page.request.get(url.href, { maxRedirects: 0, timeout: 5000 });
	expect(res.ok(), `Local content link must resolve: ${href}`).toBeTruthy();
	if (!fragment) return;

	expect(
		await page.evaluate(
			data => {
				const doc = new DOMParser().parseFromString(data.html, 'text/html');
				return Boolean(doc.getElementById(data.fragment) || doc.getElementsByName(data.fragment).length);
			},
			{ html: await res.text(), fragment },
		),
		`Local fragment must exist: ${href}`,
	).toBeTruthy();
}

/*//////////////////////////////////////////////////
TESTS
//////////////////////////////////////////////////*/

test.beforeEach(async ({ page }) => {
	await page.route('**/*', async (route: Route) => {
		if (new URL(route.request().url()).origin === 'http://127.0.0.1:3011') await route.continue();
		else await route.abort('blockedbyclient');
	});
});

// The route fixtures are actual authored documents, not mock component pages.
for (const [path, title] of authoredPages) {
	test(`renders ${title} and validates its authored internal hyperlinks`, async ({ page }) => {
		await openDoc(page, path);
		await expect(page.locator('[data-docs-shell]').getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Documentation interface could not load' })).toBeHidden();
		await assertViewport(page);
		for (const href of await contentLinks(page)) await assertLocalLink(page, href);
	});
}

test('opens the Assessment overview through the authored home and assignment links', async ({ page, load }) => {
	await openDoc(page, '/');
	await load.measure('Open Assessment', async () => {
		await page.locator('[data-docs-body-content]').getByRole('link', { name: 'Assessment', exact: true }).click();
		await expect(page).toHaveURL(/\/assessment\/$/);
		await expectWorkspaceReady(page);
	});
	await load.measure('Open the actual assignment overview', async () => {
		await page.locator('[data-docs-body-content]').getByRole('link', { name: 'assignment overview and project brief', exact: true }).click();
		await expect(page).toHaveURL(/\/assessment\/assignment\/$/);
		await expect(page.getByRole('heading', { name: 'Assignment overview and project brief', level: 1 })).toBeVisible();
	});
});

test('opens File handling from the Compression guide and preserves the security caveat', async ({ page, load }) => {
	await openDoc(page, '/');
	await load.measure('Open the Compression guide', async () => {
		await page.locator('[data-docs-body-content]').getByRole('link', { name: 'Compression', exact: true }).click();
		await expect(page).toHaveURL(/\/compression\/$/);
		await expectWorkspaceReady(page);
	});
	await load.measure('Open File handling', async () => {
		await page.locator('[data-docs-body-content]').getByRole('link', { name: 'File handling', exact: true }).first().click();
		await expect(page).toHaveURL(/\/compression\/guide\/file-handling\/$/);
		await expect(page.getByRole('heading', { name: 'TCMP v1 container', level: 2 })).toBeVisible();
		await expect(page.getByText('Checksum is not authentication', { exact: true })).toBeVisible();
	});
});

test('points the guide README link to the actual public repository document', async ({ page }) => {
	await openDoc(page, '/compression/');
	await expect(page.locator('[data-docs-body-content]').getByRole('link', { name: 'README', exact: true })).toHaveAttribute('href', 'https://github.com/kaimacann/compression/blob/main/README.md');
});

test('finds File handling through the real documentation search', async ({ page, load }) => {
	await openDoc(page, '/');
	await load.measure('Open and query the Docs search', async () => {
		await expect(page.locator('html')).toHaveAttribute('data-docs-search-ready', 'true');
		await page.keyboard.press('ControlOrMeta+k');
		await expect(page.getByRole('dialog', { name: 'Search documentation' })).toBeVisible();
		await page.getByPlaceholder('Search documentation…').fill('File handling');
		await expect(page.getByRole('option').filter({ has: page.getByText('File handling', { exact: true }) })).toBeVisible();
	});
	await load.measure('Navigate the ranked search result', async () => {
		await page
			.getByRole('option')
			.filter({ has: page.getByText('File handling', { exact: true }) })
			.click();
		await expect(page).toHaveURL(/\/compression\/guide\/file-handling\/$/);
		await expect(page.getByRole('heading', { name: 'File handling', level: 1 })).toBeVisible();
	});
});

test('switches the actual read-only toolbar between View and Attachments', async ({ page, load }) => {
	await openDoc(page, '/assessment/assignment/brief/');
	const mode = page.getByRole('combobox', { name: 'Mode', exact: true });
	await load.measure('Open the Attachments view', async () => {
		await mode.click();
		await expect(page.getByRole('option', { name: 'Edit', exact: true })).toHaveCount(0);
		await page.getByRole('option', { name: 'Attachments', exact: true }).click();
		await expect(page.locator('[data-docs-shell]')).toHaveAttribute('data-docs-mode', 'attachments');
	});
	await load.measure('Return to View without altering existing content', async () => {
		await mode.click();
		await page.getByRole('option', { name: 'View', exact: true }).click();
		await expect(page.locator('[data-docs-shell]')).toHaveAttribute('data-docs-mode', 'view');
		await expect(page.getByRole('heading', { name: 'Brief', level: 1 })).toBeVisible();
	});
});

test('changes the real sidebar tree and opens its document', async ({ page, load }) => {
	await openDoc(page, '/');
	const tree = page.getByRole('combobox', { name: 'Tree', exact: true });
	if (!(await tree.isVisible())) await page.locator('button[data-sidebar="trigger"]').click();
	await load.measure('Choose the Compression tree', async () => {
		await tree.click();
		await page.getByRole('option', { name: 'Get started', exact: true }).click();
		await expect(tree).toContainText('Get started');
	});
	await load.measure('Open File handling from the selected tree', async () => {
		await page.locator('[data-docs-drop^="leaf:"] a[href="/compression/guide/file-handling/"]').click();
		await expect(page).toHaveURL(/\/compression\/guide\/file-handling\/$/);
		await expect(page.getByRole('heading', { name: 'File handling', level: 1 })).toBeVisible();
	});
});

test('renders the actual archive diagram with frame and encryption steps', async ({ page }) => {
	await openDoc(page, '/compression/guide/flowchart-export/');
	const diagram = page.locator('[data-docs-body-content]');
	await expect(diagram.getByText('Raw TCMP header + bytes', { exact: true })).toBeVisible();
	await expect(diagram.getByText('Huffman header + counts + bits', { exact: true })).toBeVisible();
	await expect(diagram.getByText('Encrypted CLI archive', { exact: true })).toBeVisible();
	await expect(diagram.getByText('Attempt to re-encrypt archive', { exact: true })).toBeVisible();
	await expect(diagram.getByText('Keep an independent archive copy', { exact: true })).toBeVisible();
	await assertViewport(page);
});
