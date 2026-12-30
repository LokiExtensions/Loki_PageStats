# Opt-in, browser-local page snapshot

Date: 2026-12-29
Status: Accepted

## Context

The original always-visible overlay sampled after a fixed delay, confused DOM
interactive with DOM complete, and counted event types rather than occurrences.
Missing browser APIs could prevent unrelated measurements from rendering.

## Decision

Gate rendering using store-scoped configuration, disabled by default. Take one
snapshot after page load and allow explicit refresh and dismissal. Treat each browser
API independently, show unavailable values honestly, and describe Resource Timing
coverage rather than claiming total network or script weight.

Use translated, escaped server-rendered labels with external static JavaScript and
CSS, without a frontend framework or relaxed Content Security Policy. Keep all
measurements local to the current page; add no storage or collection endpoints.

## Consequences

Existing installations must explicitly enable the feature. Enabling a store exposes
it to all visitors, not only administrators. Configuration changes require clearing
configuration/layout/full-page caches. Browser support and timing visibility limit
comparability. This is a diagnostic snapshot, not continuous monitoring or a Web
Vitals measurement system.
