/* ==========================================================================
 * Holiday promo widget — floating bottom-right button + center modal.
 * Buy 2, Get 1 Free · code XMAS26 · click-to-copy.
 * Christmas themed. Self-contained: injects its own styles.
 * To remove after the season: set ENABLED = false (or delete the <script>).
 * ========================================================================== */
(function () {
    'use strict';

    // ===================== CONFIG =====================
    var ENABLED = true;
    var CODE = 'XMAS26';
    var SHOP_HREF = '/compounds/';
    // ==================================================
    if (!ENABLED) return;

    function init() {
        if (document.getElementById('xmas-fab')) return;

        var css = [
            /* floating button */
            '#xmas-fab{position:fixed;bottom:22px;right:22px;z-index:1000;display:flex;align-items:center;',
            'gap:9px;padding:12px 18px;border-radius:999px;cursor:pointer;font-family:inherit;',
            'background:linear-gradient(135deg,#c0202e,#8f1420);color:#fff;font-weight:700;font-size:0.9rem;',
            'border:1.5px solid rgba(231,200,119,0.75);box-shadow:0 6px 22px rgba(0,0,0,0.35);',
            'animation:xf-pulse 2.6s ease-in-out infinite;transition:transform .15s;}',
            '#xmas-fab:hover{transform:translateY(-2px);}',
            '#xmas-fab .xf-ico{font-size:1.15rem;line-height:1;}',
            '#xmas-fab .xf-txt b{color:#ffe08a;}',
            '@keyframes xf-pulse{0%,100%{box-shadow:0 6px 22px rgba(0,0,0,.35);}',
            '50%{box-shadow:0 6px 28px rgba(192,32,46,.5),0 0 0 4px rgba(231,200,119,.15);}}',
            '@media(max-width:600px){#xmas-fab{bottom:16px;right:16px;padding:11px 14px;font-size:0.8rem;gap:7px;}}',
            /* modal */
            '#xmas-modal{position:fixed;inset:0;z-index:1001;display:none;align-items:center;justify-content:center;',
            'background:rgba(8,10,8,0.62);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);padding:20px;}',
            '#xmas-modal.open{display:flex;}',
            '#xmas-modal .xm-card{position:relative;width:100%;max-width:400px;text-align:center;color:#f3ead6;',
            'background:linear-gradient(180deg,#1e1811,#14100a);border:1.5px solid #c69a3a;border-radius:16px;',
            'padding:30px 28px 26px;box-shadow:0 24px 70px rgba(0,0,0,0.55);animation:xm-in .2s ease;}',
            '@keyframes xm-in{from{transform:translateY(12px);opacity:0;}to{transform:none;opacity:1;}}',
            '#xmas-modal .xm-close{position:absolute;top:8px;right:14px;background:none;border:none;color:#9a9286;',
            'font-size:1.7rem;line-height:1;cursor:pointer;padding:4px;}',
            '#xmas-modal .xm-close:hover{color:#e7c877;}',
            '#xmas-modal .xm-ribbon{display:inline-block;font-size:.72rem;letter-spacing:2px;text-transform:uppercase;',
            'color:#e7c877;font-weight:700;margin-bottom:10px;}',
            '#xmas-modal .xm-h{font-family:Georgia,"Times New Roman",serif;font-size:1.9rem;font-weight:700;',
            'color:#fff;margin:0 0 10px;}',
            '#xmas-modal .xm-h .xm-free{color:#e7c877;}',
            '#xmas-modal .xm-sub{font-size:.92rem;line-height:1.55;color:#c7bda6;margin:0 0 20px;}',
            '#xmas-modal .xm-codelabel{font-size:.66rem;letter-spacing:1.5px;text-transform:uppercase;color:#9a8e6e;margin-bottom:8px;}',
            '#xmas-modal .xm-coderow{display:flex;align-items:stretch;gap:8px;justify-content:center;margin-bottom:18px;}',
            '#xmas-modal .xm-code{display:flex;align-items:center;padding:0 16px;border:2px dashed #c69a3a;border-radius:8px;',
            'font-family:Georgia,serif;font-size:1.25rem;font-weight:800;letter-spacing:3px;color:#e7c877;',
            'background:rgba(198,154,58,0.08);}',
            '#xmas-modal .xm-copy{border:none;border-radius:8px;padding:12px 16px;cursor:pointer;font-weight:700;',
            'font-size:.84rem;background:#c69a3a;color:#1a1408;transition:background .15s;font-family:inherit;white-space:nowrap;}',
            '#xmas-modal .xm-copy:hover{background:#e7c877;}',
            '#xmas-modal .xm-copy.ok{background:#2e9e5b;color:#fff;}',
            '#xmas-modal .xm-shop{display:inline-block;background:linear-gradient(135deg,#c0202e,#8f1420);color:#fff;',
            'text-decoration:none;font-weight:700;padding:12px 30px;border-radius:8px;font-size:.9rem;}',
            '#xmas-modal .xm-shop:hover{filter:brightness(1.08);}',
            '#xmas-modal .xm-fine{font-size:.72rem;color:#8a8270;margin:16px 0 0;}',
            '@media(max-width:430px){#xmas-modal .xm-card{padding:26px 20px;}',
            '#xmas-modal .xm-h{font-size:1.55rem;}',
            '#xmas-modal .xm-sub{font-size:.86rem;}',
            '#xmas-modal .xm-code{font-size:1.1rem;letter-spacing:2px;padding:0 12px;}',
            '#xmas-modal .xm-copy{padding:12px;font-size:.8rem;}}'
        ].join('');
        var style = document.createElement('style');
        style.textContent = css;
        document.head.appendChild(style);

        var fab = document.createElement('button');
        fab.id = 'xmas-fab';
        fab.type = 'button';
        fab.setAttribute('aria-label', 'Holiday offer: Buy 2 Get 1 Free');
        fab.innerHTML = '<span class="xf-ico">🎁</span>' +
            '<span class="xf-txt">Buy 2, Get 1 <b>Free</b></span>';
        document.body.appendChild(fab);

        var overlay = document.createElement('div');
        overlay.id = 'xmas-modal';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-label', 'Holiday offer');
        overlay.innerHTML =
            '<div class="xm-card">' +
                '<button class="xm-close" type="button" aria-label="Close">×</button>' +
                '<div class="xm-ribbon">🎄 Holiday Special</div>' +
                '<h3 class="xm-h">Buy 2, Get 1 <span class="xm-free">Free</span></h3>' +
                '<p class="xm-sub">Add any three research vials to your cart and the lowest-priced one is on us. ' +
                'Mix and match across the catalog, all December.</p>' +
                '<div class="xm-codelabel">Use code at checkout</div>' +
                '<div class="xm-coderow"><span class="xm-code">' + CODE + '</span>' +
                '<button class="xm-copy" type="button">Copy code</button></div>' +
                '<a class="xm-shop" href="' + SHOP_HREF + '">Shop the Catalog →</a>' +
                '<p class="xm-fine">Cannot be combined with other codes.</p>' +
            '</div>';
        document.body.appendChild(overlay);

        function openModal() { overlay.classList.add('open'); document.body.style.overflow = 'hidden'; }
        function closeModal() { overlay.classList.remove('open'); document.body.style.overflow = ''; }

        fab.addEventListener('click', openModal);
        overlay.addEventListener('click', function (e) { if (e.target === overlay) closeModal(); });
        overlay.querySelector('.xm-close').addEventListener('click', closeModal);
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

        var copyBtn = overlay.querySelector('.xm-copy');
        copyBtn.addEventListener('click', function () {
            function done() {
                var orig = copyBtn.textContent;
                copyBtn.textContent = 'Copied!';
                copyBtn.classList.add('ok');
                setTimeout(function () { copyBtn.textContent = orig; copyBtn.classList.remove('ok'); }, 1600);
            }
            function fallback() {
                var t = document.createElement('textarea');
                t.value = CODE; t.style.position = 'fixed'; t.style.opacity = '0';
                document.body.appendChild(t); t.select();
                try { document.execCommand('copy'); } catch (_) {}
                document.body.removeChild(t); done();
            }
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(CODE).then(done, fallback);
                } else { fallback(); }
            } catch (e) { fallback(); }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else { init(); }
})();
