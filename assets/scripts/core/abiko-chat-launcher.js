/* Open the chat above the current page so its scroll position and state survive. */
(() => {
  if (document.body?.dataset.view === 'abiko-chat') return;
  const pageControls = document.querySelector('.v39-fab-group');
  if (!pageControls) return;

  const scriptUrl = new URL(document.currentScript.src);
  const chatUrl = new URL('../../../ask.html', scriptUrl);
  const avatar = new URL('../../images/chat/numapyon.webp?v=20261204-4', scriptUrl);
  const version = scriptUrl.searchParams.get('v');
  const label = 'ぬまぴょんAIに聞く';
  const shortLabel = 'ぬまぴょんに聞く';
  const launcher = document.createElement('a');
  launcher.className = 'abiko-chat-float';
  launcher.href = chatUrl.href;
  launcher.title = label;
  launcher.innerHTML = '<img class="abiko-chat-float-icon" alt="" width="32" height="32"><span class="abiko-chat-float-label"></span><span class="abiko-chat-float-short"></span>';
  launcher.querySelector('img').src = avatar.href;
  launcher.querySelector('.abiko-chat-float-label').textContent = label;
  launcher.querySelector('.abiko-chat-float-short').textContent = shortLabel;
  pageControls.classList.add('abiko-action-bar');
  pageControls.prepend(launcher);

  const backToTop = pageControls.querySelector('#v39BackToTop');
  if (backToTop) {
    const syncControls = () => {
      const compact = backToTop.classList.contains('v39-visible');
      pageControls.classList.toggle('is-compact', compact);
      launcher.title = compact ? shortLabel : label;
    };
    new MutationObserver(syncControls).observe(backToTop, { attributeFilter: ['class'] });
    syncControls();
  }

  const dialog = document.createElement('dialog');
  if (typeof dialog.showModal !== 'function') return;
  const dialogTitle = '我孫子のことをぬまぴょんAIに聞く';
  dialog.className = 'abiko-chat-dialog';
  dialog.setAttribute('aria-label', dialogTitle);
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
      frame.title = dialogTitle;
      const embeddedUrl = new URL(chatUrl);
      embeddedUrl.searchParams.set('dialog', '1');
      if (version) embeddedUrl.searchParams.set('v', version);
      frame.src = embeddedUrl.href;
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
