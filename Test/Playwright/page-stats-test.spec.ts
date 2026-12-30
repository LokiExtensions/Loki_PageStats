import {openTestPage} from '@loki/open-test-page';
import {test, expect} from '@loki/test';
import {configure, getStatValue, STATISTICS, THEMES} from './helpers/configure';

const verifyFpcHit = process.env.PAGE_STATS_VERIFY_FPC_HIT === '1';

for (const theme of THEMES) {
    test.describe(`Loki page stats (${theme})`, () => {
        test.beforeEach(async ({page}) => {
            await configure(page, {theme});
            await openTestPage(page);
        });

        test('should show a fixed box in the bottom right corner', async ({page}) => {
            const box = page.locator('.loki-page-stats');
            await expect(box).toBeVisible();
            await expect(box).toHaveCSS('position', 'fixed');

            const boundingBox = await box.boundingBox();
            const viewport = page.viewportSize();
            expect(boundingBox).not.toBeNull();
            expect(viewport).not.toBeNull();
            expect(boundingBox!.x + boundingBox!.width).toBeGreaterThan(viewport!.width - 50);
            expect(boundingBox!.y + boundingBox!.height).toBeGreaterThan(viewport!.height - 50);
        });

        test('should show all statistic labels', async ({page}) => {
            const labels = await page.locator('.loki-page-stats dt').allTextContents();
            expect(labels.map(label => label.trim())).toEqual(STATISTICS.map(statistic => statistic.label));
        });

        for (const statistic of STATISTICS) {
            test(`should fill in the statistic "${statistic.label}"`, async ({page}) => {
                await expect.poll(() => getStatValue(page, statistic.name)).toMatch(statistic.pattern);
            });
        }

        test('should count elements and scripts of the page', async ({page}) => {
            await expect.poll(() => getStatValue(page, 'element-count')).toMatch(/^\d+$/);

            const elementCount = parseInt(await getStatValue(page, 'element-count'), 10);
            const actualCount = await page.evaluate(() => document.getElementsByTagName('*').length);
            expect(elementCount).toBeGreaterThan(0);
            expect(elementCount).toBeLessThanOrEqual(actualCount);

            const scriptCount = parseInt(await getStatValue(page, 'script-count'), 10);
            expect(scriptCount).toBeGreaterThan(0);
        });

        test('refresh and dismiss work with keyboard focus', async ({page}) => {
            const box = page.getByRole('region', {name: 'Page statistics'});
            await expect(box.getByRole('status')).toHaveText('Snapshot ready');
            const refresh = box.getByRole('button', {name: 'Refresh snapshot'});
            await refresh.focus();
            await page.keyboard.press('Enter');
            await expect(box.getByRole('status')).toHaveText('Snapshot refreshed');
            await expect(refresh).toBeFocused();
            await page.keyboard.press('Tab');
            await page.keyboard.press('Space');
            await expect(box).toBeHidden();
            expect(await page.evaluate(() => document.activeElement?.closest('[data-loki-page-stats]'))).toBeNull();
        });

        test(verifyFpcHit
            ? 'initializes on a confirmed Magento full-page-cache HIT'
            : 'initializes on repeated storefront visits', async ({page}) => {
            const cacheResults: string[] = [];
            for (let visit = 0; visit < 3; visit++) {
                const response = await page.goto('/');
                expect(response).not.toBeNull();
                const cacheResult = await response!.headerValue('x-magento-cache-debug');
                cacheResults.push(cacheResult ?? 'debug header unavailable');
                const box = page.getByRole('region', {name: 'Page statistics'});
                await expect(box.getByRole('status')).toHaveText('Snapshot ready');
                await expect(box).toHaveCount(1);
                await expect(box.locator('#loki-page-stats-dom-complete')).toHaveText(/^\d+ ms$/);
                if (!verifyFpcHit || cacheResult === 'HIT') {
                    await box.getByRole('button', {name: 'Refresh snapshot'}).click();
                    await expect(box.getByRole('status')).toHaveText('Snapshot refreshed');
                    if (verifyFpcHit) {
                        break;
                    }
                }
            }
            if (verifyFpcHit) {
                expect(cacheResults, 'Requires enabled FPC and X-Magento-Cache-Debug (built-in cache: developer mode)')
                    .toContain('HIT');
            }
        });

        test('disabled configuration emits neither panel nor its assets', async ({page}) => {
            await configure(page, {theme, config: {'loki_page_stats/general/enabled': 0}});
            await page.goto('/');
            await expect(page.locator('[data-loki-page-stats]')).toHaveCount(0);
            await expect(page.locator('script[src*="Loki_PageStats"], link[href*="Loki_PageStats"]')).toHaveCount(0);
        });
    });
}
