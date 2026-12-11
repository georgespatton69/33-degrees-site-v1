/**
 * 33 Degrees API Client
 * Connects static frontend to Django backend
 * Progressive enhancement — page works without API, JS updates dynamic elements
 */
(function() {
    'use strict';

    const API_BASE = window.THIRTY3_API_BASE || 'https://web-production-a7a6.up.railway.app/api/v1';
    // Future: swap to 'https://api.33degreesofhealing.com/api/v1' when custom domain is set up
    const CACHE_TTL = 5 * 60 * 1000;
    const cache = {};

    async function apiFetch(endpoint) {
        const url = `${API_BASE}/${endpoint}`;
        const now = Date.now();
        if (cache[url] && (now - cache[url].time) < CACHE_TTL) return cache[url].data;
        try {
            const res = await fetch(url);
            if (!res.ok) return null;
            const data = await res.json();
            cache[url] = { data, time: now };
            return data;
        } catch (e) {
            console.warn('33D API unreachable:', e.message);
            return null;
        }
    }

    // Extract product slug from a link href like "/products/bpc-157/" or legacy "products/bpc-157.html"
    function slugFromHref(href) {
        if (!href) return null;
        // Match clean URL format: /products/bpc-157/ or products/bpc-157/
        const cleanMatch = href.match(/products\/([^/]+)\/?$/);
        if (cleanMatch) return cleanMatch[1];
        // Legacy fallback: products/bpc-157.html
        const legacyMatch = href.match(/products\/([^.]+)\.html/);
        return legacyMatch ? legacyMatch[1] : null;
    }

    // ---- Per-product COA modal (shows ONLY the viewed product's COAs) ----

    function coaEsc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function coaFmtDate(d) {
        if (!d) return '';
        const p = String(d).split('-');
        if (p.length !== 3) return d;
        const m = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][parseInt(p[1], 10) - 1] || p[1];
        return m + ' ' + parseInt(p[2], 10) + ', ' + p[0];
    }
    function coaSizeNum(s) {
        const m = /(\d+(?:\.\d+)?)/.exec(String(s || ''));
        return m ? parseFloat(m[1]) : 0;
    }
    function ensureCoaModal() {
        if (document.getElementById('coa-modal')) return;
        const el = document.createElement('div');
        el.className = 'coa-modal';
        el.id = 'coa-modal';
        el.setAttribute('aria-hidden', 'true');
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        el.innerHTML =
            '<div class="coa-modal-card">' +
            '<div class="coa-modal-head"><div><h3 id="coa-modal-title">Certificates of Analysis</h3>' +
            '<p id="coa-modal-sub">Third-party lab results</p></div>' +
            '<button class="coa-modal-close" data-coa-close aria-label="Close">&times;</button></div>' +
            '<div class="coa-modal-list" id="coa-modal-list"></div></div>';
        document.body.appendChild(el);
        el.addEventListener('click', function (e) {
            if (e.target === el || (e.target.closest && e.target.closest('[data-coa-close]'))) closeCoaModal();
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && el.classList.contains('open')) closeCoaModal();
        });
    }
    function openCoaModal(productName, labs) {
        ensureCoaModal();
        const modal = document.getElementById('coa-modal');
        const list = document.getElementById('coa-modal-list');
        const title = document.getElementById('coa-modal-title');
        const sub = document.getElementById('coa-modal-sub');
        const usable = (labs || []).filter(l => l && l.coa_url);
        if (title) title.textContent = 'Certificates of Analysis — ' + productName;
        if (sub) sub.textContent = usable.length
            ? usable.length + ' third-party lab report' + (usable.length === 1 ? '' : 's') + ' for ' + productName
            : 'No published lab reports yet.';
        usable.sort((a, b) => {
            const sd = coaSizeNum(b.variant_size) - coaSizeNum(a.variant_size);
            return sd !== 0 ? sd : String(b.test_date || '').localeCompare(String(a.test_date || ''));
        });
        list.innerHTML = usable.map(l => {
            const parts = [];
            if (l.batch_number) parts.push('Batch ' + coaEsc(l.batch_number));
            if (l.purity_percentage) parts.push(coaEsc(l.purity_percentage) + '% purity');
            if (l.testing_lab) parts.push(coaEsc(l.testing_lab));
            if (l.test_date) parts.push(coaEsc(coaFmtDate(l.test_date)));
            return '<div class="coa-row"><div class="coa-row-meta">' +
                '<div class="coa-row-size">' + coaEsc(l.variant_size || 'COA') +
                (l.identity_confirmed ? '<span class="coa-verified">✓ Identity confirmed</span>' : '') + '</div>' +
                '<div class="coa-row-sub">' + parts.join(' · ') + '</div></div>' +
                '<a class="coa-row-link" href="' + coaEsc(l.coa_url) + '" target="_blank" rel="noopener">View COA ↗</a></div>';
        }).join('');
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }
    function closeCoaModal() {
        const modal = document.getElementById('coa-modal');
        if (!modal) return;
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    }

    // ---- Product Card Hydration (homepage + compounds page) ----

    async function hydrateProductCards() {
        const data = await apiFetch('products/?page_size=100');
        if (!data || !data.results) return;

        const products = {};
        data.results.forEach(p => { products[p.slug] = p; });

        // Compounds page — .cat-product cards
        document.querySelectorAll('.cat-product').forEach(card => {
            const link = card.querySelector('a[href*="products/"]');
            const slug = slugFromHref(link && link.getAttribute('href'));
            if (!slug || !products[slug]) return;
            const product = products[slug];

            // Update price
            const priceEl = card.querySelector('.cat-price');
            if (priceEl) {
                priceEl.textContent = product.price_display || `$${parseFloat(product.price).toFixed(0)}`;
            }

        });

        // Homepage — .product-card cards
        document.querySelectorAll('.product-card').forEach(card => {
            const link = card.querySelector('a[href*="products/"]');
            const slug = slugFromHref(link && link.getAttribute('href'));
            if (!slug || !products[slug]) return;
            const product = products[slug];

            const priceEl = card.querySelector('.product-price');
            if (priceEl) {
                priceEl.textContent = product.price_display || `$${parseFloat(product.price).toFixed(2)}`;
            }
        });

        // Homepage — .cat-product in storytelling sections
        document.querySelectorAll('.cat-section .cat-product').forEach(card => {
            const link = card.querySelector('a[href*="products/"]');
            const slug = slugFromHref(link && link.getAttribute('href'));
            if (!slug || !products[slug]) return;
            const product = products[slug];

            const priceEl = card.querySelector('.cat-price');
            if (priceEl) {
                priceEl.textContent = product.price_display || `$${parseFloat(product.price).toFixed(0)}`;
            }
        });

        // Homepage — .bundle-card in Popular Combos section
        document.querySelectorAll('.bundle-card').forEach(card => {
            const link = card.querySelector('a[href*="products/"]');
            const slug = slugFromHref(link && link.getAttribute('href'));
            if (!slug || !products[slug]) return;
            const product = products[slug];

            const priceEl = card.querySelector('.bundle-price');
            if (priceEl) {
                priceEl.textContent = product.price_display || `$${parseFloat(product.price).toFixed(2)}`;
            }
        });
    }

    // ---- Product Detail Page ----

    async function hydrateProductDetail() {
        // Detect product slug from URL: /products/bpc-157/
        const pathSlug = slugFromHref(window.location.pathname);
        const slugEl = document.querySelector('[data-product-detail]');
        const slug = (slugEl && slugEl.dataset.productDetail) || pathSlug;
        if (!slug) return;

        const product = await apiFetch(`products/${slug}/`);
        if (!product) return;

        // Update price
        const priceEl = document.querySelector('.product-detail-price');
        if (priceEl) {
            priceEl.textContent = product.price_display || `$${parseFloat(product.price).toFixed(2)}`;
        }

        // Render variant selector
        const variantContainer = document.querySelector('.product-variants');
        const variantImage = document.querySelector('img[data-variant-image]');
        if (variantContainer && product.variants.length > 0) {
            variantContainer.innerHTML = product.variants
                .filter(v => v.is_active)
                .map(v => `
                    <button class="variant-btn ${v.in_stock ? '' : 'out-of-stock'}"
                            data-variant-id="${v.id}"
                            data-price="${v.price}"
                            data-size="${v.size}"
                            ${v.in_stock ? '' : 'disabled'}>
                        ${v.size} — $${parseFloat(v.price).toFixed(0)}
                        ${v.in_stock ? '' : '<span class="variant-oos">Out of Stock</span>'}
                    </button>
                `).join('');

            variantContainer.querySelectorAll('.variant-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    variantContainer.querySelectorAll('.variant-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    if (priceEl) priceEl.textContent = `$${parseFloat(btn.dataset.price).toFixed(2)}`;
                    // Swap product image based on selected variant size
                    if (variantImage && btn.dataset.size) {
                        const size = btn.dataset.size.replace(/\s+/g, '').toLowerCase();
                        const newSrc = variantImage.getAttribute('data-size-' + size);
                        if (newSrc) variantImage.src = newSrc;
                    }
                });
            });

            const firstAvailable = variantContainer.querySelector('.variant-btn:not([disabled])');
            if (firstAvailable) firstAvailable.click();
        }

        // Show a per-product "View COA" button only when this product has published COAs.
        // Opens a modal listing ONLY this product's reports (not the sitewide lab-testing page).
        const labContainer = document.querySelector('.product-lab-results');
        const productCoas = (product.lab_results || []).filter(l => l && l.coa_url);
        if (labContainer && productCoas.length > 0) {
            ensureCoaModal();
            labContainer.innerHTML =
                '<button class="coa-btn" type="button" data-open-coa>' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
                '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>' +
                '<polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/></svg> View COA</button>';
            const pName = product.name || slug;
            const btn = labContainer.querySelector('[data-open-coa]');
            if (btn) btn.addEventListener('click', () => openCoaModal(pName, productCoas));
        }
    }

    // ---- Lab Results Page ----

    async function hydrateLabResults() {
        const container = document.querySelector('#lab-results-grid');
        if (!container) return;

        const data = await apiFetch('lab-results/?page_size=100');
        if (!data || !data.results || data.results.length === 0) {
            container.innerHTML = '<p class="no-results">No published lab results yet.</p>';
            return;
        }

        container.innerHTML = data.results.map(lr => `
            <div class="lab-card">
                <div class="lab-card-header">
                    <h3>${lr.product_name}${lr.variant_size ? ` ${lr.variant_size}` : ''}</h3>
                    <span class="lab-card-batch">Batch: ${lr.batch_number}</span>
                </div>
                <div class="lab-card-body">
                    <div class="lab-card-stat">
                        <span class="lab-card-label">Purity</span>
                        <span class="lab-card-value">${lr.purity_percentage}%</span>
                    </div>
                    <div class="lab-card-stat">
                        <span class="lab-card-label">Identity</span>
                        <span class="lab-card-value">${lr.identity_confirmed ? 'Confirmed' : 'Pending'}</span>
                    </div>
                    <div class="lab-card-stat">
                        <span class="lab-card-label">Lab</span>
                        <span class="lab-card-value">${lr.testing_lab}</span>
                    </div>
                    <div class="lab-card-stat">
                        <span class="lab-card-label">Test Date</span>
                        <span class="lab-card-value">${lr.test_date}</span>
                    </div>
                </div>
                ${lr.coa_url ? `<a href="${lr.coa_url}" target="_blank" class="btn btn-outline lab-card-coa">Download COA</a>` : ''}
            </div>
        `).join('');
    }

    // ---- Initialize ----

    document.addEventListener('DOMContentLoaded', () => {
        hydrateProductCards();
        hydrateProductDetail();
        hydrateLabResults();
    });

    window.ThirtyThreeAPI = { apiFetch, hydrateProductCards, hydrateProductDetail, hydrateLabResults };
})();
