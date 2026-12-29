/* Rifthelm: which browser engine draws the page, for the few things that differ (index.html's dropdowns). WebKit
   (Rudolf OS's Lite desktop, Safari) and not Chromium, which also says AppleWebKit; ?webkit=1 or 0 says so by hand, for tests.
   GPL-2.0-or-later. */
(function (root) {
'use strict';
const isWebKit = (ua, search) => { const m = /[?&]webkit=([01])/.exec(search || ''); return m ? m[1] == '1' : /AppleWebKit/.test(ua || '') && !/Chrom(e|ium)|Edg|OPR/.test(ua || '') };
if (typeof module != 'undefined') module.exports = {isWebKit};
else { root.RiftEngine = {isWebKit}; if (isWebKit(navigator.userAgent, location.search)) document.documentElement.classList.add('webkit') }
})(typeof window != 'undefined' ? window : globalThis);
