(function () {
    'use strict';

    document.querySelectorAll('[data-loki-page-stats]').forEach(function (panel) {
        if (panel.dataset.initialized) {
            return;
        }
        panel.dataset.initialized = 'true';
        var refresh = panel.querySelector('[data-action="refresh"]');
        var status = panel.querySelector('[data-status]');
        var previousFocus = null;
        var dismissed = false;
        var unavailable = panel.dataset.unavailable;

        function set(name, value) {
            panel.querySelector('#loki-page-stats-' + name).textContent = String(value);
        }

        function positive(value) {
            return Number.isFinite(value) && value > 0;
        }

        function navigation() {
            set('body-size', unavailable);
            set('dom-complete', unavailable);
            try {
                var entry = window.performance.getEntriesByType('navigation')[0];
                if (!entry) {
                    return;
                }
                set('body-size', positive(entry.decodedBodySize)
                    ? entry.decodedBodySize + ' B' : panel.dataset.sizeUnavailable);
                set('dom-complete', positive(entry.domComplete) ? Math.round(entry.domComplete) + ' ms' : unavailable);
            } catch (error) {
                return;
            }
        }

        function resources() {
            set('script-count', unavailable);
            set('script-size', unavailable);
            try {
                var scripts = window.performance.getEntriesByType('resource').filter(function (entry) {
                    return entry.initiatorType === 'script';
                });
                var bytes = 0;
                var unknown = 0;
                scripts.forEach(function (entry) {
                    if (positive(entry.decodedBodySize)) {
                        bytes += entry.decodedBodySize;
                    } else {
                        unknown++;
                    }
                });
                set('script-count', scripts.length);
                set('script-size', unknown
                    ? panel.dataset.partial.replace('%1', String(bytes)).replace('%2', String(unknown))
                    : bytes + ' B');
            } catch (error) {
                return;
            }
        }

        function events() {
            set('events', unavailable);
            try {
                var counts = window.performance.eventCounts;
                if (!counts || typeof counts.forEach !== 'function') {
                    return;
                }
                var total = 0;
                counts.forEach(function (count) {
                    if (!Number.isFinite(count) || count < 0) {
                        throw new Error();
                    }
                    total += count;
                });
                set('events', total);
            } catch (error) {
                return;
            }
        }

        function snapshot(manual) {
            if (dismissed) {
                return;
            }
            set('element-count', document.getElementsByTagName('*').length);
            navigation();
            resources();
            events();
            refresh.disabled = false;
            status.textContent = manual ? panel.dataset.refreshed : panel.dataset.ready;
        }

        function rememberFocus(event) {
            if (!panel.contains(event.target)) {
                previousFocus = event.target;
            }
        }

        refresh.disabled = true;
        document.addEventListener('focusin', rememberFocus);
        refresh.addEventListener('click', function () {
            snapshot(true);
        });
        panel.querySelector('[data-action="dismiss"]').addEventListener('click', function () {
            var moveFocus = panel.contains(document.activeElement);
            dismissed = true;
            panel.hidden = true;
            document.removeEventListener('focusin', rememberFocus);
            if (!moveFocus) {
                return;
            }
            if (previousFocus && previousFocus.isConnected) {
                previousFocus.focus();
            }
            if (!previousFocus || document.activeElement !== previousFocus) {
                var target = document.querySelector('main') || document.body;
                var tabIndex = target.getAttribute('tabindex');
                target.setAttribute('tabindex', '-1');
                target.focus();
                if (tabIndex === null) {
                    target.removeAttribute('tabindex');
                } else {
                    target.setAttribute('tabindex', tabIndex);
                }
            }
        });

        function afterLoad() {
            window.setTimeout(function () {
                snapshot(false);
            }, 0);
        }

        if (document.readyState === 'complete') {
            afterLoad();
        } else {
            window.addEventListener('load', afterLoad, {once: true});
        }
    });
}());
