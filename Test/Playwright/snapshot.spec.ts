import {test, expect, Page} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

const root = resolve(__dirname, '../..');
const scriptPath = resolve(root, 'view/frontend/web/js/stats.js');
const script = readFileSync(scriptPath, 'utf8');
const css = readFileSync(resolve(root, 'view/frontend/web/css/stats.css'), 'utf8');
const metrics = ['body-size', 'dom-complete', 'element-count', 'events', 'script-count', 'script-size'];

async function open(page: Page, options: Record<string, unknown> = {}, hold?: Promise<void>) {
    await page.addInitScript((options) => {
        const state = {
            navigation: [{decodedBodySize: 2048, domComplete: 345, domInteractive: 123}],
            resource: [{initiatorType: 'script', decodedBodySize: 1024}],
            events: [2, 5],
            calls: {navigation: 0, resource: 0, events: 0},
            ...options
        };
        (window as any).statsState = state;
        Object.defineProperty(performance, 'getEntriesByType', {
            value: options.missingEntries ? undefined : (type: string) => {
                state.calls[type]++;
                if (options.throwApi === type) {
                    throw new Error('Unavailable');
                }
                return state[type];
            }
        });
        Object.defineProperty(performance, 'eventCounts', {get: () => {
            state.calls.events++;
            if (options.throwApi === 'events') {
                throw new Error('Unavailable');
            }
            return options.missingEvents ? undefined : new Map(state.events.map((n, i) => [String(i), n]));
        }});
        (window as any).violations = [];
        document.addEventListener('securitypolicyviolation', event => {
            (window as any).violations.push(event.violatedDirective);
        });
    }, options);
    await page.route('https://stats.test/**', async route => {
        const path = new URL(route.request().url()).pathname;
        if (path === '/stats.css') {
            await route.fulfill({contentType: 'text/css', body: css});
            return;
        }
        if (path === '/hold.js') {
            await hold;
            await route.fulfill({contentType: 'application/javascript', body: ''});
            return;
        }
        if (path === '/stats.js') {
            await route.fulfill({contentType: 'application/javascript', body: script});
            return;
        }
        await route.fulfill({
            contentType: 'text/html',
            headers: {'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'"},
            body: `<!doctype html><html lang="en"><title>Stats fixture</title><link rel="stylesheet" href="/stats.css"><body>
                <main tabindex="-1"><button id="outside">Outside</button></main>
                <section class="loki-page-stats" data-loki-page-stats data-unavailable="Unavailable"
                    data-size-unavailable="Unavailable (zero or hidden)" data-partial="%1 B known; %2 unknown"
                    data-ready="Snapshot ready" data-refreshed="Snapshot refreshed"
                    aria-label="Page statistics">
                    <dl>${metrics.map(name => `<dt>${name}</dt><dd id="loki-page-stats-${name}">Waiting for page load</dd>`).join('')}</dl>
                    <button type="button" data-action="refresh">Refresh snapshot</button>
                    <button type="button" data-action="dismiss">Dismiss statistics</button>
                    <p role="status" data-status>Waiting for page load</p>
                </section><script src="/stats.js"></script>${hold ? '<script async src="/hold.js"></script>' : ''}</body></html>`
        });
    });
    return page.goto('https://stats.test/', {waitUntil: hold ? 'domcontentloaded' : 'load'});
}

const value = (page: Page, name: string) => page.locator('#loki-page-stats-' + name);

test('waits for the real load event before reading metrics', async ({page}) => {
    let release!: () => void;
    const hold = new Promise<void>(resolve => { release = resolve; });
    await open(page, {}, hold);
    await expect(page.getByRole('status')).toHaveText('Waiting for page load');
    expect(await page.evaluate(() => (window as any).statsState.calls)).toEqual({navigation: 0, resource: 0, events: 0});
    release();
    await expect(page.getByRole('status')).toHaveText('Snapshot ready');
});

test('reports domComplete, summed occurrences and bytes under restrictive CSP', async ({page}) => {
    await open(page);
    await expect(value(page, 'dom-complete')).toHaveText('345 ms');
    await expect(value(page, 'events')).toHaveText('7');
    await expect(value(page, 'body-size')).toHaveText('2048 B');
    await expect(value(page, 'script-size')).toHaveText('1024 B');
    await expect(page.getByRole('region', {name: 'Page statistics'})).toHaveCSS('position', 'fixed');
    expect(await page.evaluate(() => (window as any).violations)).toEqual([]);
});

for (const api of ['navigation', 'resource', 'events']) {
    test(`isolates throwing ${api} API`, async ({page}) => {
        await open(page, {throwApi: api});
        await expect(value(page, api === 'navigation' ? 'body-size' : api === 'resource' ? 'script-count' : 'events'))
            .toHaveText('Unavailable');
        await expect(value(page, 'element-count')).toHaveText(/^\d+$/);
        if (api !== 'events') await expect(value(page, 'events')).toHaveText('7');
        if (api !== 'navigation') await expect(value(page, 'dom-complete')).toHaveText('345 ms');
        if (api !== 'resource') await expect(value(page, 'script-size')).toHaveText('1024 B');
    });
}

test('handles absent timing and event APIs independently', async ({page}) => {
    await open(page, {missingEntries: true, missingEvents: true});
    for (const name of ['body-size', 'dom-complete', 'events', 'script-count', 'script-size']) {
        await expect(value(page, name)).toHaveText('Unavailable');
    }
    await expect(value(page, 'element-count')).toHaveText(/^\d+$/);
});

test('absent events do not suppress available navigation or resources', async ({page}) => {
    await open(page, {missingEvents: true});
    await expect(value(page, 'events')).toHaveText('Unavailable');
    await expect(value(page, 'dom-complete')).toHaveText('345 ms');
    await expect(value(page, 'script-size')).toHaveText('1024 B');
});

test('absent timing entries do not suppress event occurrences', async ({page}) => {
    await open(page, {missingEntries: true});
    await expect(value(page, 'dom-complete')).toHaveText('Unavailable');
    await expect(value(page, 'script-size')).toHaveText('Unavailable');
    await expect(value(page, 'events')).toHaveText('7');
});

test('missing navigation entry does not suppress resources or event occurrences', async ({page}) => {
    await open(page, {navigation: []});
    await expect(value(page, 'body-size')).toHaveText('Unavailable');
    await expect(value(page, 'dom-complete')).toHaveText('Unavailable');
    await expect(value(page, 'script-count')).toHaveText('1');
    await expect(value(page, 'script-size')).toHaveText('1024 B');
    await expect(value(page, 'events')).toHaveText('7');
    await expect(value(page, 'element-count')).toHaveText(/^\d+$/);
});

test('identical cached HTML replay computes a fresh snapshot in each document', async ({page, context}) => {
    const first = await open(page);
    await expect(value(page, 'dom-complete')).toHaveText('345 ms');
    await expect(value(page, 'events')).toHaveText('7');
    await page.getByRole('button', {name: 'Dismiss statistics'}).click();

    const secondPage = await context.newPage();
    const second = await open(secondPage, {
        navigation: [{decodedBodySize: 4096, domComplete: 789, domInteractive: 123}],
        resource: [{initiatorType: 'script', decodedBodySize: 2048}],
        events: [11, 12]
    });
    expect(await second!.text()).toBe(await first!.text());
    await expect(secondPage.getByRole('region', {name: 'Page statistics'})).toBeVisible();
    await expect(secondPage.getByRole('status')).toHaveText('Snapshot ready');
    await expect(value(secondPage, 'body-size')).toHaveText('4096 B');
    await expect(value(secondPage, 'dom-complete')).toHaveText('789 ms');
    await expect(value(secondPage, 'script-size')).toHaveText('2048 B');
    await expect(value(secondPage, 'events')).toHaveText('23');
    await secondPage.close();
});

test('distinguishes no scripts and zero events from hidden byte sizes', async ({page}) => {
    await open(page, {navigation: [{decodedBodySize: 0, domComplete: 0}], resource: [], events: []});
    await expect(value(page, 'body-size')).toHaveText('Unavailable (zero or hidden)');
    await expect(value(page, 'dom-complete')).toHaveText('Unavailable');
    await expect(value(page, 'events')).toHaveText('0');
    await expect(value(page, 'script-count')).toHaveText('0');
    await expect(value(page, 'script-size')).toHaveText('0 B');
});

test('does not present hidden external script sizes as a complete total', async ({page}) => {
    await open(page, {resource: [
        {initiatorType: 'script', decodedBodySize: 1024},
        {initiatorType: 'script', decodedBodySize: 0},
        {initiatorType: 'css', decodedBodySize: 4096}
    ]});
    await expect(value(page, 'script-count')).toHaveText('2');
    await expect(value(page, 'script-size')).toHaveText('1024 B known; 1 unknown');
});

test('snapshots after load once, refreshes by keyboard and dismisses to page focus', async ({page}) => {
    await open(page);
    await expect(page.getByRole('status')).toHaveText('Snapshot ready');
    const calls = await page.evaluate(() => ({...(window as any).statsState.calls}));
    await page.evaluate(() => {
        (window as any).statsState.events = [19];
        document.body.append(document.createElement('aside'));
        window.dispatchEvent(new Event('load'));
        window.dispatchEvent(new Event('pageshow'));
    });
    await expect(value(page, 'events')).toHaveText('7');
    expect(await page.evaluate(() => (window as any).statsState.calls)).toEqual(calls);
    await page.getByRole('button', {name: 'Refresh snapshot'}).focus();
    await page.keyboard.press('Enter');
    await expect(value(page, 'events')).toHaveText('19');
    await expect(page.getByRole('button', {name: 'Refresh snapshot'})).toBeFocused();
    await expect(page.getByRole('status')).toHaveText('Snapshot refreshed');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    await expect(page.getByRole('region', {name: 'Page statistics'})).toBeHidden();
    await expect(page.locator('main')).toBeFocused();
});

test('dismiss restores the last focused page control', async ({page}) => {
    await open(page);
    await page.getByRole('button', {name: 'Outside'}).focus();
    await page.getByRole('button', {name: 'Dismiss statistics'}).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', {name: 'Outside'})).toBeFocused();
});

test('late asset execution initializes once on an already loaded document', async ({page}) => {
    await open(page);
    await expect(page.getByRole('status')).toHaveText('Snapshot ready');
    await page.evaluate(() => {
        const panel = document.querySelector('[data-loki-page-stats]')!;
        const replacement = panel.cloneNode(true) as HTMLElement;
        delete replacement.dataset.initialized;
        replacement.querySelector('[data-status]')!.textContent = 'Waiting for page load';
        panel.replaceWith(replacement);
        (window as any).statsState.events = [23];
    });
    await page.addScriptTag({url: 'https://stats.test/stats.js'});
    await expect(value(page, 'events')).toHaveText('23');
    await expect(page.getByRole('status')).toHaveText('Snapshot ready');
    const calls = await page.evaluate(() => ({...(window as any).statsState.calls}));
    await page.addScriptTag({url: 'https://stats.test/stats.js'});
    expect(await page.evaluate(() => (window as any).statsState.calls)).toEqual(calls);
});
