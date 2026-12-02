/* Align initial fragment links below the sticky header. Each page-specific
   route positions its own destination. The browser restores history scroll. */
(() => {
  'use strict';

  const params = new URLSearchParams(location.search);
  const view = document.body.dataset.view;
  if (!location.hash || view === 'gikai' || document.body.classList.contains('v63-finance-page')
      || performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return;
  if ((view === 'projects' && params.has('project')) || (view === 'issues' && params.has('issue'))
      || (view === 'dashboard' && params.has('chart'))) return;

  function align() {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!target?.getClientRects().length || document.querySelector('dialog[open]')) return;
    target.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', align, { once: true });
  else align();
})();
