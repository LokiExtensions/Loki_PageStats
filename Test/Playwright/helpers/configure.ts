import {Page, request} from '@playwright/test';
import {bootstrapFormKey, postAction} from '@loki/helper/request';

export const THEMES = ['Magento/luma', 'Hyva/default-csp'];

export const STATISTICS = [
    {label: 'Document decoded size', name: 'body-size', pattern: /^(\d+ B|Unavailable.*)$/},
    {label: 'DOM complete', name: 'dom-complete', pattern: /^(\d+ ms|Unavailable)$/},
    {label: 'Elements found', name: 'element-count', pattern: /^\d+$/},
    {label: 'Recorded event occurrences', name: 'events', pattern: /^(\d+|Unavailable)$/},
    {label: 'Recorded external scripts', name: 'script-count', pattern: /^(\d+|Unavailable)$/},
    {label: 'Recorded script decoded size', name: 'script-size', pattern: /^(\d+ B(?: known; \d+ unknown)?|Unavailable)$/},
];

export async function configure(config: {theme?: string; config?: Record<string, unknown>}) {
    // A browser session would carry its own form_key cookie, which rejects a second setup request
    const client = await request.newContext({ignoreHTTPSErrors: true});
    try {
        const formKey = await bootstrapFormKey(client);
        await postAction(client, 'configure', {
            ...config,
            config: {'loki_page_stats/general/enabled': 1, ...config.config}
        }, formKey);
    } finally {
        await client.dispose();
    }
}

export async function getStatValue(page: Page, name: string): Promise<string> {
    return ((await page.locator('#loki-page-stats-' + name).textContent()) ?? '').trim();
}
