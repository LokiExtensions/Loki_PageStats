%title: Inspect an explicitly enabled page snapshot
%status: complete
---

**As a** storefront developer,  
**I want to** inspect a reliable, optional snapshot of browser page statistics,  
**So that** I can diagnose a page without adding continuous monitoring.

## Acceptance Criteria

### when-disabled-by-default

**Given** no explicit enablement,  
**When** a storefront page loads,  
**Then** neither the overlay nor its assets are rendered.

### when-enabled-for-one-store

**Given** one store view is enabled and another disabled,  
**When** each store renders a page, including a cached page,  
**Then** only the enabled store displays the overlay,  
**And** inherited values apply where there is no store override.

### when-page-load-completes

**Given** the overlay initializes before or after page load,  
**When** page loading has completed,  
**Then** one snapshot appears using DOM complete rather than DOM interactive,  
**And** event occurrences are summed rather than counting event types.

### when-browser-apis-are-unavailable

**Given** a navigation, resource, or event API is absent or throws,  
**When** a snapshot is taken,  
**Then** dependent values show an unavailable indication,  
**And** independent measurements still appear.

### when-resource-sizes-are-hidden

**Given** recorded script sizes are zero or inaccessible,  
**When** a snapshot is taken,  
**Then** the display does not claim an accurate total page weight,  
**And** labels distinguish decoded bytes from transferred bytes and bits.

### when-refresh-is-requested

**Given** the page has changed since the initial snapshot,  
**When** no refresh is requested,  
**Then** the displayed snapshot stays unchanged,  
**And** activating Refresh by keyboard updates the snapshot.

### when-dismiss-is-requested

**Given** keyboard focus is on the overlay,  
**When** Dismiss is activated,  
**Then** the overlay disappears without trapping keyboard focus,  
**And** the page remains usable.

### when-running-with-restrictive-csp

**Given** Luma, Hyvä CSP, or a standalone document with restrictive CSP,  
**When** permitted same-origin static assets load,  
**Then** snapshots and controls work without inline script execution or evaluation.
