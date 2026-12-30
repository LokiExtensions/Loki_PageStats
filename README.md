# Loki_PageStats

<!-- badges.specs.start -->
<div class="github-specs-badges">

![Magento version](https://img.shields.io/badge/Magento-2.4.6%20%7C%202.4.9-orange)
![PHP version](https://img.shields.io/badge/PHP-8.2%E2%80%938.5-777BB4)
![License](https://img.shields.io/badge/License-OSL--3.0-blue)
![Latest Version](https://img.shields.io/packagist/v/loki/magento2-page-stats)

</div>
<!-- badges.specs.end -->


**An opt-in developer overlay showing a browser-local snapshot of page statistics.**

### Installation
```bash
composer require loki/magento2-page-stats
bin/magento module:enable Loki_PageStats
bin/magento setup:upgrade
```

### Enable for a store view

The overlay is **disabled by default**, including after upgrading from versions that
displayed it automatically. Enable it only on a development or staging store view:

In Admin, use **Stores → Configuration → Advanced → Page Statistics → General**,
select the intended store-view scope, and enable **Enable Page Statistics**.
The administrator role needs the Page Statistics configuration permission.
Alternatively, use the CLI:

```bash
bin/magento config:set --scope=stores --scope-code=YOUR_STORE_CODE loki_page_stats/general/enabled 1
bin/magento cache:clean config layout block_html full_page
```

Set the same path to `0` to disable it. Store views inherit website/default values
unless overridden; avoid enabling it globally on a multi-store production installation.
Clear the listed caches after changing configuration so cached pages reflect the change.
Disabled pages contain neither the overlay nor its frontend assets.

### Reading the snapshot

The initial snapshot is taken after page load. **Refresh** takes another snapshot;
values do not update continuously. **Dismiss** removes the overlay for the current
page; reloading the page restores it if enabled. Both controls support keyboard use.

- Document body size uses navigation `decodedBodySize`: decoded document bytes,
  not transfer size, serialized DOM size, or total page weight.
- DOM complete uses navigation `domComplete`, in milliseconds from navigation start;
  it is not DOM interactive or a Web Vital.
- Element count is the current document's element count, including the overlay.
- Recorded event occurrences sum the browser's `eventCounts` values. This experimental
  API does not count every JavaScript event or registered listener.
- Script count and size describe recorded Resource Timing entries initiated as scripts.
  Inline scripts are excluded; modules, workers, fetch-loaded code, cache behavior,
  and a full/cleared timing buffer can limit what is recorded.
- Script sizes use decoded body bytes, not compressed network traffic. Cross-origin
  responses without `Timing-Allow-Origin` can hide sizes. Zero bytes do not reliably
  distinguish empty content from unavailable information; do not treat an unavailable
  or partial total as total page weight.

Unsupported or inaccessible APIs show an unavailable indication without suppressing
independent measurements. Byte units are bytes (`B`), not bits. Results vary by browser.

### Operations and privacy

Enabling this setting exposes the overlay to **every visitor of that store view**;
it is not administrator authorization. Do not enable it on a public production store
unless this exposure is intended. There is no collection endpoint, history, dashboard,
export, or persistent monitoring. Measurements stay in the current browser page.

The frontend uses same-origin static JS/CSS and does not require Alpine, RequireJS,
`unsafe-inline`, or `unsafe-eval`. Permit the site's static asset origin in the site's
CSP; when using a separate static asset host, that host must be allowed too. Follow
normal Magento static-content deployment procedures when installing/upgrading.

Acceptance scenarios are documented in [stories/page-snapshot.md](stories/page-snapshot.md).

### Test coverage

Integration tests exercise layout gating and store configuration inheritance.
Playwright tests cover Luma, Hyvä CSP, disabled output, keyboard controls, and
isolated browser API/lifecycle behavior under restrictive CSP.

Repeated storefront visits alone do not prove a full-page-cache hit. The additional
Playwright check selected by `PAGE_STATS_VERIFY_FPC_HIT=1` requires Magento's actual
`X-Magento-Cache-Debug: HIT` response header. Run it in a development test environment
with built-in full-page caching; production mode does not expose that debug header.

## Current status

<!-- badges.test.start -->
<div class="github-pipeline-badges">

![Static Tests](https://img.shields.io/github/actions/workflow/status/LokiExtensions/Loki_PageStats/static-tests.yml?label=static-tests)
![Unit Tests](https://img.shields.io/github/actions/workflow/status/LokiExtensions/Loki_PageStats/unit-tests.yml?label=unit-tests)
![Integration Tests](https://img.shields.io/github/actions/workflow/status/LokiExtensions/Loki_PageStats/integration-tests.yml?label=integration-tests)
![Playwright](https://img.shields.io/github/actions/workflow/status/LokiExtensions/Loki_PageStats/playwright.yml?label=playwright)
![DI Compilation](https://img.shields.io/github/actions/workflow/status/LokiExtensions/Loki_PageStats/compile.yml?label=compile)

</div>
<!-- badges.test.end -->
