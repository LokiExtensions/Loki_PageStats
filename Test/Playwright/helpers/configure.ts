import {expect, Page} from '@playwright/test';

export const THEMES = ['Magento/luma', 'Hyva/default-csp'];

export const STATISTICS = [
    {label: 'Document decoded size', name: 'body-size', pattern: /^(\d+ B|Unavailable.*)$/},
    {label: 'DOM complete', name: 'dom-complete', pattern: /^(\d+ ms|Unavailable)$/},
    {label: 'Elements found', name: 'element-count', pattern: /^\d+$/},
    {label: 'Recorded event occurrences', name: 'events', pattern: /^(\d+|Unavailable)$/},
    {label: 'Recorded external scripts', name: 'script-count', pattern: /^(\d+|Unavailable)$/},
    {label: 'Recorded script decoded size', name: 'script-size', pattern: /^(\d+ B(?: known; \d+ unknown)?|Unavailable)$/},
];

export async function configure(page: Page, config: {theme?: string; config?: Record<string, unknown>}) {
    const token = process.env.TEST_TOKEN;
    if (!token) {
        throw new Error('TEST_TOKEN is not set');
    }

    const response = await page.request.post(
        '/loki_functional_tests/index/configure?token=' + encodeURIComponent(token),
        {form: {config: JSON.stringify({
            ...config,
            config: {'loki_page_stats/general/enabled': 1, ...config.config}
        })}}
    );

    const body = await response.text();
    expect(response.status(), 'Configure response: ' + body).toBe(200);

    const data = JSON.parse(body);
    expect(data.error, 'Configure error').toBeUndefined();
    expect(data.result?.theme?.errors, 'Theme errors').toBeUndefined();
}

export async function getStatValue(page: Page, name: string): Promise<string> {
    return ((await page.locator('#loki-page-stats-' + name).textContent()) ?? '').trim();
}
