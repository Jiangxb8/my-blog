'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const core = require('../source/js/personal-tools-core');

const script = fs.readFileSync(require.resolve('../source/js/personal-tools'), 'utf8');

function element(initial = {}) {
  const listeners = new Map();
  const attributes = new Map();
  return {
    value: initial.value || '',
    checked: Boolean(initial.checked),
    textContent: initial.textContent || '',
    hidden: Boolean(initial.hidden),
    disabled: Boolean(initial.disabled),
    href: initial.href || '',
    download: '',
    files: initial.files || [],
    dataset: { ...(initial.dataset || {}) },
    classList: { toggle() {} },
    setAttribute(name, value) { attributes.set(name, String(value)); },
    removeAttribute(name) { attributes.delete(name); },
    addEventListener(type, listener) { listeners.set(type, listener); },
    dispatch(type, detail = {}) { return listeners.get(type)?.({ preventDefault() {}, currentTarget: this, target: this, ...detail }); },
    click() { return this.dispatch('click'); },
    focus() { this.focusCount += 1; },
    focusCount: 0,
    attributes
  };
}

function toolsHarness({
  query = '?tool=date',
  file = null,
  amount = '100',
  base = 'CNY',
  quote = 'USD',
  fetcher
} = {}) {
  const picker = ['convert', 'date', 'currency'].map(tool => element({ dataset: { toolSelect: tool } }));
  const panels = ['convert', 'date', 'currency'].map(tool => element({ dataset: { toolPanel: tool } }));
  const elements = {
    '[data-tools-workspace]': element(),
    '[data-convert-file]': element({ files: file ? [file] : [] }),
    '[data-convert-format]': element({ value: 'image/webp' }),
    '[data-convert-quality]': element({ value: '0.82' }),
    '[data-convert-quality-field]': element(),
    '[data-convert-submit]': element(),
    '[data-convert-status]': element(),
    '[data-convert-download]': element({ hidden: true }),
    '[data-convert-canvas]': element(),
    '[data-date-mode]': element({ value: 'difference' }),
    '[data-date-difference-panel]': element(),
    '[data-date-shift-panel]': element({ hidden: true }),
    '[data-date-start]': element({ value: '2024-02-28' }),
    '[data-date-end]': element({ value: '2024-03-01' }),
    '[data-date-include-start]': element(),
    '[data-date-include-end]': element({ checked: true }),
    '[data-date-shift-base]': element({ value: '2024-02-28' }),
    '[data-date-shift-days]': element({ value: '1' }),
    '[data-date-shift-direction]': element({ value: 'add' }),
    '[data-date-submit]': element(),
    '[data-date-result]': element(),
    '[data-date-status]': element(),
    '[data-currency-form]': element(),
    '[data-currency-amount]': element({ value: amount }),
    '[data-currency-base]': element({ value: base }),
    '[data-currency-quote]': element({ value: quote }),
    '[data-currency-swap]': element(),
    '[data-currency-submit]': element(),
    '[data-currency-status]': element({ textContent: '请输入金额并选择币种' }),
    '[data-currency-result]': element()
  };
  const selectors = new Map(Object.entries(elements));
  const calls = { replacements: [], revoked: [], fetch: 0, bitmapClosed: 0, drawn: 0, fetchUrls: [] };
  const pageListeners = new Map();
  const timers = new Map();
  let nextTimer = 1;
  const bitmap = { width: 2, height: 3, close() { calls.bitmapClosed += 1; } };
  elements['[data-convert-canvas]'].getContext = () => ({ drawImage() { calls.drawn += 1; } });
  elements['[data-convert-canvas]'].toBlob = callback => callback({ type: 'image/webp' });
  const window = {
    PersonalToolsCore: core,
    document: {
      querySelector(selector) { return selectors.get(selector) || null; },
      querySelectorAll(selector) {
        if (selector === '[data-tool-select]') return picker;
        if (selector === '[data-tool-panel]') return panels;
        return [];
      }
    },
    location: { href: `https://uriosh.com/tools/${query}`, search: query },
    history: { replaceState(_state, _title, url) { calls.replacements.push(String(url)); } },
    URL: class URL extends global.URL {
      static createObjectURL() { return 'blob:converted'; }
      static revokeObjectURL(url) { calls.revoked.push(url); }
    },
    createImageBitmap: async () => bitmap,
    async fetch(url, options) {
      calls.fetch += 1;
      calls.fetchUrls.push(String(url));
      if (fetcher) return fetcher(url, options);
      throw new Error('conversion must not fetch');
    },
    setTimeout(callback, delay = 0) {
      if (delay === 0) {
        callback();
        return 0;
      }
      const id = nextTimer++;
      timers.set(id, callback);
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    addEventListener(type, listener) { pageListeners.set(type, listener); }
  };
  vm.runInNewContext(script, { window, URL: window.URL, console });
  const controller = window.PersonalTools.createToolsController(window);
  controller.init();
  return {
    controller,
    elements,
    picker,
    panels,
    calls,
    pageListeners,
    flushTimers() {
      const callbacks = [...timers.values()];
      timers.clear();
      return Promise.all(callbacks.map(callback => callback()));
    }
  };
}

test('restores query selection and replaces the URL when tools change', () => {
  const harness = toolsHarness({ query: '?tool=date' });
  assert.equal(harness.panels[1].hidden, false);
  assert.equal(harness.panels[0].hidden, true);
  harness.picker[2].click();
  assert.equal(harness.panels[2].hidden, false);
  assert.match(harness.calls.replacements.at(-1), /\/tools\/\?tool=currency$/);
});

test('moves focus and selection through the tool tablist with standard keyboard keys', () => {
  const harness = toolsHarness({ query: '?tool=date' });

  harness.picker[1].dispatch('keydown', { key: 'ArrowRight' });
  assert.equal(harness.picker[2].focusCount, 1);
  assert.equal(harness.picker[2].attributes.get('aria-selected'), 'true');
  assert.equal(harness.picker[2].attributes.get('tabindex'), '0');
  assert.equal(harness.picker[1].attributes.get('tabindex'), '-1');
  assert.equal(harness.panels[2].hidden, false);
  assert.match(harness.calls.replacements.at(-1), /\/tools\/\?tool=currency$/);

  harness.picker[2].dispatch('keydown', { key: 'ArrowRight' });
  assert.equal(harness.picker[0].focusCount, 1);
  assert.equal(harness.panels[0].hidden, false);
  assert.match(harness.calls.replacements.at(-1), /\/tools\/\?tool=convert$/);

  harness.picker[0].dispatch('keydown', { key: 'ArrowLeft' });
  assert.equal(harness.picker[2].focusCount, 2);
  assert.equal(harness.panels[2].hidden, false);

  harness.picker[2].dispatch('keydown', { key: 'Home' });
  assert.equal(harness.picker[0].focusCount, 2);
  assert.equal(harness.panels[0].hidden, false);

  harness.picker[0].dispatch('keydown', { key: 'End' });
  assert.equal(harness.picker[2].focusCount, 3);
  assert.equal(harness.panels[2].hidden, false);
});

test('converts a validated image with bitmap and canvas without upload', async () => {
  const file = { type: 'image/png', size: 512, name: 'sample.png' };
  const harness = toolsHarness({ query: '?tool=convert', file });
  await harness.elements['[data-convert-submit]'].click();
  assert.equal(harness.calls.fetch, 0);
  assert.equal(harness.calls.drawn, 1);
  assert.equal(harness.calls.bitmapClosed, 1);
  assert.equal(harness.elements['[data-convert-download]'].href, 'blob:converted');
  assert.equal(harness.elements['[data-convert-download]'].download, 'sample.webp');
});

test('revokes replaced conversion URLs and the current URL on pagehide', async () => {
  const file = { type: 'image/jpeg', size: 512, name: 'photo.jpg' };
  const harness = toolsHarness({ query: '?tool=convert', file });
  await harness.elements['[data-convert-submit]'].click();
  await harness.elements['[data-convert-submit]'].click();
  assert.deepEqual(harness.calls.revoked, ['blob:converted']);
  harness.pageListeners.get('pagehide')();
  assert.deepEqual(harness.calls.revoked, ['blob:converted', 'blob:converted']);
});

test('revokes the conversion URL after the download starts', async () => {
  const file = { type: 'image/webp', size: 512, name: 'photo.webp' };
  const harness = toolsHarness({ query: '?tool=convert', file });
  await harness.elements['[data-convert-submit]'].click();
  harness.elements['[data-convert-download]'].click();
  assert.deepEqual(harness.calls.revoked, ['blob:converted']);
  assert.equal(harness.elements['[data-convert-download]'].hidden, true);
});

test('renders range and add/subtract date results from the pure UTC helpers', () => {
  const harness = toolsHarness();
  harness.elements['[data-date-submit]'].click();
  assert.match(harness.elements['[data-date-result]'].textContent, /2 天/);

  harness.elements['[data-date-mode]'].value = 'shift';
  harness.elements['[data-date-mode]'].dispatch('change');
  harness.elements['[data-date-submit]'].click();
  assert.match(harness.elements['[data-date-result]'].textContent, /2024-02-29/);

  harness.elements['[data-date-shift-direction]'].value = 'subtract';
  harness.elements['[data-date-submit]'].click();
  assert.match(harness.elements['[data-date-result]'].textContent, /2024-02-27/);
});

test('converts the same currency locally at rate one without fetching', async () => {
  const harness = toolsHarness({ query: '?tool=currency', base: 'CNY', quote: 'CNY', amount: '123.45' });
  const submitted = harness.elements['[data-currency-form]'].dispatch('submit');
  await submitted;

  assert.equal(harness.calls.fetch, 0);
  assert.match(harness.elements['[data-currency-result]'].textContent, /123\.45/);
  assert.match(harness.elements['[data-currency-status]'].textContent, /仅供参考/);
});

test('explicit currency submit runs immediately while amount typing is debounced', async () => {
  const harness = toolsHarness({
    query: '?tool=currency',
    fetcher: async () => Response.json({ date: '2026-08-13', base: 'CNY', quote: 'USD', rate: 0.1392 })
  });
  harness.elements['[data-currency-amount]'].dispatch('input');
  assert.equal(harness.calls.fetch, 0);

  await harness.elements['[data-currency-form]'].dispatch('submit');
  assert.equal(harness.calls.fetch, 1);
  assert.equal(harness.calls.fetchUrls[0], '/api/exchange-rate?base=CNY&quote=USD');
  assert.match(harness.elements['[data-currency-result]'].textContent, /13\.92/);
  assert.match(harness.elements['[data-currency-status]'].textContent, /2026-08-13.*仅供参考/);

  await harness.flushTimers();
  assert.equal(harness.calls.fetch, 1);
});

test('currency pending state disables submit and swap until the response settles', async () => {
  let resolveFetch;
  const harness = toolsHarness({
    query: '?tool=currency',
    fetcher: () => new Promise(resolve => { resolveFetch = resolve; })
  });
  const pending = harness.elements['[data-currency-form]'].dispatch('submit');
  assert.equal(harness.elements['[data-currency-submit]'].disabled, true);
  assert.equal(harness.elements['[data-currency-swap]'].disabled, true);

  resolveFetch(Response.json({ date: '2026-08-13', base: 'CNY', quote: 'USD', rate: 0.1392 }));
  await pending;
  assert.equal(harness.elements['[data-currency-submit]'].disabled, false);
  assert.equal(harness.elements['[data-currency-swap]'].disabled, false);
});

test('currency failure preserves inputs and clears a stale quoted result', async () => {
  const harness = toolsHarness({
    query: '?tool=currency',
    amount: '100',
    fetcher: async () => { throw new Error('offline'); }
  });
  harness.elements['[data-currency-result]'].textContent = 'stale quote';
  await harness.elements['[data-currency-form]'].dispatch('submit');

  assert.equal(harness.elements['[data-currency-amount]'].value, '100');
  assert.equal(harness.elements['[data-currency-base]'].value, 'CNY');
  assert.equal(harness.elements['[data-currency-quote]'].value, 'USD');
  assert.equal(harness.elements['[data-currency-result]'].textContent, '');
  assert.match(harness.elements['[data-currency-status]'].textContent, /暂时不可用/);
});

test('currency swap exchanges inputs and converts immediately', async () => {
  const harness = toolsHarness({
    query: '?tool=currency',
    fetcher: async () => Response.json({ date: '2026-08-13', base: 'USD', quote: 'CNY', rate: 7.18 })
  });
  await harness.elements['[data-currency-swap]'].click();

  assert.equal(harness.elements['[data-currency-base]'].value, 'USD');
  assert.equal(harness.elements['[data-currency-quote]'].value, 'CNY');
  assert.equal(harness.calls.fetchUrls[0], '/api/exchange-rate?base=USD&quote=CNY');
});
