// Enhance native links and disclosures without changing the browser's history.
(() => {
  const menu = document.querySelector('.research-nav details');
  if (!menu) return;
  menu.parentElement.classList.add('can-jump');

  function reveal(hash) {
    if (!hash) return;
    const target = document.getElementById(hash.slice(1));
    const panel = target?.closest('details.bibliography, details.opt');
    if (!panel || panel.open) return;
    panel.open = true;
    return target;
  }

  // Handle direct links, browser history, and a repeated click after a panel closes.
  function followHash() {
    reveal(location.hash)?.scrollIntoView({block: 'start'});
  }
  window.addEventListener('hashchange', followHash);
  followHash();

  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (menu.open && (link || !menu.contains(event.target))) menu.open = false;
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const href = link?.getAttribute('href');
    if (href?.startsWith('#')) reveal(href);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });

  const refs = document.querySelector('details.bibliography');
  if (refs) {
    let restore = false;
    window.addEventListener('beforeprint', () => {
      restore = !refs.open;
      refs.open = true;
    });
    window.addEventListener('afterprint', () => {
      if (restore) refs.open = false;
    });
  }
})();
