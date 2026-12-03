/* Keep a swiped navigation row in place across document links, then align
   plain fragments after their content is available. */
(() => {
  'use strict';

  const backForward = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
  const key = 'abiko:nav-position';
  const sitePath = new URL('../../../', document.currentScript.src).pathname;
  const pagePath = pathname => pathname.replace(/\/index\.html$/, '/');

  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
    if (!backForward && saved?.path === pagePath(location.pathname) && Number.isFinite(saved.left)) {
      // This script precedes the header. A following sibling means the row
      // is complete. Keep the strip hidden if parsing pauses in the header.
      document.documentElement.dataset.navPending = '';
      const observer = new MutationObserver(() => {
        const header = document.getElementById('globalHeader');
        if (!header?.nextElementSibling) return;
        const nav = header.querySelector('.v37-mainnav');
        if (nav) nav.scrollLeft = saved.left;
        finish();
      });
      const finish = () => {
        observer.disconnect();
        delete document.documentElement.dataset.navPending;
      };
      observer.observe(document.body, { childList: true, subtree: true });
      document.addEventListener('DOMContentLoaded', finish, { once: true });
    }
  } catch {
    // Browsers can restrict tab storage.
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey
        || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    const left = document.querySelector('#globalHeader .v37-mainnav')?.scrollLeft;
    if (!left || !link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const next = new URL(link.href);
    if (next.origin !== location.origin || !next.pathname.startsWith(sitePath)
        || (next.pathname === location.pathname && next.search === location.search)) return;
    try {
      sessionStorage.setItem(key, JSON.stringify({ path: pagePath(next.pathname), left }));
    } catch {
      // The link still uses normal browser navigation.
    }
  });

  const params = new URLSearchParams(location.search);
  const view = document.body.dataset.view;
  if (!location.hash || view === 'gikai' || document.body.classList.contains('v63-finance-page') || backForward) return;
  if ((view === 'projects' && params.has('project')) || (view === 'issues' && params.has('issue'))
      || (view === 'dashboard' && params.has('chart'))) return;

  function align() {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!target?.getClientRects().length || document.querySelector('dialog[open]')) return;
    target.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(align), { once: true });
  }
  else align();
})();
