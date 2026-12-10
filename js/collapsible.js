/* AlkiLix · Convierte todas las tarjetas (.ws-card) del panel en secciones desplegables.
   - Clic en el encabezado o en el botón ▾ para abrir / cerrar.
   - Recuerda el estado de cada sección (por título) durante la sesión.
   - Botones "Expandir todo" / "Contraer todo" en cada página. */
(() => {
  'use strict';
  const STORE_KEY = 'alkilix.collapsed.sections.v1';
  const INTERACTIVE = 'button, a, select, input, textarea, label, [data-command], [role="button"]';

  const loadState = () => {
    try { return JSON.parse(sessionStorage.getItem(STORE_KEY) || '{}'); } catch { return {}; }
  };
  const saveState = state => {
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
  };

  const cardKey = card => {
    const title = card.querySelector(':scope > .ws-card-head h2, :scope > .ws-card-head h3, :scope > h2, :scope > h3');
    const text = (title?.textContent || '').trim().replace(/\s+/g, ' ');
    return text ? `${location.hash.split('?')[0] || '#'}::${text}` : '';
  };

  function setCollapsed(card, collapsed, persist = true) {
    card.classList.toggle('is-collapsed', collapsed);
    const btn = card.querySelector(':scope > .ws-card-head .ws-collapse-btn');
    if (btn) {
      btn.setAttribute('aria-expanded', String(!collapsed));
      btn.title = collapsed ? 'Desplegar sección' : 'Contraer sección';
    }
    if (persist) {
      const key = card.dataset.collapseKey;
      if (key) {
        const state = loadState();
        state[key] = collapsed;
        saveState(state);
      }
    }
  }

  function ensureHead(card) {
    let head = card.querySelector(':scope > .ws-card-head');
    if (head) return head;
    const title = card.querySelector(':scope > h2, :scope > h3');
    if (!title) return null;
    head = document.createElement('div');
    head.className = 'ws-card-head';
    title.replaceWith(head);
    head.appendChild(title);
    return head;
  }

  function enhanceCard(card) {
    if (card.dataset.collapsibleReady === '1') return;
    if (card.closest('dialog')) return;
    const head = ensureHead(card);
    if (!head) return;
    const bodyChildren = [...card.children].filter(el => el !== head);
    if (!bodyChildren.length) return;

    card.dataset.collapsibleReady = '1';
    card.classList.add('ws-collapsible');
    card.dataset.collapseKey = cardKey(card);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ws-collapse-btn';
    btn.setAttribute('aria-label', 'Desplegar o contraer sección');
    btn.innerHTML = '<span aria-hidden="true">▾</span>';
    head.appendChild(btn);

    const state = loadState();
    const key = card.dataset.collapseKey;
    setCollapsed(card, Boolean(key && state[key]), false);
  }

  function addPageToolbar(main) {
    const cards = main.querySelectorAll('.ws-card.ws-collapsible');
    const visibleView = [...main.children].find(el => !el.hidden && el.querySelector('.ws-card.ws-collapsible'));
    if (!visibleView || cards.length < 2) return;
    if (visibleView.querySelector(':scope > .ws-collapse-toolbar')) return;
    const bar = document.createElement('div');
    bar.className = 'ws-collapse-toolbar';
    bar.innerHTML = `
      <button type="button" class="button secondary small" data-collapse-all="open">Expandir todo ▾</button>
      <button type="button" class="button secondary small" data-collapse-all="close">Contraer todo ▸</button>`;
    const head = visibleView.querySelector(':scope > .ws-page-head');
    if (head) head.after(bar); else visibleView.prepend(bar);
  }

  let scheduled = false;
  function enhanceAll() {
    scheduled = false;
    const main = document.getElementById('workspace-main');
    if (!main) return;
    main.querySelectorAll('.ws-card').forEach(enhanceCard);
    addPageToolbar(main);
  }
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(enhanceAll);
  };

  document.addEventListener('click', event => {
    const allBtn = event.target.closest('[data-collapse-all]');
    if (allBtn) {
      const close = allBtn.getAttribute('data-collapse-all') === 'close';
      const view = allBtn.closest('.ws-collapse-toolbar')?.parentElement || document;
      view.querySelectorAll('.ws-card.ws-collapsible').forEach(card => setCollapsed(card, close));
      return;
    }
    const toggleBtn = event.target.closest('.ws-collapse-btn');
    if (toggleBtn) {
      const card = toggleBtn.closest('.ws-card.ws-collapsible');
      if (card) setCollapsed(card, !card.classList.contains('is-collapsed'));
      return;
    }
    const head = event.target.closest('.ws-card.ws-collapsible > .ws-card-head');
    if (head && !event.target.closest(INTERACTIVE)) {
      const card = head.parentElement;
      setCollapsed(card, !card.classList.contains('is-collapsed'));
    }
  });

  const start = () => {
    const main = document.getElementById('workspace-main');
    if (!main) return;
    new MutationObserver(schedule).observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    schedule();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  window.addEventListener('hashchange', schedule);
})();
