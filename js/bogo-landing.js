/* ==========================================================================
 * Buy-4-Get-2-Free landing page: hydrate EACH [data-bogo-product] block
 * independently (price, variant selector, working Add to Cart via the shared
 * cart) — the standard PDP JS only supports one product per page, so this
 * scopes everything per block. Also wires the per-product code copy buttons.
 * ========================================================================== */
(function () {
    'use strict';
    var API = 'https://web-production-a7a6.up.railway.app/api/v1';

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function fmtDate(d) {
        if (!d) return '';
        var parts = String(d).split('-');
        if (parts.length !== 3) return d;
        var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        var m = months[parseInt(parts[1], 10) - 1] || parts[1];
        return m + ' ' + parseInt(parts[2], 10) + ', ' + parts[0];
    }

    function sizeNum(s) {
        var m = /(\d+(?:\.\d+)?)/.exec(String(s || ''));
        return m ? parseFloat(m[1]) : 0;
    }

    /* ---- Per-product COA modal (shared element on the page) ---- */
    function openCoaModal(productName, labs) {
        var modal = document.getElementById('coa-modal');
        var list = document.getElementById('coa-modal-list');
        var title = document.getElementById('coa-modal-title');
        var sub = document.getElementById('coa-modal-sub');
        if (!modal || !list) return;

        if (title) title.textContent = 'Certificates of Analysis — ' + productName;

        var usable = (labs || []).filter(function (l) { return l && l.coa_url; });
        if (sub) {
            sub.textContent = usable.length
                ? usable.length + ' third-party lab report' + (usable.length === 1 ? '' : 's') + ' for ' + productName
                : 'No published lab reports yet.';
        }

        // Group by size (largest first), newest test date first within a size.
        usable.sort(function (a, b) {
            var sd = sizeNum(b.variant_size) - sizeNum(a.variant_size);
            if (sd !== 0) return sd;
            return String(b.test_date || '').localeCompare(String(a.test_date || ''));
        });

        if (!usable.length) {
            list.innerHTML = '<div class="coa-modal-empty">Lab reports for ' + esc(productName) +
                ' ship with every order and will appear here shortly.</div>';
        } else {
            list.innerHTML = usable.map(function (l) {
                var sub2 = [];
                if (l.batch_number) sub2.push('Batch ' + esc(l.batch_number));
                if (l.purity_percentage) sub2.push(esc(l.purity_percentage) + '% purity');
                if (l.testing_lab) sub2.push(esc(l.testing_lab));
                if (l.test_date) sub2.push(esc(fmtDate(l.test_date)));
                return '<div class="coa-row">' +
                    '<div class="coa-row-meta">' +
                    '<div class="coa-row-size">' + esc(l.variant_size || 'COA') +
                    (l.identity_confirmed ? '<span class="coa-verified">✓ Identity confirmed</span>' : '') +
                    '</div>' +
                    '<div class="coa-row-sub">' + sub2.join(' · ') + '</div>' +
                    '</div>' +
                    '<a class="coa-row-link" href="' + esc(l.coa_url) + '" target="_blank" rel="noopener">View COA ↗</a>' +
                    '</div>';
            }).join('');
        }

        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }

    function closeCoaModal() {
        var modal = document.getElementById('coa-modal');
        if (!modal) return;
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    }

    function hydrate(block) {
        var slug = block.dataset.bogoProduct;
        var priceEl = block.querySelector('.product-detail-price');
        var variants = block.querySelector('.product-variants');
        var addBtn = block.querySelector('.add-to-cart-btn');
        var nameEl = block.querySelector('.pdp-title');
        var imgEl = block.querySelector('.pdp-image img');
        var coaBtn = block.querySelector('[data-coa-btn]');
        if (coaBtn) coaBtn.style.display = 'none';

        fetch(API + '/products/' + slug + '/')
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (product) {
                if (!product) return;
                if (priceEl) priceEl.textContent = product.price_display || ('$' + parseFloat(product.price).toFixed(2));

                var labs = product.lab_results || [];
                if (coaBtn && labs.some(function (l) { return l && l.coa_url; })) {
                    var pName = nameEl ? nameEl.textContent.trim() : (product.name || slug);
                    coaBtn.style.display = '';
                    coaBtn.addEventListener('click', function () { openCoaModal(pName, labs); });
                }

                var active = (product.variants || []).filter(function (v) { return v.is_active; });
                if (variants && active.length) {
                    variants.innerHTML = active.map(function (v) {
                        return '<button class="variant-btn ' + (v.in_stock ? '' : 'out-of-stock') + '"' +
                            ' data-variant-id="' + v.id + '" data-price="' + v.price + '" data-size="' + v.size + '"' +
                            (v.in_stock ? '' : ' disabled') + '>' +
                            v.size + ' — $' + parseFloat(v.price).toFixed(0) +
                            (v.in_stock ? '' : '<span class="variant-oos">Out of Stock</span>') + '</button>';
                    }).join('');
                    var btns = variants.querySelectorAll('.variant-btn');
                    btns.forEach(function (b) {
                        b.addEventListener('click', function () {
                            btns.forEach(function (x) { x.classList.remove('active'); });
                            b.classList.add('active');
                            if (priceEl) priceEl.textContent = '$' + parseFloat(b.dataset.price).toFixed(2);
                        });
                    });
                    var first = variants.querySelector('.variant-btn:not([disabled])');
                    if (first) { first.click(); if (addBtn) addBtn.disabled = false; }
                }

                if (addBtn) {
                    addBtn.addEventListener('click', function () {
                        if (!window.ThirtyThreeCart) return;
                        var sel = variants ? variants.querySelector('.variant-btn.active') : null;
                        var name = nameEl ? nameEl.textContent.trim() : slug;
                        var img = imgEl ? imgEl.getAttribute('src') : null;
                        if (sel) {
                            window.ThirtyThreeCart.addToCart(slug, name, sel.dataset.variantId, sel.dataset.size, parseFloat(sel.dataset.price), img);
                        } else if (priceEl) {
                            window.ThirtyThreeCart.addToCart(slug, name, null, null, parseFloat(priceEl.textContent.replace('$', '')), img);
                        }
                    });
                }
            })
            .catch(function () {});
    }

    function wireCodeCopy() {
        document.querySelectorAll('.bogo-code').forEach(function (btn) {
            btn.addEventListener('click', function (e) {
                e.preventDefault();
                var code = btn.dataset.code;
                navigator.clipboard.writeText(code).then(function () {
                    var orig = btn.textContent;
                    btn.textContent = 'COPIED ✓';
                    btn.classList.add('copied');
                    setTimeout(function () { btn.textContent = orig; btn.classList.remove('copied'); }, 1500);
                }).catch(function () {});
            });
        });
    }

    function wireCoaModal() {
        var modal = document.getElementById('coa-modal');
        if (!modal) return;
        modal.addEventListener('click', function (e) {
            if (e.target === modal || (e.target.closest && e.target.closest('[data-coa-close]'))) {
                closeCoaModal();
            }
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && modal.classList.contains('open')) closeCoaModal();
        });
    }

    function init() {
        document.querySelectorAll('[data-bogo-product]').forEach(hydrate);
        wireCodeCopy();
        wireCoaModal();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
