(function personalInnerBrowser() {
  'use strict';

  const root = document.documentElement;
  const isStandalone = root.hasAttribute('data-personal-inner');
  if (!isStandalone) {
    if (document.body?.dataset.type === 'anzhiyu') root.classList.add('personal-inner-theme');
    return;
  }

  function setTheme(theme, persist) {
    root.setAttribute('data-theme', theme);
    const button = document.querySelector('.inner-theme-toggle');
    const dark = theme === 'dark';
    button?.setAttribute('aria-label', dark ? '切换浅色模式' : '切换深色模式');
    const icon = button?.querySelector('.ph');
    if (icon) icon.className = `ph ph-${dark ? 'moon' : 'sun'}`;
    if (persist) localStorage.setItem('uriosh-theme', theme);
  }

  function initTheme() {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const saved = localStorage.getItem('uriosh-theme');
    setTheme(saved === 'light' || saved === 'dark' ? saved : media.matches ? 'dark' : 'light', false);
    document.querySelector('.inner-theme-toggle')?.addEventListener('click', () => {
      setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
    });
  }

  function initMenu() {
    const button = document.querySelector('.inner-menu-toggle');
    const nav = document.querySelector('.inner-floating-nav nav');
    if (!button || !nav) return;
    button.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      button.setAttribute('aria-expanded', String(open));
      button.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        button.setAttribute('aria-expanded', 'false');
        button.focus();
      }
    });
  }

  function initWritingTabs() {
    const buttons = Array.from(document.querySelectorAll('[data-writing-tab]'));
    const views = Array.from(document.querySelectorAll('[data-writing-view]'));
    buttons.forEach(button => button.addEventListener('click', () => {
      const name = button.dataset.writingTab;
      buttons.forEach(item => item.setAttribute('aria-selected', String(item === button)));
      views.forEach(view => view.classList.toggle('is-active', view.dataset.writingView === name));
    }));
  }

  function parseSearch(xml) {
    const documentNode = new DOMParser().parseFromString(xml, 'text/xml');
    return Array.from(documentNode.querySelectorAll('entry')).map(entry => ({
      title: entry.querySelector('title')?.textContent?.trim() || '',
      content: entry.querySelector('content')?.textContent?.replace(/\s+/g, ' ').trim() || '',
      url: entry.querySelector('url')?.textContent?.trim() || ''
    }));
  }

  function initSearch() {
    const dialog = document.getElementById('inner-search');
    const trigger = document.querySelector('.inner-search-open');
    const input = dialog?.querySelector('input');
    const results = dialog?.querySelector('.inner-search-results');
    if (!dialog || !trigger || !input || !results) return;
    let entries = [];
    trigger.addEventListener('click', () => {
      dialog.showModal();
      fetch('/search.xml').then(response => response.text()).then(parseSearch).then(value => {
        entries = value;
        input.focus();
      }).catch(() => { results.textContent = '搜索暂时不可用。'; });
    });
    input.addEventListener('input', () => {
      const query = input.value.trim().toLocaleLowerCase();
      results.replaceChildren(...entries.filter(item => `${item.title} ${item.content}`.toLocaleLowerCase().includes(query)).slice(0, 8).map(item => {
        const link = document.createElement('a');
        link.href = item.url;
        link.textContent = item.title;
        return link;
      }));
    });
    dialog.addEventListener('close', () => trigger.focus());
  }

  initTheme();
  initMenu();
  initWritingTabs();
  initSearch();
}());
