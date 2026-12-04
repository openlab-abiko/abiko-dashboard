/* Open the chat above the current page so its scroll position and state survive. */
(() => {
  if (document.body?.dataset.view === 'abiko-chat') return;
  const chatUrl = new URL('../../../ask.html', document.currentScript.src);
  const label = '我孫子のことをAIに聞く';
  const launcher = document.createElement('a');
  launcher.className = 'abiko-chat-float';
  launcher.href = chatUrl.href;
  launcher.setAttribute('aria-label', label);
  launcher.title = label;
  launcher.innerHTML = '<span class="abiko-chat-float-label">我孫子のことをAIに聞く</span><span class="abiko-chat-float-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-5.5 3 .8-3.8A2.5 2.5 0 0 1 4 14z"/><path d="M8 10.5h8M8 13.5h5"/></svg></span>';
  document.body.append(launcher);

  const pageControls = document.querySelector('.v39-fab-group');
  if (pageControls && typeof ResizeObserver === 'function') {
    const reserveControls = () => {
      const edge = document.documentElement.clientWidth - pageControls.getBoundingClientRect().left;
      launcher.style.setProperty('--chat-controls-inset', `${Math.max(edge, 0)}px`);
    };
    new ResizeObserver(reserveControls).observe(pageControls);
    addEventListener('resize', reserveControls, { passive: true });
    reserveControls();
  }

  const update = () => launcher.classList.toggle('is-compact', scrollY > 140);
  addEventListener('scroll', update, { passive: true });
  update();

  const dialog = document.createElement('dialog');
  if (typeof dialog.showModal !== 'function') return;
  dialog.className = 'abiko-chat-dialog';
  dialog.setAttribute('aria-label', label);
  document.body.append(dialog);
  launcher.setAttribute('aria-haspopup', 'dialog');

  const viewport = window.visualViewport;
  const fitDialog = () => {
    if (!viewport || viewport.scale !== 1) return;
    const bottom = Math.max(0, innerHeight - viewport.height - viewport.offsetTop);
    dialog.style.setProperty('--chat-visible-height', `${viewport.height}px`);
    dialog.style.setProperty('--chat-viewport-bottom', `${bottom}px`);
  };

  let frame;
  launcher.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!frame) {
      frame = document.createElement('iframe');
      frame.title = label;
      chatUrl.searchParams.set('dialog', '1');
      frame.src = chatUrl.href;
      dialog.append(frame);
    }
    dialog.showModal();
    document.documentElement.classList.add('abiko-chat-dialog-open');
    viewport?.addEventListener('resize', fitDialog);
    viewport?.addEventListener('scroll', fitDialog);
    fitDialog();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    viewport?.removeEventListener('resize', fitDialog);
    viewport?.removeEventListener('scroll', fitDialog);
    document.documentElement.classList.remove('abiko-chat-dialog-open');
    launcher.focus({ preventScroll: true });
  });
  addEventListener('message', event => {
    if (event.origin === location.origin && event.source === frame?.contentWindow && event.data === 'abiko-chat-close') {
      dialog.close();
    }
  });
})();
