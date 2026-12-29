/* Ecolizer website — interactions (vanilla JS, no dependencies) */
(function () {
    'use strict';

    var doc = document;
    var root = doc.documentElement;
    var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function onReady(fn) {
        if (doc.readyState === 'loading') {
            doc.addEventListener('DOMContentLoaded', fn);
        } else {
            fn();
        }
    }

    onReady(function () {
        /* ---------- Header: scroll state ---------- */
        var header = doc.querySelector('.site-header');
        if (header) {
            var updateHeader = function () {
                header.classList.toggle('is-scrolled', window.scrollY > 12);
            };
            updateHeader();
            window.addEventListener('scroll', updateHeader, { passive: true });
        }

        /* ---------- Mobile navigation ---------- */
        var navToggle = doc.querySelector('.nav-toggle');
        var siteNav = doc.getElementById('site-nav');
        if (navToggle && siteNav) {
            var closeNav = function () {
                siteNav.classList.remove('is-open');
                navToggle.setAttribute('aria-expanded', 'false');
                doc.body.classList.remove('nav-open');
            };
            navToggle.addEventListener('click', function () {
                var isOpen = siteNav.classList.toggle('is-open');
                navToggle.setAttribute('aria-expanded', String(isOpen));
                doc.body.classList.toggle('nav-open', isOpen);
            });
            siteNav.addEventListener('click', function (e) {
                if (e.target.closest('a')) closeNav();
            });
            doc.addEventListener('keydown', function (e) {
                if (e.key === 'Escape') closeNav();
            });
            doc.addEventListener('click', function (e) {
                if (!siteNav.classList.contains('is-open')) return;
                if (!e.target.closest('.site-nav') && !e.target.closest('.nav-toggle')) closeNav();
            });
            window.addEventListener('resize', function () {
                if (window.innerWidth > 920) closeNav();
            });
        }

        /* ---------- Reveal on scroll ---------- */
        var revealEls = Array.prototype.slice.call(doc.querySelectorAll('[data-reveal]'));
        if (revealEls.length) {
            if (prefersReduced || !('IntersectionObserver' in window)) {
                revealEls.forEach(function (el) { el.classList.add('is-visible'); });
            } else {
                var revealObserver = new IntersectionObserver(function (entries) {
                    entries.forEach(function (entry) {
                        if (entry.isIntersecting) {
                            entry.target.classList.add('is-visible');
                            revealObserver.unobserve(entry.target);
                        }
                    });
                }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
                revealEls.forEach(function (el) { revealObserver.observe(el); });
            }
        }

        /* ---------- Animated counters ---------- */
        var counters = Array.prototype.slice.call(doc.querySelectorAll('[data-count]'));
        function formatNumber(value, format) {
            if (format === 'plain') return String(Math.round(value));
            try {
                return Math.round(value).toLocaleString('en-IN');
            } catch (e) {
                return String(Math.round(value));
            }
        }
        function runCounter(el) {
            var target = parseFloat(el.getAttribute('data-count'));
            if (isNaN(target)) return;
            if (prefersReduced) {
                el.textContent = formatNumber(target, el.getAttribute('data-format'));
                return;
            }
            var duration = 1500;
            var start = null;
            function tick(timestamp) {
                if (!start) start = timestamp;
                var progress = Math.min((timestamp - start) / duration, 1);
                var eased = 1 - Math.pow(1 - progress, 3);
                el.textContent = formatNumber(target * eased, el.getAttribute('data-format'));
                if (progress < 1) {
                    window.requestAnimationFrame(tick);
                } else {
                    el.textContent = formatNumber(target, el.getAttribute('data-format'));
                }
            }
            window.requestAnimationFrame(tick);
        }
        if (counters.length) {
            if (!('IntersectionObserver' in window) || prefersReduced) {
                counters.forEach(function (el) { runCounter(el); });
            } else {
                var countObserver = new IntersectionObserver(function (entries) {
                    entries.forEach(function (entry) {
                        if (entry.isIntersecting) {
                            runCounter(entry.target);
                            countObserver.unobserve(entry.target);
                        }
                    });
                }, { threshold: 0.4 });
                counters.forEach(function (el) { countObserver.observe(el); });
            }
        }

        /* ---------- Insights filter & search ---------- */
        var filterBar = doc.querySelector('[data-filter-bar]');
        if (filterBar) {
            var filterBtns = Array.prototype.slice.call(filterBar.querySelectorAll('.filter-btn'));
            var searchInput = filterBar.querySelector('#post-search');
            var posts = Array.prototype.slice.call(doc.querySelectorAll('[data-post]'));
            var emptyState = doc.querySelector('[data-empty-state]');
            var postGrid = doc.querySelector('[data-post-grid]');
            var currentFilter = 'all';

            function applyFilters() {
                var query = (searchInput && searchInput.value || '').trim().toLowerCase();
                var visible = 0;
                posts.forEach(function (post) {
                    var category = post.getAttribute('data-category') || '';
                    var title = (post.getAttribute('data-title') || '').toLowerCase();
                    var keywords = (post.getAttribute('data-keywords') || '').toLowerCase();
                    var matchesCategory = currentFilter === 'all' || category === currentFilter;
                    var matchesQuery = !query || title.indexOf(query) !== -1 || keywords.indexOf(query) !== -1;
                    var show = matchesCategory && matchesQuery;
                    post.classList.toggle('is-hidden', !show);
                    if (show) visible++;
                });
                if (emptyState) emptyState.classList.toggle('is-hidden', visible !== 0);
                if (postGrid) postGrid.setAttribute('data-visible', String(visible));
            }

            filterBtns.forEach(function (btn) {
                btn.addEventListener('click', function () {
                    currentFilter = btn.getAttribute('data-filter') || 'all';
                    filterBtns.forEach(function (b) {
                        var active = b === btn;
                        b.classList.toggle('is-active', active);
                        b.setAttribute('aria-pressed', String(active));
                    });
                    applyFilters();
                });
            });
            if (searchInput) {
                searchInput.addEventListener('input', applyFilters);
            }
            applyFilters();
        }

        /* ---------- Forms: lightweight submit feedback ---------- */
        Array.prototype.slice.call(doc.querySelectorAll('form[data-submit-form]')).forEach(function (form) {
            form.addEventListener('submit', function (e) {
                if (!form.checkValidity()) {
                    e.preventDefault();
                    if (form.reportValidity) form.reportValidity();
                    return;
                }
                var btn = form.querySelector('button[type="submit"]');
                if (btn) {
                    btn.disabled = true;
                    var original = btn.innerHTML;
                    btn.innerHTML = 'Sending…';
                    window.setTimeout(function () {
                        btn.disabled = false;
                        btn.innerHTML = original;
                    }, 8000);
                }
            });
        });

        /* ---------- Footer year ---------- */
        Array.prototype.slice.call(doc.querySelectorAll('[data-year]')).forEach(function (el) {
            el.textContent = String(new Date().getFullYear());
        });

        /* ---------- Current year in copyright ---------- */
        root.classList.add('js-ready');
    });
})();
