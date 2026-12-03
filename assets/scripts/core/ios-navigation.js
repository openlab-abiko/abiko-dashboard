/* Keep Chrome for iOS in the same outer document while an internal page opens. */
(() => {
  'use strict';

  if (window !== window.top) {
    const frame = window.frameElement;
    if (frame?.classList.contains('abiko-page-frame')) {
      document.addEventListener('DOMContentLoaded', () => frame.dispatchEvent(new Event('abiko-page-ready')), { once: true });
    }
    return;
  }

  const nav = window.navigation;
  if (!/\bCriOS\//.test(navigator.userAgent) || !nav
      || !matchMedia('(max-width: 740px)').matches) return;

  const site = new URL('../../../', document.currentScript.src);
  const pages = /^(?:|index\.html|ask\.html|projects\.html|budget\.html|compare\.html|issues\.html|gikai\.html|city-dashboard\.html|case-photo-sources\.html|articles\/[a-z\d-]+\.html)$/;
  const isSitePage = url => url.origin === site.origin && url.pathname.startsWith(site.pathname)
    && pages.test(url.pathname.slice(site.pathname.length));
  const samePage = (a, b) => a.origin === b.origin && a.pathname === b.pathname && a.search === b.search;
  const positions = new Map();
  let original;
  let active;
  let visibleKey;
  let staging;
  let staged;
  let inertElements = [];
  let replacingAddress = false;
  let standardNavigation = false;

  function loadPage(url, signal) {
    return new Promise((resolve, reject) => {
      const frame = document.createElement('iframe');
      frame.className = 'abiko-page-frame';
      frame.inert = true;
      frame.title = 'ページを読み込み中';
      frame.src = url.href;

      let finished = false;
      const finish = error => {
        if (finished) return;
        finished = true;
        clearTimeout(timeout);
        signal.removeEventListener('abort', cancel);
        frame.removeEventListener('abiko-page-ready', ready);
        frame.onload = frame.onerror = null;
        if (error) {
          frame.remove();
          reject(error);
        } else {
          resolve(frame);
        }
      };
      const cancel = () => finish(signal.reason);
      const failed = () => finish(new Error('The page could not be loaded'));
      const timeout = setTimeout(failed, 12000);

      const ready = () => {
        if (!frame.contentDocument?.getElementById('global-header-ready')) failed();
        else requestAnimationFrame(() => requestAnimationFrame(() => finish()));
      };
      frame.addEventListener('abiko-page-ready', ready, { once: true });
      frame.onload = ready;
      frame.onerror = failed;
      if (signal.aborted) cancel();
      else {
        signal.addEventListener('abort', cancel, { once: true });
        document.body.append(frame);
      }
    });
  }

  async function openPage(url) {
    staging?.abort();
    const request = new AbortController();
    staging = request;
    let frame;
    try {
      frame = await loadPage(url, request.signal);
      if (request.signal.aborted) return;
      staging = null;
      staged = frame;
      await nav.navigate(url.href, { info: frame }).finished;
    } catch (error) {
      if (!request.signal.aborted && error?.name !== 'AbortError') location.assign(url.href);
    } finally {
      if (staging === request) staging = null;
      if (staged === frame) staged = null;
      if (frame !== active) frame?.remove();
    }
  }

  function followLink(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey
        || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const source = event.currentTarget.defaultView;
    const url = new URL(link.href);
    if (url.hash && samePage(url, source.location)) return;
    if (isSitePage(url)) {
      event.preventDefault();
      void openPage(url);
    } else if (source !== window && (url.protocol === 'https:' || url.protocol === 'http:')) {
      event.preventDefault();
      location.assign(url.href);
    }
  }

  function showPage(frame) {
    if (frame && !active) {
      inertElements = [...document.body.children].filter(element => element !== frame && !element.inert);
      inertElements.forEach(element => { element.inert = true; });
    }
    active?.remove();
    active = frame;
    if (!frame) {
      inertElements.forEach(element => { element.inert = false; });
      inertElements = [];
      original.base?.remove();
      document.title = original.title;
      return;
    }

    const child = frame.contentWindow;
    const page = frame.contentDocument;
    page.documentElement.classList.add('abiko-embedded-page');
    const syncAddress = () => {
      if (active !== frame || visibleKey !== nav.currentEntry.key) return;
      document.title = frame.title = page.title;
      if (child.location.href === location.href) return;
      replacingAddress = true;
      try {
        history.replaceState(history.state, '', child.location.href);
      } finally {
        replacingAddress = false;
      }
    };

    // Put fragment links in the outer history so they survive swapping frames.
    child.navigation.addEventListener('navigate', event => {
      if (!event.cancelable || !event.hashChange || event.navigationType !== 'push') return;
      event.preventDefault();
      void nav.navigate(event.destination.url, { info: frame }).finished.catch(() => {});
    });
    child.navigation.addEventListener('currententrychange', syncAddress);
    const title = page.querySelector('title');
    if (title) new MutationObserver(syncAddress).observe(title, { childList: true, subtree: true });
    page.addEventListener('click', followLink);

    document.title = frame.title = page.title;
    frame.inert = false;
    frame.classList.add('is-current');
    frame.focus({ preventScroll: true });
  }

  function visitFragment(url, previous) {
    const child = active.contentWindow;
    const oldURL = child.location.href;
    if (oldURL !== url.href) {
      child.history.replaceState(child.history.state, '', url.href);
      child.dispatchEvent(new child.HashChangeEvent('hashchange', { oldURL, newURL: url.href }));
    }
    if (previous !== undefined) {
      const entry = visibleKey;
      child.requestAnimationFrame(() => {
        if (entry === visibleKey) child.scrollTo({ top: previous, behavior: 'instant' });
      });
    } else if (child.document.body.dataset.view !== 'gikai') {
      const anchor = decodeURIComponent(url.hash.slice(1));
      child.document.getElementById(anchor)?.scrollIntoView({ block: 'start' });
    }
  }

  document.addEventListener('click', followLink);
  nav.addEventListener('navigate', event => {
    staging?.abort();
    if (!event.canIntercept || replacingAddress || standardNavigation) return;
    const restoring = event.navigationType === 'traverse';
    const originalEntry = restoring && original?.entries.has(event.destination.key);
    const fromLink = event.info === staged && staged;
    const fragment = event.info === active && active;
    const url = new URL(event.destination.url);
    if (!isSitePage(url) || (!fromLink && !fragment && !(restoring && (originalEntry || positions.has(event.destination.key))))) {
      if (!active) visibleKey = undefined;
      return;
    }

    if (!original) {
      original = { entries: new Set(nav.entries().filter(entry => entry.sameDocument).map(entry => entry.key)), title: document.title };
    }
    if (!active && !originalEntry && !document.querySelector('base[href]')) {
      original.base = document.createElement('base');
      original.base.href = document.baseURI;
      document.head.append(original.base);
    }
    positions.set(visibleKey ?? nav.currentEntry.key, (active?.contentWindow || window).scrollY);

    event.intercept({
      focusReset: 'manual',
      scroll: originalEntry && !positions.has(event.destination.key) ? 'after-transition' : 'manual',
      async handler() {
        try {
          const previous = positions.get(event.destination.key);
          if (fragment || (restoring && !originalEntry && active && samePage(url, active.contentWindow.location))) {
            visibleKey = nav.currentEntry.key;
            visitFragment(url, previous);
            return;
          }
          const frame = originalEntry ? null : fromLink || await loadPage(url, event.signal);
          if (event.signal.aborted) {
            frame?.remove();
            return;
          }
          if (previous !== undefined) {
            (frame?.contentWindow || window).scrollTo({ top: previous, behavior: 'instant' });
          }
          visibleKey = nav.currentEntry.key;
          showPage(frame);
        } catch {
          if (event.signal.aborted) return;
          // Keep history and direct URLs usable if the embedded page fails.
          standardNavigation = true;
          location.reload();
        }
      }
    });
  });
})();
